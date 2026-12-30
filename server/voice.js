/**
 * غرفة صوتية خاصة في ديسكورد لكل جلسة: ما تنفتح إلا إذا وافق الهوست.
 * الخادم ينبه صفحة جلسة برقم الجلسة، وهي تسأل /api/voice بنفسها وتتأكد إن الهوست وافق، والبوت يفتح الغرفة.
 * كذا ما نحتاج كلمة سر بين الموقعين. وإذا خلصت الجلسة يصير الرد null فتنحذف الغرفة.
 */
const platform = require('../config/platform.config');
const { uid } = require('./util');

const url = () => (platform.discord && platform.discord.voiceUrl) || '';
const live = () => !!url() && process.env.NODE_ENV === 'production';
const first = () => (live() ? { state: 'ask' } : null);
async function post(path, body) {
  const r = await fetch(new URL(path, url()), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(25000) });
  const o = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(o.error || 'ديسكورد ما رد');
  return o;
}
const call = (code) => post(url(), code ? { code } : {});
const tell = (code) => { if (live()) call(code).catch((e) => console.warn('[ديسكورد]', e.message)); };

async function open(room) {
  if (!room.voice || ['wait', 'ready'].includes(room.voice.state)) return;
  const v = room.voice = { state: 'wait', id: uid(12) };
  room.broadcast();
  try {
    const o = await call(room.code);
    if (room.voice !== v) return;                                       // الهوست غير رايه وهي تجهز
    const good = (x) => /^https:\/\/discord\.gg\/[\w-]+$/.test(x);
    if (!good(o.link)) throw new Error('ديسكورد ما رد');
    room.voice = { state: 'ready', id: v.id, link: o.link, help: good(o.help) ? o.help : '' };
  } catch (e) {
    console.warn('[ديسكورد]', e.message);
    if (room.voice !== v) return;
    room.voice = { state: 'fail' }; tell(room.code);
  }
  room.broadcast();
}
/** 'no' بعد «لا» أو بعد القفل: يبقى زر صغير لو غير رايه */
function close(room) {
  const had = room.voice && room.voice.id;
  if (room.voice) room.voice = { state: 'no' };
  room.seats.clear();
  if (had) tell(room.code);
}
const status = (rooms, codes) => Object.fromEntries(codes.slice(0, 60).map((c) => { const r = rooms.get(c); return [c, (r && r.voice && r.voice.id) || null]; }));
const view = (room) => (room.voice ? { state: room.voice.state, link: room.voice.link, help: room.voice.help } : null);
/** محد متصل من 10 دقايق: نحذف الغرفة قبل ما ينام الخادم */
const idle = (room) => { if (room.voice && room.voice.id && !room.hasConnections() && Date.now() - room.lastActive > 600000) close(room); };

/* ───────── مايك كل لاعب: البوت يكتم حسابه في ديسكورد من صفحة اللعب ─────────
   كل لاعب له مفتاح سري (k) ينرسل له بس، ويربط فيه حسابه. mic: open | muting | muted | opening
   'muted' ما تظهر إلا بعد ما يأكد ديسكورد، عشان ما يتطمن أحد بالغلط */
const ownerOf = (room, p) => (p.id === room.hostPid ? 'host' : p.id);          // الهوست لو لعب معهم: مايك واحد في الصفحتين
function seat(room, owner) {
  if (!room.voice || room.voice.state !== 'ready') return null;
  if (!room.seats.has(owner)) room.seats.set(owner, { k: uid(24), linked: false, mic: 'open', out: false });
  const s = room.seats.get(owner);
  return { url: new URL(`/voice?c=${room.code}&k=${s.k}`, url()).href, linked: s.linked, mic: s.mic, out: s.out };
}
const byKey = (room, k) => [...room.seats].find(([, s]) => s.k === k) || [];
function info(room, k) {
  const [owner, s] = (room && byKey(room, k)) || []; if (!s) return {};
  const p = room.players.get(owner === 'host' ? room.hostPid : owner);
  return { id: room.voice && room.voice.id, name: p ? p.name : 'هوست' };
}
function linked(room, k, muted) { const [, s] = (room && byKey(room, k)) || []; if (!s) return false; Object.assign(s, { linked: true, out: false, mic: muted ? 'muted' : 'open' }); room.broadcast(); return true; }
function say(room, owner, msg, kind) {
  if (owner === 'host') for (const c of room.hosts) c.send(JSON.stringify({ t: 'toast', msg, kind }));
  else room.toast(owner, msg, kind);
}
async function mic(room, owner, on) {
  const s = room.seats.get(owner), was = s && s.mic;
  if (!s || !s.linked || !['open', 'muted'].includes(was) || was === (on ? 'open' : 'muted')) return;
  s.mic = on ? 'opening' : 'muting'; room.broadcast();
  let state, k = s.k;
  try { state = (await post('/api/mute', { k, on: !on })).state; } catch (e) {
    console.warn('[ديسكورد]', e.message);
    state = await post('/api/mute', { check: [k] }).then((o) => o[k], () => null);           // ما ندري وش صار؟ نسأل ديسكورد عن الوضع الحقيقي
    if (state !== (on ? 'open' : 'muted')) say(room, owner, on ? 'ما انفتح مايكك، جرب مرة ثانية' : 'ما انكتم! للحين يسمعونك، جرب مرة ثانية', 'warn');
  }
  if (room.seats.get(owner) !== s) return;
  s.mic = state === 'muted' || state === 'open' ? state : was;
  s.out = state === 'out';
  if (state === 'link') { s.linked = false; s.mic = 'open'; }
  if (state === 'out') say(room, owner, 'أنت مو في الغرفة الصوتية، ادخلها أول', 'warn');
  if (state === 'link') say(room, owner, 'ادخل الغرفة من الزر عشان نربط حسابك', 'warn');
  room.broadcast();
}
/** كل دقيقة نتأكد إن المكتومين للحين مكتومين فعلا (ممكن مشرف فكهم من ديسكورد) */
async function check(room) {
  const list = [...room.seats].filter(([, s]) => s.mic === 'muted'); if (!list.length || !live()) return;
  const o = await post('/api/mute', { check: list.slice(0, 20).map(([, s]) => s.k) }).catch(() => ({}));
  for (const [owner, s] of list) if (s.mic === 'muted' && ['open', 'link'].includes(o[s.k])) { s.mic = 'open'; if (o[s.k] === 'link') s.linked = false; say(room, owner, 'انتبه، مايكك انفتح من ديسكورد', 'warn'); room.broadcast(); }
}
/** طلع من الجلسة: نفك كتمه وننسى الربط */
function leave(room, owner) { const s = room.seats.get(owner); room.seats.delete(owner); if (s && s.linked && live()) post('/api/mute', { k: s.k, bye: true }).catch((e) => console.warn('[ديسكورد]', e.message)); }
module.exports = { first, open, close, status, view, idle, tell, ownerOf, seat, info, linked, mic, check, leave };
