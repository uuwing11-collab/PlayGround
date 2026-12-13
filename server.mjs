import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomInt, randomUUID } from 'node:crypto';
import { extname, resolve, sep } from 'node:path';
import { WebSocketServer, WebSocket } from 'ws';

const root = process.env.STATIC_DIR ? resolve(process.env.STATIC_DIR) : resolve(process.cwd(), 'dist');
const port = Number(process.env.PORT || 3000);
const rooms = new Map();
const cards = [
  { n: '灰色の騎士', p: 1800, a: 1200, t: 'MONSTER' },
  { n: '機械の槍', p: 1400, a: 800, t: 'MONSTER' },
  { n: '黒き突撃', p: 0, a: 0, t: 'SPELL' },
  { n: '鉄壁の盾', p: 1600, a: 1000, t: 'MONSTER' },
  { n: '奇跡の光', p: 0, a: 0, t: 'SPELL' },
];

function send(ws, data) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
}
function roomList() {
  return [...rooms.values()]
    .filter((room) => !room.game && room.players.length < 2)
    .map((room) => ({ id: room.id, host: room.players[0]?.name || 'DUELIST', count: room.players.length }));
}
function broadcastRooms() {
  const data = JSON.stringify({ type: 'rooms', rooms: roomList() });
  for (const client of wss.clients) if (client.readyState === WebSocket.OPEN) client.send(data);
}
function cleanName(value) {
  return String(value || 'DUELIST').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 16) || 'DUELIST';
}
function makeDeck() {
  return Array.from({ length: 20 }, (_, i) => ({ ...cards[i % cards.length], uid: randomUUID() }))
    .sort(() => Math.random() - 0.5);
}
function draw(player, count = 1) {
  for (let i = 0; i < count && player.deck.length; i++) player.hand.push(player.deck.pop());
}
function startGame(room) {
  for (const [index, player] of room.players.entries()) {
    player.side = index === 0 ? 'p1' : 'p2';
    player.deck = makeDeck();
    player.hand = [];
    player.field = Array(7).fill(null);
    player.lp = 8000;
    draw(player, 5);
  }
  room.game = { turn: Math.random() < 0.5 ? 'p1' : 'p2', phase: 1, over: false };
  broadcastState(room);
}
function visibleCard(card, hidden = false) {
  if (!card) return null;
  if (hidden && card.dark) return { n: '裏側表示', p: 0, a: 0, t: card.t, dark: true };
  return { n: card.n, p: card.p, a: card.a, t: card.t, dark: Boolean(card.dark), attacked: Boolean(card.attacked) };
}
function viewFor(room, player) {
  const opponent = room.players.find((p) => p !== player);
  const game = room.game;
  return {
    type: 'state',
    state: {
      roomId: room.id,
      selfName: player.name,
      opponentName: opponent.name,
      own: player.field.map((card) => visibleCard(card)),
      opp: opponent.field.map((card) => visibleCard(card, true)),
      hand: player.hand.map((card) => visibleCard(card)),
      opponentHandCount: opponent.hand.length,
      playerLP: player.lp,
      oppLP: opponent.lp,
      turn: game.turn === player.side ? 'player' : 'opp',
      phase: game.phase,
      over: game.over,
      winner: game.winner ? (game.winner === player.side ? 'player' : 'opp') : null,
    },
  };
}
function broadcastState(room) {
  if (!room.game || room.players.length !== 2) return;
  for (const player of room.players) send(player.ws, viewFor(room, player));
}
function reject(ws, message) {
  send(ws, { type: 'error', message });
}
function removeRoomFor(ws, notifySelf = false) {
  const room = ws.room;
  if (!room) return;
  const other = room.players.find((player) => player !== ws.player);
  if (other) {
    send(other.ws, { type: 'opponentLeft' });
    other.ws.room = null;
    other.ws.player = null;
  }
  rooms.delete(room.id);
  ws.room = null;
  ws.player = null;
  if (notifySelf) send(ws, { type: 'left' });
  broadcastRooms();
}
function finishIfNeeded(room) {
  const [p1, p2] = room.players;
  if (p1.lp <= 0 || p2.lp <= 0) {
    room.game.over = true;
    room.game.winner = p1.lp > p2.lp ? p1.side : p2.side;
  }
}
function play(room, player, action) {
  const game = room.game;
  if (!game || game.over) return reject(player.ws, 'このデュエルは終了しています。');
  if (game.turn !== player.side) return reject(player.ws, 'あなたのターンではありません。');
  const own = player.field;
  const opponent = room.players.find((p) => p !== player);

  if (action.type === 'summon' || action.type === 'set') {
    const index = Number(action.index);
    if (!Number.isInteger(index) || index < 0 || index >= player.hand.length) return reject(player.ws, '手札を確認できませんでした。');
    const card = player.hand[index];
    const start = card.t === 'SPELL' ? 4 : 0;
    const end = card.t === 'SPELL' ? 7 : 4;
    const slot = own.findIndex((value, i) => i >= start && i < end && !value);
    if (slot < 0) return reject(player.ws, '該当するゾーンが満杯です。');
    player.hand.splice(index, 1);
    own[slot] = action.type === 'set'
      ? { ...card, n: '裏側表示', p: 0, dark: true, attacked: false }
      : { ...card, p: card.t === 'SPELL' ? 0 : card.p, dark: false, attacked: false };
  } else if (action.type === 'attack') {
    const index = Number(action.index);
    const attacker = own[index];
    if (!Number.isInteger(index) || index < 0 || index >= 4 || !attacker || attacker.p <= 0 || attacker.attacked) return reject(player.ws, '攻撃できるモンスターを選択してください。');
    attacker.attacked = true;
    game.phase = 2;
    const targetIndex = opponent.field.findIndex((card) => card && card.p > 0);
    if (targetIndex < 0) {
      opponent.lp -= attacker.p;
    } else {
      const target = opponent.field[targetIndex];
      if (attacker.p >= target.p) {
        opponent.lp -= attacker.p - target.p;
        opponent.field[targetIndex] = null;
      } else {
        player.lp -= target.p - attacker.p;
        own[index] = null;
      }
    }
    finishIfNeeded(room);
  } else if (action.type === 'endTurn') {
    const next = opponent;
    game.turn = next.side;
    game.phase = 1;
    for (const card of next.field) if (card) card.attacked = false;
    draw(next);
  } else {
    return reject(player.ws, '未対応の操作です。');
  }
  broadcastState(room);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  if (req.method === 'GET' && url.pathname === '/api/rooms') {
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    return res.end(JSON.stringify({ rooms: roomList() }));
  }
  const relative = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
  const path = resolve(root, relative);
  if (path !== root && !path.startsWith(root + sep)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  try {
    const body = await readFile(path);
    const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8' };
    res.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  }
});
const wss = new WebSocketServer({ noServer: true, maxPayload: 2048 });
server.on('upgrade', (req, socket, head) => {
  const host = req.headers.host;
  let originHost = host;
  try { if (req.headers.origin) originHost = new URL(req.headers.origin).host; } catch { originHost = ''; }
  if (new URL(req.url || '/', `http://${host}`).pathname !== '/ws' || (req.headers.origin && originHost !== host)) {
    socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
    socket.destroy();
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
});
wss.on('connection', (ws) => {
  send(ws, { type: 'rooms', rooms: roomList() });
  ws.on('message', (buffer) => {
    let data;
    try { data = JSON.parse(buffer.toString()); } catch { return reject(ws, '受信データを読み取れませんでした。'); }
    if (!data || typeof data.type !== 'string') return;
    if (data.type === 'list') return send(ws, { type: 'rooms', rooms: roomList() });
    if (data.type === 'leave') return removeRoomFor(ws, true);
    if (data.type === 'create') {
      if (ws.player) return reject(ws, 'すでにルームに参加しています。');
      let id;
      do { id = randomInt(100000, 999999).toString(); } while (rooms.has(id));
      const room = { id, players: [], game: null };
      const player = { id: randomUUID(), ws, name: cleanName(data.name), side: null, hand: [], field: [], deck: [], lp: 8000 };
      room.players.push(player);
      rooms.set(id, room);
      ws.room = room;
      ws.player = player;
      send(ws, { type: 'roomCreated', roomId: id });
      send(ws, { type: 'waiting', roomId: id });
      broadcastRooms();
      return;
    }
    if (data.type === 'join') {
      if (ws.player) return reject(ws, 'すでにルームに参加しています。');
      const id = String(data.roomId || '').replace(/[^0-9]/g, '').slice(0, 6);
      const room = rooms.get(id);
      if (!room || room.game || room.players.length !== 1) return reject(ws, 'ルームが見つからないか、すでに満員です。');
      const player = { id: randomUUID(), ws, name: cleanName(data.name), side: null, hand: [], field: [], deck: [], lp: 8000 };
      room.players.push(player);
      ws.room = room;
      ws.player = player;
      send(ws, { type: 'joined', roomId: id });
      startGame(room);
      broadcastRooms();
      return;
    }
    if (data.type === 'action') {
      if (!ws.player || !ws.room) return reject(ws, '先にルームへ参加してください。');
      play(ws.room, ws.player, data.action || {});
    }
  });
  ws.on('close', () => removeRoomFor(ws));
});
server.listen(port, '0.0.0.0', () => {
  console.log(`Duel Terminal online server listening on http://0.0.0.0:${port}`);
});
