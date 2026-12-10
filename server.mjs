import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_PUBLISHABLE_KEY;
const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url ?? '') &&
  /^sb_publishable_[A-Za-z0-9_-]+$/.test(key ?? '');

const assets = new Map([
  ['/', ['index.html', 'text/html']],
  ['/style.css', ['style.css', 'text/css']],
  ['/app.js', ['app.js', 'text/javascript']],
]);

createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  if (path === '/config.json') {
    response.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    response.end(JSON.stringify(configured ? { url: url.replace(/\/$/, ''), key } : null));
    return;
  }

  const asset = assets.get(path);
  if (!asset) {
    response.writeHead(404).end();
    return;
  }
  const [filename, type] = asset;
  try {
    const content = await readFile(new URL(`./public/${filename}`, import.meta.url));
    response.writeHead(200, { 'Content-Type': `${type}; charset=utf-8` });
    response.end(content);
  } catch {
    response.writeHead(500).end();
  }
}).listen(3000, '0.0.0.0');
