/**
 * aibo 后台网关：静态 admin + /v1 反代到 Midway (7001)
 * 用法：pm2 start ops/windows/gateway-admin.mjs --name aibo-gateway-admin
 * 环境变量：ADMIN_ROOT、GATEWAY_ADMIN_PORT、API_PORT
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(process.env.ADMIN_ROOT || 'D:/aibo/admin');
const PORT = Number(process.env.GATEWAY_ADMIN_PORT || 8092);
const API_HOST = process.env.API_HOST || '127.0.0.1';
const API_PORT = Number(process.env.API_PORT || 7001);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.zip': 'application/zip',
};

function proxy(req, res, body) {
  const opts = {
    hostname: API_HOST,
    port: API_PORT,
    path: req.url,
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
    filePath = resolveUnderRoot('index.html');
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
      if (req.url.startsWith('/v1/')) proxy(req, res, body);
      else staticFile(req, res);
    });
  })
  .listen(PORT, () => {
    console.log(`[aibo-gateway-admin] http://0.0.0.0:${PORT}  root=${ROOT}`);
  });
