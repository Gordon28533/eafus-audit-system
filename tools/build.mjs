// Build: joins every file in src/ into ONE standalone file, dist/EAFUS.html.
// That single file is what you share or open by double-clicking. No internet or install needed to use it.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const read = (rel) => readFileSync(join(SRC, rel), 'utf8').replace(/\r\n/g, '\n');

export function build({ dev = false } = {}) {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  let html = read('index.html');

  // 1. <!-- @include path --> becomes the contents of that file
  html = html.replace(/<!-- @include ([\w./-]+) -->/g, (_, rel) => read(rel).trimEnd());

  // 2. Our own stylesheets are copied in (Google Fonts stays as a link)
  const css = [];
  html = html.replace(/<link rel="stylesheet" href="((?!https?:)[\w./-]+)">\n?/g, (_, rel) => {
    css.push(`/* ---- ${rel} ---- */\n${read(rel).trimEnd()}`);
    return '';
  });
  html = html.replace('</head>', () => `<style>\n${css.join('\n\n')}\n</style>\n</head>`);

  // 3. Our own scripts are copied in, in the same order as index.html lists them
  const js = [];
  html = html.replace(/<script src="((?!https?:)[\w./-]+)"><\/script>\n?/g, (_, rel) => {
    // '<!--' and '</script' inside code would confuse the browser's HTML reader, so they are written a safe way
    const code = read(rel).trimEnd().replaceAll('<!--', '<\\!--').replaceAll('</script', '<\\/script')
      .replace(/^\/\/# sourceMappingURL=.*$/gm, ''); // no links to debug files that do not exist
    js.push(`// ---- ${rel} ----\n${code}`);
    return '';
  });
  const devReload = dev
    ? `\n// ---- dev only: reload the page when a file changes ----\n(() => { let v; setInterval(async () => { try { const n = await (await fetch('/__version')).text(); if (v && n !== v) location.reload(); v = n; } catch (e) {} }, 800); })();`
    : '';
  // (a function is used so '$' signs inside library code are never treated as special)
  html = html.replace('</body>', () => `<script>\n${js.join('\n\n')}${devReload}\n</script>\n</body>`);

  // 4. One version number for the whole app, taken from package.json
  html = html.replaceAll('{{VERSION}}', 'v' + pkg.version);

  const left = html.match(/<!-- @include|<script src="(?!https?:)|<link rel="stylesheet" href="(?!https?:)/);
  if (left) throw new Error('Build left an unresolved reference: ' + left[0]);

  mkdirSync(join(ROOT, 'dist'), { recursive: true });
  const out = join(ROOT, 'dist', 'EAFUS.html');
  writeFileSync(out, html);
  return { out, bytes: Buffer.byteLength(html), files: css.length + js.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { out, bytes, files } = build();
  console.log(`Built ${out}  (${files} source files, ${(bytes / 1024).toFixed(0)} KB)`);
}
