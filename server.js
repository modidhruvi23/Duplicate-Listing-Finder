const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { runMatching } = require('./matcher');

const PORT = Number(process.env.PORT || 4173);
const ROOT = __dirname;
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.csv': 'text/csv; charset=utf-8', '.svg': 'image/svg+xml' };

function json(response, data) {
  response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(data));
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
  if (url.pathname === '/api/results') {
    try { json(response, runMatching()); }
    catch (error) { response.writeHead(500, { 'Content-Type': 'application/json' }); response.end(JSON.stringify({ error: error.message })); }
    return;
  }
  if (url.pathname === '/groups.csv') {
    try { runMatching(); } catch (error) { response.writeHead(500); response.end(error.message); return; }
    response.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="groups.csv"' });
    response.end(fs.readFileSync(path.join(ROOT, 'groups.csv')));
    return;
  }
  const relative = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
  const target = path.resolve(ROOT, relative);
  if (!target.startsWith(`${ROOT}${path.sep}`) && target !== path.join(ROOT, 'index.html')) { response.writeHead(403); response.end('Forbidden'); return; }
  fs.readFile(target, (error, contents) => {
    if (error) { response.writeHead(404); response.end('Not found'); return; }
    response.writeHead(200, { 'Content-Type': MIME[path.extname(target)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    response.end(contents);
  });
});

server.listen(PORT, '127.0.0.1', () => console.log(`Duplicate Listing Finder is ready at http://127.0.0.1:${PORT}`));
