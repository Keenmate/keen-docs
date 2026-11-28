// ---------------------------------------------------------------------------
// CLI parsing and command routing
// ---------------------------------------------------------------------------
'use strict';

const fs = require('fs');
const path = require('path');
const { CLI_VERSION, loadConfig, resolveDocSetDir, resolveTarget } = require('./config');
const { scanDocSet } = require('./validate');
const { packBundle, defaultZipName } = require('./pack');
const { uploadBundle, uploadUrl } = require('./upload');
const { bold, dim, red, green, yellow, cyan, formatBytes, printIssues } = require('./format');

const COMMANDS = {
  validate: {
    summary: 'Check the doc set folder locally (no network)',
    usage: 'keendocs validate [--dir <path>] [--variant <code>]',
    flags: ['--dir', '--variant'],
  },
  pack: {
    summary: 'Validate and write the bundle zip',
    usage: 'keendocs pack [--dir <path>] [--variant <code>] [--out <file>]',
    flags: ['--dir', '--variant', '--out'],
  },
  publish: {
    summary: 'Validate, pack and upload the bundle',
    usage: 'keendocs publish [--target <name|url>] [--api-key <key>] [--variant <code>] [--dir <path>] [--dry-run]',
    flags: ['--dir', '--variant', '--target', '--api-key', '--dry-run'],
  },
};

const VALUE_FLAGS = new Set(['--dir', '--variant', '--out', '--target', '--api-key']);
const BOOL_FLAGS = new Set(['--dry-run']);

const FLAG_HELP = {
  '--dir': 'doc set folder (default: "docSet" from keendocs.json, else ./docs)',
  '--variant': 'publish only this variant (plus doc-set-wide files)',
  '--out': 'zip path (default: dist/keendocs-<docSet>[-<variant>].zip)',
  '--target': 'target name from keendocs.json, or an http(s) URL',
  '--api-key': 'API key (else target.apiKey, apiKey, KEENDOCS_API_KEY)',
  '--dry-run': 'server runs everything except the commit',
};

function globalHelp() {
  const lines = [
    '',
    `  ${bold('keendocs')} v${CLI_VERSION} — validate, pack and publish keen-docs content bundles`,
    '',
    `  ${bold('Usage:')} keendocs <command> [options]`,
    '',
    `  ${bold('Commands:')}`,
  ];
  for (const [name, def] of Object.entries(COMMANDS)) lines.push(`    ${cyan(name.padEnd(10))} ${def.summary}`);
  lines.push('', `  ${bold('Options:')}`, '    --help, -h     show help (also per command)', '    --version, -V  print the version', '');
  return lines.join('\n');
}

function commandHelp(name) {
  const def = COMMANDS[name];
  const lines = ['', `  ${def.summary}`, '', `  ${bold('Usage:')} ${def.usage}`, '', `  ${bold('Options:')}`];
  for (const f of def.flags) lines.push(`    ${f.padEnd(12)} ${FLAG_HELP[f]}`);
  lines.push('');
  return lines.join('\n');
}

class UsageError extends Error {}

// Hand-rolled parser: `--flag value`, `--flag=value`, boolean flags.
function parseArgs(command, rest) {
  const allowed = new Set(COMMANDS[command].flags);
  const opts = {};
  for (let i = 0; i < rest.length; i++) {
    let arg = rest[i];
    let value;
    const eq = arg.indexOf('=');
    if (arg.startsWith('--') && eq !== -1) {
      value = arg.slice(eq + 1);
      arg = arg.slice(0, eq);
    }
    if (!arg.startsWith('-')) throw new UsageError(`Unexpected argument: ${arg}`);
    if (!allowed.has(arg)) throw new UsageError(`Unknown option for '${command}': ${arg}`);
    const key = arg.slice(2).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    if (BOOL_FLAGS.has(arg)) {
      if (value !== undefined) throw new UsageError(`${arg} takes no value`);
      opts[key] = true;
    } else if (VALUE_FLAGS.has(arg)) {
      if (value === undefined) value = rest[++i];
      if (value === undefined || value === '') throw new UsageError(`${arg} needs a value`);
      opts[key] = value;
    }
  }
  return opts;
}

// Validate and print; returns the scan, or null (after printing) on errors.
function runValidation(config, opts) {
  const dir = resolveDocSetDir(config, opts.dir);
  console.log(`\n  ${bold('Validating')} ${dir}${opts.variant ? dim(` (variant ${opts.variant})`) : ''}`);
  const scan = scanDocSet(dir, { variant: opts.variant });
  printIssues(scan);
  if (scan.errors.length) {
    console.error(`\n  ${red(`${scan.errors.length} error(s)`)} — nothing was packed.\n`);
    return null;
  }
  console.log(`  ${green('ok')} ${scan.docSet.code}: ${scan.variants.join(', ')} ${dim(`(${scan.files.length} files, ${scan.pageCount} pages)`)}`);
  return { dir, scan };
}

async function cmdValidate(config, opts) {
  const ok = runValidation(config, opts);
  if (ok) console.log();
  return ok ? 0 : 1;
}

async function cmdPack(config, opts) {
  const ok = runValidation(config, opts);
  if (!ok) return 1;
  const { buffer, manifest } = await packBundle(ok.scan);
  const out = opts.out
    ? path.resolve(opts.out)
    : path.resolve(config.docSet && config.projectDir ? config.projectDir : process.cwd(), 'dist', defaultZipName(manifest.docSet, opts.variant));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, buffer);
  console.log(`  ${green('packed')} ${out} ${dim(`(${formatBytes(buffer.length)})`)}`);
  console.log(`  ${dim(`contentSha ${manifest.contentSha}`)}\n`);
  return 0;
}

function counts(c) {
  if (!c) return '';
  return `${c.stored ?? 0} stored, ${c.unchanged ?? 0} unchanged, ${c.removed ?? 0} removed`;
}

function printPublishResult(body) {
  const v = body.verdict === 'unchanged' ? yellow('unchanged') : green(body.verdict || 'ok');
  console.log(`\n  ${bold(body.docSet || 'doc set')}: ${v}${body.dryRun ? dim(' (dry run, nothing written)') : ''}`);
  for (const [code, r] of Object.entries(body.variants || {})) {
    const verdict = r.verdict === 'unchanged' ? yellow(r.verdict) : green(r.verdict || '?');
    console.log(`    ${cyan(code)}: ${verdict}`);
    if (r.pages) console.log(`      pages:  ${counts(r.pages)}`);
    if (r.assets) console.log(`      assets: ${counts(r.assets)}`);
  }
  if (body.nav && body.nav.nodes != null) console.log(`    nav: ${body.nav.nodes} nodes`);
  console.log();
}

async function cmdPublish(config, opts) {
  let target;
  try {
    target = resolveTarget(config, { target: opts.target, apiKey: opts.apiKey });
  } catch (err) {
    console.error(`\n  ${red('Error:')} ${err.message}\n`);
    return 1;
  }
  if (!target.apiKey) {
    console.error(`\n  ${red('Error:')} no API key for ${target.url}.`);
    console.error(`  Set it via --api-key, "apiKey" on the target in .keendocs.json, or KEENDOCS_API_KEY.\n`);
    return 1;
  }

  const ok = runValidation(config, opts);
  if (!ok) return 1;
  const { buffer, manifest } = await packBundle(ok.scan);
  const filename = defaultZipName(manifest.docSet, opts.variant);

  console.log(`  ${bold('Uploading')} ${filename} ${dim(`(${formatBytes(buffer.length)})`)} → ${uploadUrl(target.url, opts.dryRun)} ${dim(`[${target.source}]`)}`);
  let res;
  try {
    res = await uploadBundle({ url: target.url, apiKey: target.apiKey, buffer, filename, dryRun: !!opts.dryRun });
  } catch (err) {
    console.error(`\n  ${red('Error:')} upload failed: ${err.cause ? err.cause.message || err.cause.code : err.message}\n`);
    return 1;
  }

  const { status, body, text } = res;
  if (status >= 200 && status < 300) {
    if (body) printPublishResult(body);
    else console.log(`\n  ${green(`HTTP ${status}`)} ${text}\n`);
    return 0;
  }
  if (status === 401) {
    console.error(`\n  ${red('Unauthorized (401):')} ${(body && body.error) || 'bad or missing API key'}\n`);
  } else if (status === 426) {
    console.error(`\n  ${red('Upgrade required (426):')} ${(body && (body.error || body.message)) || ''}`);
    console.error(`  Upgrade keendocs to >= ${(body && body.minVersion) || '?'} (this is v${CLI_VERSION}).\n`);
  } else if (status === 422 && body && Array.isArray(body.errors)) {
    console.error(`\n  ${red('Rejected (422):')} the server found ${body.errors.length} problem(s), nothing was written:`);
    for (const e of body.errors) console.error(`    - ${e}`);
    console.error();
  } else {
    console.error(`\n  ${red(`HTTP ${status}`)}`);
    if (text) console.error(`  ${text.slice(0, 2000)}`);
    console.error();
  }
  return 1;
}

const HANDLERS = { validate: cmdValidate, pack: cmdPack, publish: cmdPublish };

// Returns the process exit code.
async function main(argv = process.argv.slice(2)) {
  const [command, ...rest] = argv;
  if (!command || command === '--help' || command === '-h') {
    console.log(globalHelp());
    return 0;
  }
  if (command === '--version' || command === '-V') {
    console.log(`keendocs v${CLI_VERSION}`);
    return 0;
  }
  if (!COMMANDS[command]) {
    console.error(`\n  ${red('Error:')} unknown command: ${command}`);
    console.log(globalHelp());
    return 1;
  }
  if (rest.includes('--help') || rest.includes('-h')) {
    console.log(commandHelp(command));
    return 0;
  }

  let opts;
  try {
    opts = parseArgs(command, rest);
  } catch (err) {
    if (!(err instanceof UsageError)) throw err;
    console.error(`\n  ${red('Error:')} ${err.message}`);
    console.log(commandHelp(command));
    return 1;
  }

  let config;
  try {
    config = loadConfig();
  } catch (err) {
    console.error(`\n  ${red('Error:')} ${err.message}\n`);
    return 1;
  }
  return HANDLERS[command](config, opts);
}

module.exports = { main, parseArgs };
