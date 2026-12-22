// Servidor local para probar antes de subir a Vercel:  node dev-server.js
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.mp4': 'video/mp4', '.webm': 'video/webm', '.ico': 'image/x-icon' };
const PUBLIC_DIRS = ['media', 'admin', 'assets', 'iphone'];

http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://x');
  try {
    if (pathname.startsWith('/api/')) {
      const name = pathname.slice(5).replace(/[^a-z0-9-]/gi, '');
      const file = path.join(ROOT, 'api', name + '.js');
      if (!fs.existsSync(file)) { res.statusCode = 404; return res.end('Not found'); }
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const raw = Buffer.concat(chunks).toString('utf8');
      req.rawBody = raw;
      req.body = raw && (req.headers['content-type'] || '').includes('json') ? JSON.parse(raw) : raw;
      const mod = await import(pathToFileURL(file).href);
      return await mod.default(req, res);
    }
    let rel = decodeURIComponent(pathname);
    if (rel === '/') rel = String(req.headers.host || '').startsWith('calor.') ? '/calor.html' : '/index.html';
    if (rel.endsWith('/')) rel += 'index.html';
    const first = rel.split('/')[1];
    if (rel !== '/index.html' && !PUBLIC_DIRS.includes(first) && !/^\/[\w.-]+\.(html|ico|svg|png|txt)$/.test(rel)) {
      res.statusCode = 404; return res.end('Not found');
    }
    let file = path.normalize(path.join(ROOT, rel));
    if (!file.startsWith(ROOT)) { res.statusCode = 403; return res.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file) && fs.existsSync(file + '.html')) file += '.html';
    if (!fs.existsSync(file)) { res.statusCode = 404; return res.end('Not found'); }
    res.setHeader('Content-Type', TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream');
    fs.createReadStream(file).pipe(res);
  } catch (e) {
    console.error(e);
    res.statusCode = 500; res.end('Error: ' + e.message);
  }
}).listen(PORT, () => console.log(`Tienda:  http://localhost:${PORT}\nPanel:   http://localhost:${PORT}/admin  (contraseña: ${process.env.ADMIN_PASSWORD || 'admin123'})`));
