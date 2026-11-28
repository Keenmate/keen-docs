// ---------------------------------------------------------------------------
// Terminal formatting. Colors only on a TTY and when NO_COLOR is unset.
// ---------------------------------------------------------------------------
'use strict';

const useColor = !!process.stdout.isTTY && !process.env.NO_COLOR;
const wrap = code => s => (useColor ? `\x1b[${code}m${s}\x1b[0m` : String(s));

const bold = wrap(1);
const dim = wrap(2);
const red = wrap(31);
const green = wrap(32);
const yellow = wrap(33);
const cyan = wrap(36);

function formatBytes(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

function printIssues({ errors, warnings }) {
  for (const w of warnings) console.log(`  ${yellow('warning')} ${w}`);
  for (const e of errors) console.error(`  ${red('error')}   ${e}`);
}

module.exports = { bold, dim, red, green, yellow, cyan, formatBytes, printIssues };
