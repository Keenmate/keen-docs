// ---------------------------------------------------------------------------
// Config: ~/.keendocs.json -> keendocs.json -> .keendocs.json (deep-merged)
// ---------------------------------------------------------------------------
//
// keendocs.json   — project file (checked in): docSet, targets, defaultTarget
// .keendocs.json  — per-machine override next to it (gitignored): apiKey(s)
// ~/.keendocs.json — user defaults beneath both
//
// In the keen-docs server repo keendocs.json also declares themes; this CLI
// only reads the keys in CONFIG_KEYS and ignores everything else.
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const CLI_VERSION = require(path.join(__dirname, '..', 'package.json')).version;
const CONFIG_KEYS = ['docSet', 'targets', 'defaultTarget', 'apiKey'];

function isMergeable(v) {
  return v != null && typeof v === 'object' && !Array.isArray(v);
}

// Immutable deep merge: plain objects merge recursively, arrays and scalars
// from `source` replace whatever is in `target`.
function deepMerge(target, source) {
  const result = { ...target };
  for (const [key, val] of Object.entries(source || {})) {
    result[key] = isMergeable(val) && isMergeable(target[key]) ? deepMerge(target[key], val) : val;
  }
  return result;
}

function readJson(filePath) {
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch (err) {
    throw new Error(`Cannot parse ${filePath}: ${err.message}`);
  }
}

function pick(obj) {
  const out = {};
  if (!isMergeable(obj)) return out;
  for (const k of CONFIG_KEYS) if (obj[k] !== undefined) out[k] = obj[k];
  return out;
}

// Returns { docSet?, targets?, defaultTarget?, apiKey?, projectDir }.
// projectDir is the directory holding keendocs.json / .keendocs.json, or null.
function loadConfig({ cwd = process.cwd(), home = os.homedir() } = {}) {
  let config = {};

  if (home) config = deepMerge(config, pick(readJson(path.join(home, '.keendocs.json'))));

  let projectDir = null;
  let dir = path.resolve(cwd);
  while (true) {
    const base = path.join(dir, 'keendocs.json');
    const local = path.join(dir, '.keendocs.json');
    if (fs.existsSync(base) || fs.existsSync(local)) {
      // The home file was already applied as the user layer; don't count it twice.
      if (!(home && path.resolve(dir) === path.resolve(home) && !fs.existsSync(base))) {
        projectDir = dir;
        config = deepMerge(config, pick(readJson(base)));
        config = deepMerge(config, pick(readJson(local)));
      }
      break;
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }

  return { ...config, projectDir };
}

// Where the docSet folder lives: --dir → config.docSet (relative to the
// project dir) → cwd if it holds doc-set.json → ./docs.
function resolveDocSetDir(config, dirFlag, cwd = process.cwd()) {
  if (dirFlag) return path.resolve(cwd, dirFlag);
  if (config.docSet && config.projectDir) return path.resolve(config.projectDir, config.docSet);
  if (fs.existsSync(path.join(cwd, 'doc-set.json'))) return path.resolve(cwd);
  return path.resolve(cwd, 'docs');
}

const isUrl = s => /^https?:\/\//i.test(s);
const trimSlash = s => s.replace(/\/+$/, '');

// Resolve the upload target to { url, apiKey, source }.
//   target: --target (name or URL) → KEENDOCS_URL → defaultTarget
//   key:    --api-key → target.apiKey → top-level apiKey → KEENDOCS_API_KEY
function resolveTarget(config, { target, apiKey } = {}, env = process.env) {
  const targets = isMergeable(config.targets) ? config.targets : {};
  const names = Object.keys(targets);
  const available = names.length ? `Available targets: ${names.join(', ')}` : 'No targets defined in keendocs.json.';

  const explicit = target || env.KEENDOCS_URL;
  const source = target ? '--target' : env.KEENDOCS_URL ? 'KEENDOCS_URL' : null;
  let url;
  let entry = null;
  let label;

  if (explicit) {
    if (targets[explicit]) {
      entry = targets[explicit];
      label = `target "${explicit}"`;
    } else if (isUrl(explicit)) {
      url = trimSlash(explicit);
      entry = Object.values(targets).find(t => t && t.url && trimSlash(t.url) === url) || null;
      label = source;
    } else {
      throw new Error(`Unknown target "${explicit}" (from ${source}). ${available}`);
    }
  } else if (config.defaultTarget) {
    entry = targets[config.defaultTarget];
    if (!entry) throw new Error(`defaultTarget is "${config.defaultTarget}" but no such target. ${available}`);
    label = `target "${config.defaultTarget}"`;
  } else {
    throw new Error(`No target. Pass --target <name|url>, set KEENDOCS_URL, or set defaultTarget in keendocs.json. ${available}`);
  }

  if (!url) {
    if (!entry.url || !isUrl(entry.url)) throw new Error(`${label} has no valid http(s) "url".`);
    url = trimSlash(entry.url);
  }

  const key = apiKey || (entry && entry.apiKey) || config.apiKey || env.KEENDOCS_API_KEY || null;
  return { url, apiKey: key, source: label };
}

module.exports = { CLI_VERSION, loadConfig, resolveDocSetDir, resolveTarget, deepMerge };
