/**
 * خادم «جلسة»: ملفات ثابتة + WebSocket للمزامنة الفورية بين الهوست واللاعبين والشاشة الكبيرة.
 * التشغيل:  node server/index.js   (المنفذ من platform.config.js أو متغير PORT)
 */
const http = require('http');
const fs = require('fs');
const zlib = require('zlib');
const crypto = require('crypto');
const path = require('path');
const os = require('os');
const platform = require('../config/platform.config');
const theme = require('../config/theme.config');
const registry = require('./registry');
const { attach } = require('./ws-lite');
const { Room } = require('./room');
const career = require('./career');
const { recent } = require('./boast');
const estimate = require('./estimate');
const tour = require('./tour');
const voice = require('./voice');
const calls = require('./calls');
const { uid } = require('./util');

const ROOT = path.join(__dirname, '..');
const PUBLIC = path.join(ROOT, 'public');
registry.load();

const rooms = new Map();
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};
const PAGES = { '/': 'index.html', '/host': 'host.html', '/tv': 'tv.html', '/play': 'play.html' };

/** الملفات تنضغط مرة وحدة وتبقى بالذاكرة. كل رابط js و css له رقم نسخة، فالمتصفح يحفظه وما ينزله إلا لو تغير */
const cache = new Map();
const hash = (buf) => crypto.createHash('sha1').update(buf).digest('hex').slice(0, 12);
function load(file) {
  const st = fs.statSync(file), old = cache.get(file);
  if (!st.isFile()) throw new Error('not a file');
  if (old && old.at === st.mtimeMs && !file.endsWith('.html')) return old;
  let buf = fs.readFileSync(file);
  const type = MIME[path.extname(file)] || 'application/octet-stream';
  if (file.endsWith('.html')) buf = Buffer.from(buf.toString('utf8').replace(/(src|href)="(\/(?:js|css)\/[\w.-]+)"/g, (m, k, u) => `${k}="${versioned(u, path.join(PUBLIC, u))}"`));
  const etag = hash(buf);
  if (old && old.etag === etag) return old;
  const e = { at: st.mtimeMs, buf, type, etag, gz: /text|javascript|json|svg/.test(type) ? zlib.gzipSync(buf, { level: 9 }) : null };
  cache.set(file, e);
  return e;
}
function versioned(url, file) { try { return `${url}?v=${load(file).etag}`; } catch (e) { return url; } }
function reply(req, res, e, forever) {
  const tag = `"${e.etag}"`, head = { 'Content-Type': e.type, ETag: tag, Vary: 'Accept-Encoding', 'Cache-Control': forever ? 'public, max-age=31536000, immutable' : 'no-cache' };
  if (String(req.headers['if-none-match'] || '').includes(e.etag)) { res.writeHead(304, head); res.end(); return; }
  const gz = e.gz && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  const body = gz ? e.gz : e.buf;
  if (gz) head['Content-Encoding'] = 'gzip';
  head['Content-Length'] = body.length;
  res.writeHead(200, head); res.end(body);
}
const texts = new Map();
function sendText(req, res, type, text) {
  const etag = hash(text); let e = texts.get(type);
  if (!e || e.etag !== etag) { e = { buf: Buffer.from(text), type, etag, gz: zlib.gzipSync(text) }; texts.set(type, e); }
  reply(req, res, e);
}
function sendFile(req, res, file) {
  let e;
  try { e = load(file); } catch (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('ما لقينا هذي الصفحة'); return; }
  reply(req, res, e, new URLSearchParams(req.url.split('?')[1] || '').get('v') === e.etag);      // نسخة قديمة أو بدون رقم ما تنحفظ للأبد
}
function inside(base, target) { const r = path.relative(base, target); return r && !r.startsWith('..') && !path.isAbsolute(r); }

const server = http.createServer((req, res) => {
  let url;
  try { url = decodeURIComponent(req.url.split('?')[0]); } catch (e) { res.writeHead(400); res.end(); return; }

  if (url === '/healthz' || url === '/_ah/health') {                 // فحص الصحة (Cloud Run / موازنات الحمل)
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end('ok'); return;
  }
  if (url === '/theme.css') {
    sendText(req, res, MIME['.css'], theme.toCss()); return;
  }
  if (url === '/api/cfg') {
    sendText(req, res, MIME['.json'], JSON.stringify(publicCfg())); return;
  }
  /* معلومات بسيطة لصفحة الانضمام: هل الغرفة موجودة، وش الفرق المتاحة، وهل فيه لعبة شغالة */
  if (url === '/api/room') {
    const room = rooms.get(String(new URL(req.url, 'http://x').searchParams.get('code') || ''));
    res.writeHead(200, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(room ? { ok: true, playing: !!room.session, game: room.session ? room.session.mod.name : null, teams: room.joinableTeams() } : { ok: false })); return;
  }
  /* لو الشاشة مفتوحة على localhost فالباركود لازم يحمل عنوان الجهاز على الشبكة عشان تفتحه الجوالات */
  if (url === '/api/lan') {
    const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '');
    const ip = local ? Object.values(os.networkInterfaces()).flat().find((i) => i && i.family === 'IPv4' && !i.internal) : null;
    res.writeHead(200, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ origin: ip ? `http://${ip.address}:${server.address().port}` : null })); return;
  }
  /* نسخة ثانية من سجل الألقاب الثابتة في كوكي يحطها الخادم: Safari يمسح تخزين الصفحة بعد أسبوع بدون زيارة، والكوكي هذي تبقى */
  if (url === '/api/keep') {
    if (req.method !== 'POST') { res.writeHead(405); res.end(); return; }
    let body = '';
    req.on('data', (d) => { body += d; if (body.length > 3500) req.destroy(); });
    req.on('end', () => {
      if (!/^[A-Za-z0-9_-]{2,3500}$/.test(body)) { res.writeHead(400); res.end(); return; }
      const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
      res.writeHead(204, { 'Set-Cookie': `jalsa.c=${body}; Path=/; Max-Age=34560000; SameSite=Lax${secure}`, 'Cache-Control': 'no-store' }); res.end();
    });
    return;
  }
  if (url === '/api/games') {
    res.writeHead(200, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-cache' });
    res.end(JSON.stringify(registry.list())); return;
  }
  if (url === '/api/titles') {                                       // ألقاب نادرة أصحابها وافقوا على نشرها في ديسكورد
    res.writeHead(200, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(recent()));
    return;
  }
  if (url === '/api/calls') {                                        // جلسات هوستها يبي لاعبين زيادة
    res.writeHead(200, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(calls.list(rooms)));
    return;
  }
  if (url === '/api/voice') {                                        // صفحة جلسة تتأكد: أي جلسة هوستها موافق على غرفة ديسكورد
    const codes = String(new URL(req.url, 'http://x').searchParams.get('codes') || '').split(',').filter((c) => /^\d{1,8}$/.test(c));
    res.writeHead(200, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(voice.status(rooms, codes)));
    return;
  }
  if (url === '/api/seats') {                                        // أسماء اللي ما ربطوا صوتهم، لقائمة «مين أنت؟» في ديسكورد
    const q = new URL(req.url, 'http://x').searchParams, l = voice.people(rooms.get(String(q.get('c') || '')), String(q.get('id') || ''));
    res.writeHead(l ? 200 : 404, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store' }); res.end(JSON.stringify(l || {})); return;
  }
  if (url === '/api/claim' && req.method === 'POST') {
    let body = '';
    req.on('data', (d) => { body += d; if (body.length > 500) req.destroy(); });
    req.on('end', async () => { let b = {}; try { b = JSON.parse(body) || {}; } catch (e) { /* فاضي */ } const code = await voice.claim(rooms.get(String(b.c || '')), String(b.o || ''), String(b.claim || '')); res.writeHead(code, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store' }); res.end('{}'); });
    return;
  }
  if (url === '/api/seat') {                                         // صفحة جلسة تربط لاعب بحسابه في ديسكورد. المفتاح k سري لكل لاعب
    const done = (code, o) => { res.writeHead(code, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); };
    if (req.method !== 'POST') { const q = new URL(req.url, 'http://x').searchParams; done(200, voice.info(rooms.get(String(q.get('c') || '')), String(q.get('k') || ''))); return; }
    let body = '';
    req.on('data', (d) => { body += d; if (body.length > 500) req.destroy(); });
    req.on('end', () => { let b = {}; try { b = JSON.parse(body) || {}; } catch (e) { /* فاضي */ } const ok = voice.linked(rooms.get(String(b.c || '')), String(b.k || ''), !!b.muted); done(ok ? 200 : 404, { ok }); });
    return;
  }
  if (url === '/config/theme.config.js') return sendFile(req, res, path.join(ROOT, 'config', 'theme.config.js'));

  // سكربتات واجهة الألعاب فقط (*.client.js) — ملفات المعايير والأجوبة لا تقدم أبدا
  if (url.startsWith('/games/')) {
    const f = path.join(ROOT, url);
    if (inside(path.join(ROOT, 'games'), f) && f.endsWith('.client.js')) return sendFile(req, res, f);
    res.writeHead(403); res.end(); return;
  }
  if (PAGES[url]) return sendFile(req, res, path.join(PUBLIC, PAGES[url]));
  const f = path.join(PUBLIC, url);
  if (inside(PUBLIC, f)) return sendFile(req, res, f);
  res.writeHead(404); res.end();
});

/* ───────── رموز الغرف ───────── */
function newCode() {
  const n = platform.server.roomCodeLength;
  for (let i = 0; i < 200; i++) {
    let c = '';
    for (let k = 0; k < n; k++) c += Math.floor(Math.random() * 10);
    if (!rooms.has(c)) return c;
  }
  throw new Error('ما قدرنا نسوي رمز غرفة');
}

function publicCfg() {
  const titles = {};
  for (const [id, t] of Object.entries(platform.titles.dictionary)) titles[id] = { label: t.label, icon: t.icon, color: t.color, desc: t.desc };
  return {
    brand: theme.brand, titles, achievements: { ...registry.achievements(), ...tour.publicTitles() }, career: career.publicDefs(), careerMin: career.minPlayers(), tourSecs: estimate.tour(), boast: !!(platform.discord && platform.discord.announceUrl), display: platform.display,
    games: registry.list().map((g) => ({ ...g, secs: estimate.table(g.id), talk: estimate.talky(g.id), client: versioned(g.client, path.join(ROOT, g.client)) })),
    limits: { name: [platform.players.minNameLength, platform.players.maxNameLength], teams: [platform.teams.min, platform.teams.max], teamName: platform.teams.maxNameLength },
  };
}
const out = (conn, o) => conn.send(JSON.stringify(o));
const fail = (conn, msg) => out(conn, { t: 'error', msg });
const welcomePlayer = (conn, room, p) => out(conn, { t: 'welcome', role: 'player', code: room.code, playerId: p.id, token: p.token, cfg: publicCfg() });
function askHost(conn, room, msg) {
  try { room.requestJoin(conn, msg.name, msg.teamId, msg.career); } catch (e) { return fail(conn, e.message); }
  out(conn, { t: 'join:pending', code: room.code, playing: !!room.session });
}

/* ───────── توجيه الرسائل ───────── */
function route(conn, msg) {
  const meta = conn.meta;
  if (meta && meta.room) {
    const room = rooms.get(meta.room);
    if (!room) { fail(conn, 'الجلسة خلصت'); conn.close(1000); return; }
    room.lastActive = Date.now();
    if (meta.role === 'host' && msg.t === 'h:end') { rooms.delete(room.code); room.end(); return; }
    if (meta.role === 'host' && msg.t.startsWith('h:')) {
      try { room.handleHost(msg); } catch (e) { fail(conn, e.message); }
    } else if (meta.role === 'player' && msg.t.startsWith('p:')) {
      const p = room.players.get(meta.pid);
      if (p) room.handlePlayer(p, msg);
    }
    return;
  }

  switch (msg.t) {
    case 'host:create': {
      const room = new Room(newCode(), platform);
      rooms.set(room.code, room);
      room.onAccept = (c, p) => { room.attachPlayer(p, c); welcomePlayer(c, room, p); };
      room.attachHost(conn);
      out(conn, { t: 'welcome', role: 'host', code: room.code, hostToken: room.hostToken, cfg: publicCfg() });
      room.broadcast();
      break;
    }
    case 'host:resume': {
      const room = rooms.get(String(msg.code));
      if (!room || room.hostToken !== msg.hostToken) return fail(conn, 'الجلسة السابقة ما عادت موجودة');
      room.attachHost(conn);
      out(conn, { t: 'welcome', role: 'host', code: room.code, hostToken: room.hostToken, cfg: publicCfg() });
      room.broadcast();
      break;
    }
    case 'tv:join': {
      const room = rooms.get(String(msg.code));
      if (!room) return fail(conn, 'رمز الغرفة غلط، تأكد منه');
      room.attachTv(conn);
      out(conn, { t: 'welcome', role: 'tv', code: room.code, cfg: publicCfg() });
      room.broadcast();
      break;
    }
    case 'player:cancel': {                                                // اللاعب تراجع عن طلبه
      for (const room of rooms.values()) if (conn.joinReq && room.requests.has(conn.joinReq)) room.dropRequest(conn);
      break;
    }
    case 'player:request':                                                 // من باركود الشاشة: دايم ينتظر قبول الهوست
    case 'player:join': {
      const room = rooms.get(String(msg.code));
      if (!room) return fail(conn, 'رمز الغرفة غلط، تأكد منه');
      let p = msg.token ? [...room.players.values()].find((x) => x.token === msg.token) : null;
      if (!p) {
        if (msg.t === 'player:request' || room.phase === 'game') return askHost(conn, room, msg);   // واللعبة شغالة: أي لاعب جديد يحتاج قبول
        try { p = room.addPlayer(msg.name, msg.teamId); } catch (e) { return fail(conn, e.message); }
      }
      room.mergeCareer(p, msg.career);
      room.attachPlayer(p, conn);
      welcomePlayer(conn, room, p);
      room.broadcast();
      break;
    }
    default: break;
  }
}

attach(server, (conn) => {
  let count = 0, windowStart = Date.now();
  conn.on('message', (raw) => {
    const now = Date.now();
    if (now - windowStart > 1000) { windowStart = now; count = 0; }
    if (++count > 60 || raw.length > 4096) return;
    let msg;
    try { msg = JSON.parse(raw); } catch (e) { return; }
    if (!msg || typeof msg.t !== 'string') return;
    if (msg.t === 'ping') { conn.send('{"t":"pong"}'); return; }
    try { route(conn, msg); } catch (e) { console.error('[route]', e); fail(conn, 'صار خطأ، جرب مرة ثانية'); }
  });
});

/* تنظيف الغرف الخاملة */
let minute = 0;
setInterval(() => {
  minute += 1;
  if (minute % 5 === 0 && [...rooms.values()].some((r) => r.voice && r.voice.id)) voice.tell();      // غرف قديمة باقية، أو كتم ما انفك عن أحد
  if (minute % 10 === 0 || !calls.on()) calls.probe();
  const limit = platform.server.roomIdleMinutes * 60000;
  for (const [code, room] of rooms) {
    voice.idle(room); voice.check(room); calls.check(room);
    if (!room.hasConnections() && Date.now() - room.lastActive > limit) {
      if (room.session) room.session.dispose();
      rooms.delete(code); if (room.voice && room.voice.id) voice.tell(code);
    }
  }
}, 60000).unref();

/* خلف موازن Google (Cloud Run): مهلات keep-alive أطول من مهلة الموازن حتى لا تقطع الاتصالات بلا سبب */
server.keepAliveTimeout = 620000;
server.headersTimeout = 625000;

if (require.main === module) {
  const HOST = process.env.HOST || '0.0.0.0';                          // Cloud Run يتطلب الاستماع على كل الواجهات
  server.listen(platform.server.port, HOST, () => {
    console.log(`\n  جلسة تعمل على  http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${platform.server.port}\n`);
    console.log('   الهوست:  /host      الشاشة الكبيرة:  /tv      اللاعبون:  /play\n');
  });

  setTimeout(() => { voice.tell(); calls.probe(); }, 30000).unref();                        // بعد إعادة التشغيل: امسح غرف الجلسات اللي راحت

  /* إيقاف لطيف عند SIGTERM (Cloud Run يمنح ~10 ثوان): ينهي المؤقتات ويغلق الاتصالات ثم يخرج.
     العملاء يعيدون الاتصال تلقائيا بالرمز، لكن الغرف في الذاكرة فقط (انظر README: نسخة واحدة max-instances=1). */
  const shutdown = (sig) => {
    console.log(`[${sig}] إيقاف…`);
    for (const room of rooms.values()) { try { if (room.session) room.session.dispose(); } catch (e) { /* تجاهل */ } }
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 8000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}
module.exports = { server, rooms };
