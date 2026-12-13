const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT || 3002);
const rooms = new Map();

function issueCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do {
    code = 'DUEL-' + Array.from({length: 6}, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  } while (rooms.has(code));
  return code;
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk; if (body.length > 2e6) req.destroy(); });
    req.on('end', () => {
      try { resolve(body ? JSON.parse(body) : {}); }
      catch (error) { reject(error); }
    });
  });
}

function sendJson(res, status, value) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
  });
  res.end(JSON.stringify(value));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'OPTIONS') {
    return sendJson(res, 204, {});
  }

  if (url.pathname === '/api/rooms' && req.method === 'GET') {
    const waiting = [...rooms.values()].filter(room => room.waiting).map(room => ({code: room.code}));
    return sendJson(res, 200, {rooms: waiting});
  }

  if (url.pathname === '/api/rooms/create' && req.method === 'POST') {
    const code = issueCode();
    const room = {code, waiting: true, state: null, revision: 0, updatedAt: Date.now()};
    rooms.set(code, room);
    return sendJson(res, 200, room);
  }

  if (url.pathname === '/api/rooms/join' && req.method === 'POST') {
    try {
      const body = await readJson(req);
      const code = String(body.code || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) return sendJson(res, 404, {error: 'Room not found'});
      if (!room.waiting) return sendJson(res, 409, {error: 'Room is already full'});
      room.waiting = false;
      room.updatedAt = Date.now();
      return sendJson(res, 200, {code, player: 1, state: room.state, revision: room.revision});
    } catch (_) { return sendJson(res, 400, {error: 'Invalid request'}); }
  }

  if (url.pathname.startsWith('/api/rooms/') && req.method === 'GET') {
    const code = decodeURIComponent(url.pathname.slice('/api/rooms/'.length)).toUpperCase();
    const room = rooms.get(code);
    if (!room) return sendJson(res, 404, {error: 'Room not found'});
    return sendJson(res, 200, {code, waiting: room.waiting, state: room.state, revision: room.revision, updatedAt: room.updatedAt});
  }

  if (url.pathname.startsWith('/api/rooms/') && url.pathname.endsWith('/state') && req.method === 'POST') {
    try {
      const code = decodeURIComponent(url.pathname.slice('/api/rooms/'.length, -'/state'.length)).toUpperCase();
      const room = rooms.get(code);
      if (!room) return sendJson(res, 404, {error: 'Room not found'});
      const body = await readJson(req);
      room.state = body.state;
      room.revision += 1;
      room.updatedAt = Date.now();
      return sendJson(res, 200, {revision: room.revision});
    } catch (_) { return sendJson(res, 400, {error: 'Invalid request'}); }
  }

  const relative = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  const file = path.resolve(__dirname, relative);
  if (!file.startsWith(__dirname + path.sep) && file !== path.join(__dirname, 'index.html')) {
    return sendJson(res, 403, {error: 'Forbidden'});
  }
  fs.readFile(file, (error, data) => {
    if (error) return sendJson(res, 404, {error: 'Not found'});
    const ext = path.extname(file);
    const type = ext === '.html' ? 'text/html; charset=utf-8' : ext === '.js' ? 'text/javascript; charset=utf-8' : ext === '.css' ? 'text/css; charset=utf-8' : 'application/octet-stream';
    res.writeHead(200, {'Content-Type': type, 'Cache-Control': 'no-cache'});
    res.end(data);
  });
});

setInterval(() => {
  const cutoff = Date.now() - 30 * 60 * 1000;
  for (const [code, room] of rooms) {
    if (room.updatedAt < cutoff) rooms.delete(code);
  }
}, 60 * 1000);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`DUEL server listening on http://0.0.0.0:${PORT}`);
});
