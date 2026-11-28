// ---------------------------------------------------------------------------
// Upload: multipart POST of the bundle zip to <url>/api/doc-sets/upload.
// Node 18+ built-in fetch / FormData / Blob — no curl, no extra deps.
// ---------------------------------------------------------------------------
'use strict';

const { CLI_VERSION } = require('./config');

function uploadUrl(baseUrl, dryRun) {
  return `${baseUrl.replace(/\/+$/, '')}/api/doc-sets/upload${dryRun ? '?dryRun=1' : ''}`;
}

// Returns { status, body, text } — body is the parsed JSON (or null).
// Throws only on network failure; every HTTP status comes back to the caller.
async function uploadBundle({ url, apiKey, buffer, filename, dryRun = false, fetchImpl = fetch }) {
  const form = new FormData();
  form.append('bundle', new Blob([buffer], { type: 'application/zip' }), filename);

  const res = await fetchImpl(uploadUrl(url, dryRun), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'X-Keendocs-Cli-Version': CLI_VERSION,
    },
    body: form,
  });

  const text = await res.text();
  let body = null;
  try { body = JSON.parse(text); } catch { /* non-JSON body: reported as text */ }
  return { status: res.status, body, text };
}

module.exports = { uploadBundle, uploadUrl };
