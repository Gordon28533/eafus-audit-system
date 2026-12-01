// Dev server: builds the app, serves it at http://localhost:5173 and reloads the page whenever you save a file in src/.
import { createServer } from 'node:http';
import { readFileSync, watch } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from './build.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT) || 5173;
let version = Date.now().toString();

function rebuild(reason) {
  try { build({ dev: true }); version = Date.now().toString(); console.log(`[dev] rebuilt${reason ? ' (' + reason + ')' : ''}`); }
  catch (e) { console.error('[dev] build failed:', e.message); }
}
rebuild();

let timer;
watch(join(ROOT, 'src'), { recursive: true }, (_, file) => {
  clearTimeout(timer);
  timer = setTimeout(() => rebuild(file), 120);
});

createServer((req, res) => {
  if (req.url === '/__version') { res.writeHead(200, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' }); return res.end(version); }
  if (req.url === '/' || req.url.startsWith('/?') || req.url === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(readFileSync(join(ROOT, 'dist', 'EAFUS.html')));
  }
  res.writeHead(404); res.end('Not found');
}).listen(PORT, () => console.log(`[dev] EAFUS running at http://localhost:${PORT}  (Ctrl+C to stop)`));
