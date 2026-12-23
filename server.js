import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';

const assets = {
  '/': ['index.html', 'text/html'],
  '/style.css': ['style.css', 'text/css'],
  '/app.js': ['app.js', 'text/javascript'],
  '/audit.js': ['audit.js', 'text/javascript'],
  '/comparison.js': ['comparison.js', 'text/javascript'],
  '/model.js': ['model.js', 'text/javascript'],
  '/provenance.js': ['provenance.js', 'text/javascript']
};
const files = new Map(Object.entries(assets).map(([route, [file, type]]) => [
  route, { type, body: readFileSync(new URL('./public/' + file, import.meta.url)) }
]));
const server = createServer((req, res) => {
  const asset = files.get(req.url.split('?')[0]);
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end('Method not allowed');
  } else if (!asset) {
    res.writeHead(404).end('Not found');
  } else {
    res.writeHead(200, { 'Content-Type': asset.type + '; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(req.method === 'HEAD' ? undefined : asset.body);
  }
});

const host = '127.0.0.1';
server.listen(Number(process.env.PORT ?? 3000), host, () => {
  console.log('ProofDesk is running at http://' + host + ':' + server.address().port);
});
