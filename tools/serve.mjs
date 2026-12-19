// เซิร์ฟเวอร์ทดลองในเครื่อง: npm start
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = normalize(fileURLToPath(new URL('..', import.meta.url)));
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
export const serve = (port = 0) => new Promise(ok => {
  const srv = http.createServer(async (q, r) => {
    try {
      const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = normalize(join(root, p.endsWith('/') ? `${p}index.html` : p));
      if (!f.startsWith(root) || f.includes(`${sep}.git`)) throw new Error('นอกโฟลเดอร์');
      const b = await readFile(f);
      r.writeHead(200, { 'Content-Type': `${TYPE[extname(f)] || 'application/octet-stream'}; charset=utf-8`, 'Cache-Control': 'no-store' }); r.end(b);
    } catch { r.writeHead(404); r.end('404'); }
  }).listen(port, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${srv.address().port}/`, close: () => srv.close() }));
});
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) console.log('เปิดที่', (await serve(Number(process.argv[2]) || 8140)).url);
