/**
 * aibo 后台网关：静态 admin + /v1 反代到 Midway (7001)
 * 用法：pm2 start ops/windows/gateway-admin.mjs --name aibo-gateway-admin
 * 环境变量：ADMIN_ROOT、GATEWAY_ADMIN_PORT、API_PORT
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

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

const GZIP_EXTS = new Set(['.html', '.js', '.css', '.json', '.svg', '.xml', '.txt']);

function cacheControl(filePath) {
  const base = path.basename(filePath);
  if (base === 'index.html' || base === '_app.config.js') {
    return 'no-cache';
  }
  if (/[-.][\da-f]{8,}\./i.test(base)) {
    return 'public, max-age=31536000, immutable';
  }
  return 'public, max-age=3600';
}

function proxy(req, res) {
  // 视频等大文件上传可能超过默认超时，禁用两端空闲超时
  req.setTimeout(0);
  res.setTimeout(0);

  const opts = {
    hostname: API_HOST,
    port: API_PORT,
    path: req.url,
    method: req.method,
    headers: { ...req.headers, host: `${API_HOST}:${API_PORT}` },
    timeout: 0,
  };
  const p = http.request(opts, (r) => {
    res.writeHead(r.statusCode || 502, r.headers);
    r.pipe(res);
  });
  p.setTimeout(0);
  p.on('timeout', () => {
    p.destroy(new Error('upstream timeout'));
  });
  p.on('error', () => {
    if (!res.headersSent) {
      res.writeHead(502);
      res.end('Bad Gateway');
    } else {
      res.end();
    }
  });
  req.on('aborted', () => p.destroy());
  req.pipe(p);
}

function isApiRoute(url = '') {
  return url.startsWith('/v1/') || url.startsWith('/assets/');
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
    const ext = path.extname(filePath);
    const type = MIME[ext] || 'application/octet-stream';
    const headers = {
      'Content-Type': type,
      'Cache-Control': cacheControl(filePath),
      Vary: 'Accept-Encoding',
    };
    const accept = req.headers['accept-encoding'] || '';
    if (accept.includes('gzip') && GZIP_EXTS.has(ext) && data.length > 1024) {
      zlib.gzip(data, (gzipErr, compressed) => {
        if (gzipErr) {
          res.writeHead(200, headers);
          return res.end(data);
        }
        res.writeHead(200, {
          ...headers,
          'Content-Encoding': 'gzip',
        });
        res.end(compressed);
      });
      return;
    }
    res.writeHead(200, headers);
    res.end(data);
  });
}

http
  .createServer((req, res) => {
    if (isApiRoute(req.url)) {
      proxy(req, res);
      return;
    }
    staticFile(req, res);
  })
  .listen(PORT, () => {
    console.log(`[aibo-gateway-admin] http://0.0.0.0:${PORT}  root=${ROOT}`);
  });
