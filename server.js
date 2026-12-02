// Servidor de sinalização: só apresenta os navegadores uns aos outros.
// O vídeo/áudio NÃO passa por aqui (vai direto entre os navegadores).
const http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer } = require('ws');
const PORT = process.env.PORT || 3000;
const ROOM = process.env.ROOM_NAME || 'Mulas do Clutch';
const PASS = process.env.SALA_SENHA || '';
const ICE = process.env.ICE_SERVERS ? JSON.parse(process.env.ICE_SERVERS)
  : [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];

const srv = http.createServer((q, r) => {
  if (q.url.startsWith('/api/info')) {
    r.writeHead(200, { 'Content-Type': 'application/json' });
    return r.end(JSON.stringify({ room: ROOM, needsPassword: !!PASS, iceServers: ICE }));
  }
  if (q.url === '/health') { r.writeHead(200); return r.end('ok'); }
  r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  r.end(fs.readFileSync(path.join(__dirname, 'public', 'index.html')));
});

const wss = new WebSocketServer({ server: srv, path: '/ws', maxPayload: 65536 });
const clients = new Map(); let seq = 0;
const send = (c, o) => { if (c.ws.readyState === 1) c.ws.send(JSON.stringify(o)); };
const all = (o, except) => clients.forEach(c => c.id !== except && send(c, o));

wss.on('connection', ws => {
  let me = null; ws.isAlive = true; ws.on('pong', () => ws.isAlive = true);
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!me) {
      if (m.type !== 'join') return;
      if (PASS && m.password !== PASS) return send({ ws }, { type: 'error', message: 'Senha incorreta' });
      if (clients.size >= 30) return send({ ws }, { type: 'error', message: 'Sala cheia' });
      me = { id: 'u' + (++seq), ws, name: String(m.name || 'Anônimo').slice(0, 24), live: false };
      send(me, { type: 'joined', id: me.id, peers: [...clients.values()].map(p => ({ id: p.id, name: p.name, live: p.live })) });
      clients.set(me.id, me);
      all({ type: 'peer-joined', peer: { id: me.id, name: me.name, live: false } }, me.id);
      return;
    }
    if (m.type === 'live') { me.live = !!m.live; all({ type: 'live', id: me.id, live: me.live }, me.id); }
    else if (m.type === 'signal') { const t = clients.get(m.to); if (t) send(t, { type: 'signal', from: me.id, data: m.data }); }
  });
  ws.on('close', () => { if (me) { clients.delete(me.id); all({ type: 'peer-left', id: me.id }); } });
});
setInterval(() => wss.clients.forEach(w => { if (!w.isAlive) return w.terminate(); w.isAlive = false; w.ping(); }), 30000);
srv.listen(PORT, () => console.log('Mulas do Clutch rodando em http://localhost:' + PORT));
