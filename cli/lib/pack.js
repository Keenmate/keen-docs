// ---------------------------------------------------------------------------
// Pack: manifest + zip (the contract in docs/content-bundle.md §2).
//
// Zip root = the contents of the docSet folder (not wrapped in a folder):
// doc-set.json, nav.json, assets/…, shared/…, <variant>/… for the variants
// being published, plus a generated manifest.json. POSIX paths, byte-order
// sorted, no directory entries.
// ---------------------------------------------------------------------------
'use strict';

const crypto = require('crypto');
const fs = require('fs');
const yazl = require('yazl');
const { CLI_VERSION } = require('./config');
const { byteCompare } = require('./validate');

const MANIFEST_FORMAT = 1;
// Fixed entry timestamp so the same tree packs to the same bytes.
const ENTRY_MTIME = new Date(Date.UTC(2000, 0, 1));

const sha256 = buf => 'sha256:' + crypto.createHash('sha256').update(buf).digest('hex');

// Rolled-up sha over a set of { path: "sha256:<hex>" } entries:
// sha256 over the byte-sorted lines `<path>\0<sha256:hex>` joined by "\n"
// (no trailing newline).
function rollUp(fileShas) {
  const lines = Object.keys(fileShas)
    .sort(byteCompare)
    .map(p => `${p}\0${fileShas[p]}`);
  return sha256(Buffer.from(lines.join('\n'), 'utf8'));
}

function subset(fileShas, prefix) {
  const out = {};
  for (const [p, s] of Object.entries(fileShas)) if (p.startsWith(prefix)) out[p] = s;
  return out;
}

// files: [{ path, bytes }] (manifest.json excluded). Returns the manifest object.
function buildManifest({ docSet, variants, files }) {
  const sorted = [...files].sort((a, b) => byteCompare(a.path, b.path));
  const fileShas = {};
  for (const f of sorted) fileShas[f.path] = sha256(f.bytes);

  const variantShas = {};
  for (const v of variants) variantShas[v] = rollUp(subset(fileShas, `${v}/`));
  const shared = subset(fileShas, 'shared/');
  if (Object.keys(shared).length) variantShas.shared = rollUp(shared);

  return {
    format: MANIFEST_FORMAT,
    cliVersion: CLI_VERSION,
    docSet,
    variants: [...variants],
    files: fileShas,
    contentSha: rollUp(fileShas),
    variantShas,
  };
}

function zipEntries(entries) {
  return new Promise((resolve, reject) => {
    const zip = new yazl.ZipFile();
    const chunks = [];
    zip.outputStream.on('data', c => chunks.push(c));
    zip.outputStream.on('error', reject);
    zip.outputStream.on('end', () => resolve(Buffer.concat(chunks)));
    for (const e of entries) {
      zip.addBuffer(e.bytes, e.path, { mtime: ENTRY_MTIME, mode: 0o100644, compressionLevel: 9 });
    }
    zip.end();
  });
}

// scan: the result of scanDocSet() with no errors.
// Returns { buffer, manifest, entries: [path…] } — the zip lives in memory.
async function packBundle(scan) {
  const files = scan.files.map(f => ({ path: f.path, bytes: fs.readFileSync(f.abs) }));
  const manifest = buildManifest({ docSet: scan.docSet.code, variants: scan.variants, files });
  const manifestBytes = Buffer.from(JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  const entries = [...files, { path: 'manifest.json', bytes: manifestBytes }]
    .sort((a, b) => byteCompare(a.path, b.path));
  const buffer = await zipEntries(entries);
  return { buffer, manifest, entries: entries.map(e => e.path) };
}

function defaultZipName(docSetCode, variant) {
  return `keendocs-${docSetCode}${variant ? `-${variant}` : ''}.zip`;
}

module.exports = { sha256, rollUp, buildManifest, packBundle, defaultZipName };
