// ---------------------------------------------------------------------------
// Local bundle validation — no network.
//
// scanDocSet() walks the docSet folder, classifies every file against the
// bundle layout (docs/content-bundle.md §1), and returns every problem it
// finds (not just the first) plus the sorted list of files to pack.
// ---------------------------------------------------------------------------
'use strict';

const fs = require('fs');
const path = require('path');

const CODE_RE = /^[a-z0-9][a-z0-9-]*$/;
const VARIANT_RE = /^[a-z0-9][a-z0-9._-]*$/;
const SLUG_RE = /^[a-z0-9][a-z0-9._-]*(\/[a-z0-9][a-z0-9._-]*)*$/;
const RESERVED_TOP = new Set(['assets', 'shared']);
const JUNK = new Set(['.ds_store', 'thumbs.db', 'desktop.ini']);
const WARN_BYTES = 5 * 1024 * 1024;
const MAX_BYTES = 20 * 1024 * 1024;

// Byte-order comparison of two strings (UTF-8), so sorting matches the server.
const byteCompare = (a, b) => Buffer.compare(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));

const isObject = v => v != null && typeof v === 'object' && !Array.isArray(v);

// Recursively list files under `root` as POSIX relative paths. Dotfiles,
// dot-folders and OS junk are skipped.
function walk(root) {
  const out = [];
  (function recurse(abs, rel) {
    for (const ent of fs.readdirSync(abs, { withFileTypes: true })) {
      const name = ent.name;
      if (name.startsWith('.') || JUNK.has(name.toLowerCase())) continue;
      const childAbs = path.join(abs, name);
      const childRel = rel ? `${rel}/${name}` : name;
      const stat = fs.statSync(childAbs);
      if (stat.isDirectory()) recurse(childAbs, childRel);
      else if (stat.isFile()) out.push({ path: childRel, abs: childAbs, size: stat.size });
    }
  })(root, '');
  return out;
}

function parseJsonFile(abs, rel, errors) {
  try {
    return JSON.parse(fs.readFileSync(abs, 'utf-8'));
  } catch (err) {
    errors.push(`${rel}: invalid JSON (${err.message})`);
    return undefined;
  }
}

// Front matter must open the file: `---\n ... \n---` with a non-empty `title:`.
// A line-level check, not a YAML parse — the server parses it properly.
function checkFrontMatter(text) {
  const src = text.replace(/^\uFEFF/, '');
  const m = src.match(/^---[ \t]*\r?\n([\s\S]*?\r?\n)?---[ \t]*(\r?\n|$)/);
  if (!m) return 'missing front matter (the file must start with a --- ... --- block)';
  const title = (m[1] || '').match(/^title:[ \t]*(.*)$/m);
  if (!title) return 'front matter has no `title:`';
  const value = title[1].trim().replace(/^(["'])(.*)\1$/, '$2').trim();
  if (!value) return 'front matter `title:` is empty';
  return null;
}

// Paths come from a directory walk, but they are what the server will see,
// so check them the way the server will.
function checkBundlePath(p) {
  if (p.includes('\\')) return 'contains a backslash';
  if (p.startsWith('/') || /^[a-zA-Z]:/.test(p)) return 'is absolute';
  if (p.split('/').some(s => s === '..' || s === '.' || s === '')) return 'has an empty, "." or ".." segment';
  if (/[\x00-\x1f]/.test(p)) return 'contains a control character';
  return null;
}

function validateDocSet(docSet, errors) {
  if (!isObject(docSet)) {
    errors.push('doc-set.json: must be a JSON object');
    return [];
  }
  if (typeof docSet.code !== 'string' || !CODE_RE.test(docSet.code)) {
    errors.push(`doc-set.json: "code" must be a string matching ${CODE_RE} (got ${JSON.stringify(docSet.code)})`);
  }
  if (typeof docSet.title !== 'string' || !docSet.title.trim()) {
    errors.push('doc-set.json: "title" must be a non-empty string');
  }
  if (!Array.isArray(docSet.variants) || docSet.variants.length === 0) {
    errors.push('doc-set.json: "variants" must be a non-empty array of folder names');
    return [];
  }
  const listed = [];
  for (const v of docSet.variants) {
    if (typeof v !== 'string' || !v) {
      errors.push(`doc-set.json: variant ${JSON.stringify(v)} must be a non-empty string`);
    } else if (!VARIANT_RE.test(v)) {
      errors.push(`doc-set.json: variant "${v}" must match ${VARIANT_RE}`);
    } else if (RESERVED_TOP.has(v)) {
      errors.push(`doc-set.json: "${v}" is reserved and can't be a variant`);
    } else if (listed.includes(v)) {
      errors.push(`doc-set.json: variant "${v}" is listed twice`);
    } else {
      listed.push(v);
    }
  }
  if (!listed.includes(docSet.defaultVariant)) {
    errors.push(`doc-set.json: "defaultVariant" ${JSON.stringify(docSet.defaultVariant)} is not in "variants"`);
  }
  return listed;
}

function validateNav(nav, pagesByVariant, sharedPages, errors) {
  if (!Array.isArray(nav)) {
    errors.push('nav.json: must be a JSON array');
    return;
  }
  const allPages = new Set();
  for (const set of pagesByVariant.values()) for (const s of set) allPages.add(s);

  (function walkNodes(nodes, where) {
    nodes.forEach((node, i) => {
      const at = `nav.json ${where}[${i}]`;
      if (!isObject(node)) return errors.push(`${at}: must be an object`);
      if ('section' in node) {
        if (typeof node.section !== 'string' || !node.section.trim()) errors.push(`${at}: "section" must be a non-empty string`);
        if (!Array.isArray(node.items)) return errors.push(`${at}: section ${JSON.stringify(node.section)} needs an "items" array`);
        return walkNodes(node.items, `${where}[${i}].items`);
      }
      if (typeof node.label !== 'string' || !node.label.trim()) errors.push(`${at}: "label" must be a non-empty string`);
      const hasPage = 'page' in node;
      const hasUrl = 'url' in node;
      if (hasPage === hasUrl) return errors.push(`${at}: a leaf needs exactly one of "page" or "url"`);
      if (hasUrl) {
        if (typeof node.url !== 'string' || !/^(https?:\/\/|\/)/i.test(node.url)) {
          errors.push(`${at}: "url" must start with http://, https:// or / (got ${JSON.stringify(node.url)})`);
        }
        return;
      }
      if (typeof node.page !== 'string') return errors.push(`${at}: "page" must be a string`);
      if (node.page.startsWith('shared:')) {
        const slug = node.page.slice('shared:'.length);
        if (!sharedPages.has(slug)) errors.push(`${at}: page "${node.page}" has no shared/${slug}.md`);
      } else if (!allPages.has(node.page)) {
        errors.push(`${at}: page "${node.page}" doesn't exist in any variant`);
      }
    });
  })(nav, '');
}

// Validate the docSet folder at `dir`. With `variant`, only that line (plus
// the doc-set-wide files) is checked and packed; nav pages still resolve
// against every listed variant present on disk, since the server keeps the
// lines this publish doesn't touch.
//
// Returns { errors, warnings, docSet, variants, files } — `files` is the
// sorted list of { path, abs, size } to pack (manifest.json not included).
function scanDocSet(dir, { variant } = {}) {
  const errors = [];
  const warnings = [];
  const result = { errors, warnings, docSet: null, variants: [], files: [], pageCount: 0 };

  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
    errors.push(`doc set folder not found: ${dir}`);
    return result;
  }

  const all = walk(dir);
  const byPath = new Map(all.map(f => [f.path, f]));

  // -- doc-set.json / nav.json ------------------------------------------
  let listed = [];
  if (!byPath.has('doc-set.json')) errors.push('doc-set.json: missing');
  else {
    const parsed = parseJsonFile(byPath.get('doc-set.json').abs, 'doc-set.json', errors);
    if (parsed !== undefined) {
      result.docSet = parsed;
      listed = validateDocSet(parsed, errors);
    }
  }
  let nav;
  if (!byPath.has('nav.json')) errors.push('nav.json: missing');
  else nav = parseJsonFile(byPath.get('nav.json').abs, 'nav.json', errors);

  let selected = listed;
  if (variant) {
    if (listed.length && !listed.includes(variant)) {
      errors.push(`--variant "${variant}" is not listed in doc-set.json "variants" (${listed.join(', ')})`);
    }
    selected = [variant];
  }
  result.variants = selected;
  const listedSet = new Set(listed);
  const selectedSet = new Set(selected);

  // -- classify every file ----------------------------------------------
  const pack = [];
  const pagesByVariant = new Map(listed.map(v => [v, new Set()]));
  const sharedPages = new Set();
  const pages = []; // { path, abs, slug } — front matter checked below

  for (const f of all) {
    const segs = f.path.split('/');
    const top = segs[0];
    const rest = segs.slice(1).join('/');

    if (segs.length === 1) {
      if (f.path === 'doc-set.json' || f.path === 'nav.json') pack.push(f);
      else errors.push(`${f.path}: unexpected file (the root holds doc-set.json, nav.json, assets/, shared/ and variant folders)`);
      continue;
    }
    if (top === 'assets') {
      pack.push(f);
      continue;
    }
    if (top === 'shared') {
      if (f.path.endsWith('.md')) {
        const slug = rest.slice(0, -3);
        sharedPages.add(slug);
        pages.push({ ...f, slug });
        pack.push(f);
      } else {
        errors.push(`${f.path}: unexpected file (shared/ holds .md pages only)`);
      }
      continue;
    }
    if (!listedSet.has(top) && !selectedSet.has(top)) continue; // unlisted folder: a draft, skipped

    const isSelected = selectedSet.has(top);
    if (rest === 'variant.json' || rest.startsWith('assets/')) {
      if (isSelected) pack.push(f);
    } else if (rest.endsWith('.md')) {
      const slug = rest.slice(0, -3);
      if (pagesByVariant.has(top)) pagesByVariant.get(top).add(slug);
      if (isSelected) {
        pages.push({ ...f, slug });
        pack.push(f);
      }
    } else if (isSelected) {
      errors.push(`${f.path}: unexpected file (a variant holds variant.json, *.md pages and assets/)`);
    }
  }

  // -- variant folders ---------------------------------------------------
  for (const v of selected) {
    const vdir = path.join(dir, v);
    if (!fs.existsSync(vdir) || !fs.statSync(vdir).isDirectory()) {
      errors.push(`${v}/: variant folder is missing`);
      continue;
    }
    const vj = byPath.get(`${v}/variant.json`);
    if (!vj) {
      errors.push(`${v}/variant.json: missing`);
      continue;
    }
    const data = parseJsonFile(vj.abs, `${v}/variant.json`, errors);
    if (data !== undefined && !isObject(data)) errors.push(`${v}/variant.json: must be a JSON object`);
  }

  // -- pages ---------------------------------------------------------------
  for (const p of pages) {
    if (!SLUG_RE.test(p.slug)) errors.push(`${p.path}: slug "${p.slug}" must be lowercase and match ${SLUG_RE}`);
    const problem = checkFrontMatter(fs.readFileSync(p.abs, 'utf-8'));
    if (problem) errors.push(`${p.path}: ${problem}`);
  }

  // -- paths and sizes -----------------------------------------------------
  for (const f of pack) {
    const bad = checkBundlePath(f.path);
    if (bad) errors.push(`${f.path}: path ${bad}`);
    const mb = (f.size / 1048576).toFixed(1);
    if (f.size > MAX_BYTES) errors.push(`${f.path}: ${mb} MB exceeds the 20 MB per-file limit`);
    else if (f.size > WARN_BYTES) warnings.push(`${f.path}: ${mb} MB is large (over 5 MB)`);
  }

  // -- nav -------------------------------------------------------------------
  if (nav !== undefined) validateNav(nav, pagesByVariant, sharedPages, errors);

  result.pageCount = pages.length;
  result.files = pack.sort((a, b) => byteCompare(a.path, b.path));
  return result;
}

module.exports = { scanDocSet, checkFrontMatter, checkBundlePath, byteCompare, SLUG_RE, CODE_RE };
