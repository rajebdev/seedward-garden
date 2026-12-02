// Local static development server for Seedward (Node 22, standard library only).
// Serves ./game at http://127.0.0.1:8080 (or --port <n>).

import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const gameRoot = resolve(fileURLToPath(new URL('./game', import.meta.url)));
const portArgIdx = process.argv.indexOf('--port');
const parsedPort = portArgIdx >= 0 ? Number(process.argv[portArgIdx + 1]) : 8080;
const serverPort = Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort < 65536 ? parsedPort : 8080;

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
};

const server = createServer((req, res) => {
  const parsedUrl = new URL(req.url ?? '/', 'http://127.0.0.1');
  let reqPath = decodeURIComponent(parsedUrl.pathname);
  if (reqPath.endsWith('/')) reqPath += 'index.html';

  const resolvedFile = resolve(join(gameRoot, normalize(reqPath)));
  if (resolvedFile !== gameRoot && !resolvedFile.startsWith(gameRoot + sep)) {
    res.writeHead(403).end('Forbidden');
    return;
  }

  let fileSize: number;
  try {
    const info = statSync(resolvedFile);
    if (!info.isFile()) throw new Error('Not a file');
    fileSize = info.size;
  } catch {
    res.writeHead(404).end('Not found');
    return;
  }

  const mime = CONTENT_TYPES[extname(resolvedFile).toLowerCase()] ?? 'application/octet-stream';
  res.writeHead(200, {
    'content-type': mime,
    'content-length': fileSize,
    'cache-control': 'no-store',
  });
  createReadStream(resolvedFile).pipe(res);
});

server.listen(serverPort, '127.0.0.1', () => {
  console.log(`Seedward running at http://127.0.0.1:${serverPort}`);
});
