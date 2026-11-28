'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const { loadConfig, resolveTarget, resolveDocSetDir } = require('../lib/config');
const { uploadBundle } = require('../lib/upload');
const { main, parseArgs } = require('../lib/cli');

const BASIC = path.join(__dirname, 'fixtures', 'basic');

function withTmp(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'keendocs-cfg-'));
  try { return fn(dir); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

test('loadConfig: home < keendocs.json < .keendocs.json, unrelated keys ignored, walks up', () => {
  withTmp(tmp => {
    const home = path.join(tmp, 'home');
    const proj = path.join(tmp, 'proj');
    const sub = path.join(proj, 'docs', 'deep');
    fs.mkdirSync(home, { recursive: true });
    fs.mkdirSync(sub, { recursive: true });
    fs.writeFileSync(path.join(home, '.keendocs.json'), JSON.stringify({ apiKey: 'home-key', targets: { prod: { apiKey: 'home-prod' } } }));
    fs.writeFileSync(path.join(proj, 'keendocs.json'), JSON.stringify({
      docSet: 'docs', themes: { cobalt2: {} }, defaultTarget: 'local',
      targets: { local: { url: 'http://localhost:4000' }, prod: { url: 'https://docs.keenmate.dev' } },
    }));
    fs.writeFileSync(path.join(proj, '.keendocs.json'), JSON.stringify({ targets: { local: { apiKey: 'local-key' } } }));

    const cfg = loadConfig({ cwd: sub, home });
    assert.equal(cfg.projectDir, proj);
    assert.equal(cfg.themes, undefined);
    assert.deepEqual(cfg.targets, {
      prod: { apiKey: 'home-prod', url: 'https://docs.keenmate.dev' },
      local: { url: 'http://localhost:4000', apiKey: 'local-key' },
    });
    assert.equal(resolveDocSetDir(cfg, undefined, sub), path.join(proj, 'docs'));

    const env = {};
    assert.deepEqual(resolveTarget(cfg, {}, env), { url: 'http://localhost:4000', apiKey: 'local-key', source: 'target "local"' });
    assert.equal(resolveTarget(cfg, { target: 'prod' }, env).apiKey, 'home-prod');
    assert.equal(resolveTarget(cfg, { target: 'prod', apiKey: 'flag' }, env).apiKey, 'flag');
    // Literal URL matching a target picks up that target's key.
    assert.equal(resolveTarget(cfg, { target: 'http://localhost:4000/' }, env).apiKey, 'local-key');
    // Unknown URL falls back to the top-level key, then the env var.
    assert.equal(resolveTarget(cfg, { target: 'https://x.test' }, env).apiKey, 'home-key');
    assert.equal(resolveTarget({ targets: {} }, { target: 'https://x.test' }, { KEENDOCS_API_KEY: 'env' }).apiKey, 'env');
    // KEENDOCS_URL sits between --target and defaultTarget.
    assert.equal(resolveTarget(cfg, {}, { KEENDOCS_URL: 'https://docs.keenmate.dev' }).url, 'https://docs.keenmate.dev');
    assert.throws(() => resolveTarget(cfg, { target: 'nope' }, env), /Unknown target "nope"/);
    assert.throws(() => resolveTarget({}, {}, env), /No target/);
  });
});

test('parseArgs', () => {
  assert.deepEqual(parseArgs('publish', ['--target=prod', '--dry-run', '--variant', '2.0.0']), { target: 'prod', dryRun: true, variant: '2.0.0' });
  assert.throws(() => parseArgs('validate', ['--out', 'x']), /Unknown option/);
  assert.throws(() => parseArgs('pack', ['--out']), /needs a value/);
  assert.throws(() => parseArgs('pack', ['stray']), /Unexpected argument/);
});

test('uploadBundle: multipart field, headers, dryRun query', async () => {
  let seen;
  const fetchImpl = async (url, init) => {
    seen = { url, init };
    return new Response(JSON.stringify({ verdict: 'unchanged' }), { status: 200 });
  };
  const res = await uploadBundle({ url: 'http://h:1/', apiKey: 'k', buffer: Buffer.from('PK'), filename: 'b.zip', dryRun: true, fetchImpl });
  assert.equal(seen.url, 'http://h:1/api/doc-sets/upload?dryRun=1');
  assert.equal(seen.init.headers.Authorization, 'Bearer k');
  assert.equal(seen.init.headers['X-Keendocs-Cli-Version'], '0.1.0');
  const file = seen.init.body.get('bundle');
  assert.equal(file.name, 'b.zip');
  assert.equal(file.type, 'application/zip');
  assert.deepEqual(res, { status: 200, body: { verdict: 'unchanged' }, text: '{"verdict":"unchanged"}' });
});

test('publish: end-to-end against a local server; exit codes follow the status', async () => {
  const requests = [];
  let reply = { status: 200, body: {} };
  const server = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => {
      requests.push({ url: req.url, headers: req.headers, body: Buffer.concat(chunks) });
      res.writeHead(reply.status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(reply.body));
    });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}`;
  const run = (...extra) => main(['publish', '--dir', BASIC, '--target', url, '--api-key', 'secret', ...extra]);

  try {
    reply = {
      status: 200,
      body: {
        verdict: 'updated', dryRun: true, docSet: 'web-multiselect',
        variants: { '2.0.0': { verdict: 'updated', pages: { stored: 2, unchanged: 0, removed: 0 }, assets: { stored: 1, unchanged: 0, removed: 0 } } },
        nav: { nodes: 5 },
      },
    };
    assert.equal(await run('--dry-run'), 0);
    const r = requests[0];
    assert.equal(r.url, '/api/doc-sets/upload?dryRun=1');
    assert.equal(r.headers.authorization, 'Bearer secret');
    assert.equal(r.headers['x-keendocs-cli-version'], '0.1.0');
    assert.match(r.headers['content-type'], /^multipart\/form-data; boundary=/);
    assert.match(r.body.toString('latin1'), /name="bundle"; filename="keendocs-web-multiselect\.zip"\r\nContent-Type: application\/zip/);

    reply = { status: 422, body: { errors: ['2.0.0/index.md: broken directive'] } };
    assert.equal(await run(), 1);
    reply = { status: 426, body: { error: 'too old', minVersion: '0.2.0' } };
    assert.equal(await run(), 1);
    reply = { status: 401, body: { error: 'bad key' } };
    assert.equal(await run(), 1);
    assert.equal(requests[1].url, '/api/doc-sets/upload');
  } finally {
    await new Promise(r => server.close(r));
  }
});
