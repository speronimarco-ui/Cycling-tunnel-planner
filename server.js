// Serves the app on this computer. No dependencies.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const PUB = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };

const server = http.createServer((req, res) => {
  let f;
  try { const p = new URL(req.url, 'http://localhost').pathname; f = path.join(PUB, p === '/' ? 'index.html' : decodeURIComponent(p)); } catch (e) { f = ''; }
  if (!f.startsWith(PUB + path.sep)) { res.writeHead(404); return res.end(); }
  fs.readFile(f, (e, b) => {
    if (e) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(b);
  });
});
if (require.main === module) {
  const host = process.env.HOST || '127.0.0.1', first = Number(process.env.PORT) || 8080;
  let port = first;
  server.on('error', e => {
    if (e.code !== 'EADDRINUSE' || port >= first + 10) throw e;
    server.listen(++port, host);
  });
  server.on('listening', () => console.log(`Cycling tunnel planner is running. Open http://localhost:${port}`));
  server.listen(port, host);
}
module.exports = { server };
