// Check: makes sure the project still follows its rules before you commit.
//  - no file in src/ is over 300 lines (src/vendor is skipped: those are outside libraries)
//  - the build works
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from './build.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const LIMIT = 300;
const problems = [];

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { if (name !== 'vendor') walk(p); continue; }  // vendor/ = other people's libraries, not our code
    const lines = readFileSync(p, 'utf8').split('\n').length;
    if (lines > LIMIT) problems.push(`${relative(ROOT, p)} has ${lines} lines (limit ${LIMIT}). Split it into smaller files.`);
  }
}
walk(join(ROOT, 'src'));

try { build(); } catch (e) { problems.push('Build failed: ' + e.message); }

if (problems.length) { console.error('Check failed:\n - ' + problems.join('\n - ')); process.exit(1); }
console.log(`Check passed: every file is under ${LIMIT} lines and the build works.`);
