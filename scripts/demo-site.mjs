/** The website of the made-up company on a port of its own, as a real customer's website would be: pnpm demo:site */
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../public/', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
};

export function serve({
  port = 4180,
  sanad = 'http://localhost:3021',
  key = 'pk_kuruvi_demo',
} = {}) {
  const server = createServer((request, response) => {
    let path = normalize(decodeURIComponent(new URL(request.url, 'http://x').pathname));
    if (path === sep) path = `${sep}kuruvi${sep}index.html`;
    const file = join(root, path);
    if (!file.startsWith(join(root, 'kuruvi')) || !existsSync(file) || !statSync(file).isFile()) {
      response.writeHead(404, { 'content-type': 'text/plain' }).end('Not found');
      return;
    }
    response.setHeader('content-type', TYPES[extname(file)] ?? 'application/octet-stream');
    if (extname(file) !== '.html') return void createReadStream(file).pipe(response);
    // The page as its owner would write it: the script comes from Sanad, not from here.
    response.end(
      readFileSync(file, 'utf8')
        .replace(/src="\/widget\.js"/, `src="${sanad}/widget.js"`)
        .replace(/data-bot="[^"]*"/, `data-bot="${key}"`),
    );
  });
  return new Promise((done) => server.listen(port, '127.0.0.1', () => done(server)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await serve({ key: process.argv[2] });
  console.log('http://localhost:4180/');
}
