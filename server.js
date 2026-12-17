/**
 * Servidor local ligero para HALO Estilistas (sin dependencias externas).
 * Sirve archivos estáticos y persiste turnos y bloqueos en data/halo-db.json.
 * Uso: node server.js
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'halo-db.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon'
};

function readDb() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      return {
        bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
        blocks: Array.isArray(parsed.blocks) ? parsed.blocks : []
      };
    }
  } catch {}
  return { bookings: [], blocks: [] };
}

function writeDb(db) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => { raw += chunk; });
    req.on('end', () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = decodeURIComponent(url.pathname);

  // Config Mercado Pago (local: modo demostración sin token)
  if (pathname === '/api/mp-config' && req.method === 'GET') {
    return sendJson(res, 200, { configured: false, mode: 'offline' });
  }

  // API Turnos
  if (pathname === '/api/bookings') {
    const db = readDb();
    if (req.method === 'GET') {
      return sendJson(res, 200, { configured: true, bookings: db.bookings });
    }
    if (req.method === 'POST') {
      const item = await parseBody(req);
      if (item && item.id) {
        const idx = db.bookings.findIndex(b => b.id === item.id);
        if (idx === -1) db.bookings.push(item);
        else db.bookings[idx] = item;
        writeDb(db);
      }
      return sendJson(res, 200, { ok: true });
    }
    if (req.method === 'PATCH') {
      const item = await parseBody(req);
      if (item && item.id) {
        const idx = db.bookings.findIndex(b => b.id === item.id);
        if (idx !== -1) db.bookings[idx] = { ...db.bookings[idx], ...item };
        else db.bookings.push(item);
        writeDb(db);
      }
      return sendJson(res, 200, { ok: true });
    }
    if (req.method === 'DELETE') {
      const id = url.searchParams.get('id');
      if (id) {
        db.bookings = db.bookings.filter(b => b.id !== id);
        writeDb(db);
      }
      return sendJson(res, 200, { ok: true });
    }
  }

  // API Bloqueos
  if (pathname === '/api/blocks') {
    const db = readDb();
    if (req.method === 'GET') {
      return sendJson(res, 200, { configured: true, blocks: db.blocks });
    }
    if (req.method === 'POST') {
      const item = await parseBody(req);
      if (item && item.id) {
        db.blocks.push(item);
        writeDb(db);
      }
      return sendJson(res, 200, { ok: true });
    }
    if (req.method === 'DELETE') {
      const id = url.searchParams.get('id');
      if (id) {
        db.blocks = db.blocks.filter(b => b.id !== id);
        writeDb(db);
      }
      return sendJson(res, 200, { ok: true });
    }
  }

  // Archivos estáticos
  let relPath = pathname === '/' ? '/index.html' : pathname;
  const fullPath = path.normalize(path.join(ROOT, relPath));
  if (!fullPath.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.stat(fullPath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not found');
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(fullPath).pipe(res);
  });
});

server.listen(PORT, () => {
  console.log(`HALO Estilistas disponible en http://localhost:${PORT}`);
});
