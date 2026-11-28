#!/usr/bin/env node

// =============================================================================
// keendocs — validate, pack and publish keen-docs content bundles
// =============================================================================
// Usage:
//   keendocs <command> [options]      (after `npm link` / `npm i -g`)
//   node bin/keendocs.js <command> [options]
// =============================================================================

const { main } = require('../lib/cli');

main().then(
  code => { process.exitCode = code; },
  err => {
    console.error(`\n  Error: ${err && err.stack ? err.stack : err}\n`);
    process.exitCode = 1;
  },
);
