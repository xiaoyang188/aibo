/**
 * aibo 官网 PC 网关：静态 web (MPA) + /api 反代到 Midway (7001)
 * 开发时 Vite 把 /api 去掉前缀；生产网关保持一致。
 * 用法：pm2 start ops/windows/gateway-web.mjs --name aibo-gateway-web
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(process.env.WEB_ROOT || 'D:/aibo/web');
const PORT = Number(process.env.GATEWAY_WEB_PORT || 8091);
const API_HOST = process.env.API_HOST || '127.0.0.1';
const API_PORT = Number(process.env.API_PORT || 7001);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
};

function proxyApi(req, res, body) {
  const apiPath = req.url.replace(/^\/api/, '') || '/';
  const opts = {
    hostname: API_HOST,
    port: API_PORT,
    path: apiPath,
    method: req.method,
    headers: { ...req.headers, host: `${API_HOST}:${API_PORT}` },
  };
  const p = http.request(opts, (r) => {
    res.writeHead(r.statusCode || 502, r.headers);
    r.pipe(res);
  });
  p.on('error', () => {
    res.writeHead(502);
    res.end('Bad Gateway');
  });
  if (body?.length) p.write(body);
  p.end();
}

function resolveUnderRoot(rel) {
  const safe = rel.replace(/^\/+/, '') || 'index.html';
  const filePath = path.resolve(ROOT, safe);
  const prefix = ROOT.endsWith(path.sep) ? ROOT : ROOT + path.sep;
  if (filePath !== ROOT && !filePath.startsWith(prefix)) return null;
  return filePath;
}

function staticFile(req, res) {
  let rel = decodeURIComponent(req.url.split('?')[0]);
  if (rel === '/') rel = 'index.html';
  let filePath = resolveUnderRoot(rel);
  if (!filePath) {
    res.writeHead(403);
    return res.end();
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404);
    return res.end('Not Found');
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream',
    });
    res.end(data);
  });
}

http
  .createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const body = Buffer.concat(chunks);
      if (req.url.startsWith('/api/')) proxyApi(req, res, body);
      else staticFile(req, res);
    });
  })
  .listen(PORT, () => {
    console.log(`[aibo-gateway-web] http://0.0.0.0:${PORT}  root=${ROOT}`);
  });
