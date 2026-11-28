'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');

const { rollUp, sha256, buildManifest, packBundle } = require('../lib/pack');
const { scanDocSet, checkFrontMatter } = require('../lib/validate');

const FIXTURES = path.join(__dirname, 'fixtures');
const BASIC = path.join(FIXTURES, 'basic');
const BROKEN = path.join(FIXTURES, 'broken');

const hex = buf => crypto.createHash('sha256').update(buf).digest('hex');

// Minimal zip reader (central directory) — enough to check what we wrote.
function readZip(buf) {
  let eocd = buf.length - 22;
  while (eocd >= 0 && buf.readUInt32LE(eocd) !== 0x06054b50) eocd--;
  assert.ok(eocd >= 0, 'end of central directory not found');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const entries = [];
  for (let i = 0; i < count; i++) {
    assert.equal(buf.readUInt32LE(p), 0x02014b50);
    const method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const localOff = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    const lNameLen = buf.readUInt16LE(localOff + 26);
    const lExtraLen = buf.readUInt16LE(localOff + 28);
    const start = localOff + 30 + lNameLen + lExtraLen;
    const raw = buf.subarray(start, start + csize);
    entries.push({ name, data: method === 8 ? zlib.inflateRawSync(raw) : raw });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

test('rollUp: sha256 over byte-sorted "path\\0sha" lines joined by \\n', () => {
  const files = {
    'b/x.md': 'sha256:' + 'b'.repeat(64),
    'a.json': 'sha256:' + 'a'.repeat(64),
    'B.txt': 'sha256:' + 'c'.repeat(64), // uppercase sorts before lowercase in byte order
  };
  const expected = 'sha256:' + hex(
    `B.txt\0sha256:${'c'.repeat(64)}\n` +
    `a.json\0sha256:${'a'.repeat(64)}\n` +
    `b/x.md\0sha256:${'b'.repeat(64)}`,
  );
  assert.equal(rollUp(files), expected);
  assert.equal(rollUp({}), 'sha256:' + hex(''));
  assert.equal(sha256(Buffer.from('hello')), 'sha256:' + hex('hello'));
});

test('buildManifest: per-file shas, contentSha, variantShas', () => {
  const files = [
    { path: 'nav.json', bytes: Buffer.from('[]') },
    { path: '1.0/index.md', bytes: Buffer.from('one') },
    { path: 'doc-set.json', bytes: Buffer.from('{}') },
  ];
  const m = buildManifest({ docSet: 'x', variants: ['1.0'], files });
  assert.deepEqual(Object.keys(m.files), ['1.0/index.md', 'doc-set.json', 'nav.json']);
  assert.equal(m.files['1.0/index.md'], 'sha256:' + hex('one'));
  assert.equal(m.contentSha, 'sha256:' + hex(
    `1.0/index.md\0sha256:${hex('one')}\ndoc-set.json\0sha256:${hex('{}')}\nnav.json\0sha256:${hex('[]')}`,
  ));
  assert.deepEqual(m.variantShas, { '1.0': 'sha256:' + hex(`1.0/index.md\0sha256:${hex('one')}`) });
  assert.equal('shared' in m.variantShas, false, 'no shared sha without shared files');
});

test('checkFrontMatter', () => {
  assert.equal(checkFrontMatter('---\ntitle: Hi\n---\nbody'), null);
  assert.equal(checkFrontMatter('\uFEFF---\r\ntitle: "Hi"\r\n---\r\n'), null);
  assert.match(checkFrontMatter('# no fm'), /missing front matter/);
  assert.match(checkFrontMatter('---\ndescription: x\n---\n'), /no `title:`/);
  assert.match(checkFrontMatter('---\ntitle: ""\n---\n'), /empty/);
});

test('validate: the basic fixture is clean and skips the unlisted draft folder', () => {
  const scan = scanDocSet(BASIC);
  assert.deepEqual(scan.errors, []);
  assert.deepEqual(scan.variants, ['2.0.0']);
  assert.equal(scan.pageCount, 3);
  assert.ok(!scan.files.some(f => f.path.startsWith('draft/')));
});

test('validate: the broken fixture reports every error', () => {
  const { errors } = scanDocSet(BROKEN);
  const expect = [
    /doc-set\.json: "code" must be/,
    /"defaultVariant" "9\.9\.9" is not in "variants"/,
    /^1\.0\.0\/: variant folder is missing/,
    /^2\.0\.0\/variant\.json: missing/,
    /^2\.0\.0\/notes\.txt: unexpected file/,
    /^README\.md: unexpected file/,
    /^2\.0\.0\/Bad\.md: slug "Bad" must be lowercase/,
    /^2\.0\.0\/Bad\.md: missing front matter/,
    /^2\.0\.0\/untitled\.md: front matter has no `title:`/,
    /page "does-not-exist" doesn't exist in any variant/,
    /page "shared:nope" has no shared\/nope\.md/,
    /"url" must start with http/,
  ];
  for (const re of expect) assert.ok(errors.some(e => re.test(e)), `expected an error matching ${re}\n${errors.join('\n')}`);
  assert.equal(errors.length, expect.length, errors.join('\n'));
});

test('validate: --variant must be listed; dotfiles and OS junk are skipped', () => {
  assert.ok(scanDocSet(BASIC, { variant: '9.9.9' }).errors.some(e => /--variant "9\.9\.9" is not listed/.test(e)));

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'keendocs-'));
  try {
    fs.cpSync(BASIC, tmp, { recursive: true });
    fs.writeFileSync(path.join(tmp, '.DS_Store'), 'x');
    fs.writeFileSync(path.join(tmp, 'Thumbs.db'), 'x');
    fs.mkdirSync(path.join(tmp, '.git'));
    fs.writeFileSync(path.join(tmp, '.git', 'HEAD'), 'x');
    assert.deepEqual(scanDocSet(tmp).errors, []);
    fs.writeFileSync(path.join(tmp, 'stray.txt'), 'x');
    assert.deepEqual(scanDocSet(tmp).errors, [
      'stray.txt: unexpected file (the root holds doc-set.json, nav.json, assets/, shared/ and variant folders)',
    ]);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('pack: the basic fixture produces the expected entries and manifest', async () => {
  const scan = scanDocSet(BASIC);
  const { buffer, manifest, entries } = await packBundle(scan);

  const expectedEntries = [
    '2.0.0/assets/samples.js',
    '2.0.0/features/basic.md',
    '2.0.0/index.md',
    '2.0.0/variant.json',
    'assets/logo.svg',
    'doc-set.json',
    'manifest.json',
    'nav.json',
    'shared/changelog.md',
  ];
  assert.deepEqual(entries, expectedEntries);

  const zipped = readZip(buffer);
  assert.deepEqual(zipped.map(e => e.name), expectedEntries);

  // Recompute everything independently from the bytes on disk.
  const contentFiles = expectedEntries.filter(p => p !== 'manifest.json');
  const shaOf = p => 'sha256:' + hex(fs.readFileSync(path.join(BASIC, ...p.split('/'))));
  const roll = paths => 'sha256:' + hex(paths.map(p => `${p}\0${shaOf(p)}`).join('\n'));

  const expectedManifest = {
    format: 1,
    cliVersion: '0.1.0',
    docSet: 'web-multiselect',
    variants: ['2.0.0'],
    files: Object.fromEntries(contentFiles.map(p => [p, shaOf(p)])),
    contentSha: roll(contentFiles),
    variantShas: {
      '2.0.0': roll(contentFiles.filter(p => p.startsWith('2.0.0/'))),
      shared: roll(['shared/changelog.md']),
    },
  };
  assert.deepEqual(manifest, expectedManifest);

  // The zipped manifest.json is the same object, and every entry's bytes match it.
  const byName = Object.fromEntries(zipped.map(e => [e.name, e.data]));
  assert.deepEqual(JSON.parse(byName['manifest.json'].toString('utf8')), expectedManifest);
  for (const p of contentFiles) assert.equal('sha256:' + hex(byName[p]), expectedManifest.files[p]);

  // Deterministic: packing again gives the same bytes.
  const again = await packBundle(scanDocSet(BASIC));
  assert.ok(again.buffer.equals(buffer));
});
