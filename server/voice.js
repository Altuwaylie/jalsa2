/**
 * غرفة صوتية خاصة في ديسكورد لكل جلسة: ما تنفتح إلا إذا وافق الهوست.
 * الخادم ينبه صفحة جلسة برقم الجلسة، وهي تسأل /api/voice بنفسها وتتأكد إن الهوست وافق، والبوت يفتح الغرفة.
 * كذا ما نحتاج كلمة سر بين الموقعين. وإذا خلصت الجلسة يصير الرد null فتنحذف الغرفة.
 */
const platform = require('../config/platform.config');
const registry = require('./registry');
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
/** قفل الغرفة لازم يوصل: لو ما رد نعيد لين يوصل */
const tell = (code, waits = [5, 30, 120]) => { if (live()) call(code).catch((e) => { console.warn('[ديسكورد]', e.message); if (code && waits.length) setTimeout(() => tell(code, waits.slice(1)), waits[0] * 1000).unref(); }); };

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
  room.seats.clear(); if (room.ask) cancel(room, true);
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
  if (!room.seats.has(owner)) room.seats.set(owner, { k: uid(24), linked: false, mic: 'open', out: false, self: false, hush: false, retry: 0 });
  const s = room.seats.get(owner);
  return { url: new URL(`/voice?c=${room.code}&k=${s.k}`, url()).href, linked: s.linked, mic: s.mic, out: s.out, hush: s.hush };
}
const byKey = (room, k) => [...room.seats].find(([, s]) => s.k === k) || [];
function info(room, k) {
  const [owner, s] = (room && byKey(room, k)) || []; if (!s) return {};
  const p = room.players.get(owner === 'host' ? room.hostPid : owner);
  return { id: room.voice && room.voice.id, name: p ? p.name : 'هوست' };
}
function linked(room, k, muted) {
  const [who, s] = (room && byKey(room, k)) || []; if (!s) return false;
  if (who === 'host') cancel(room);
  if (!s.linked) s.self = false;                                                       // كتم قديم من جلسة راحت: ينفتح لحاله أول ما يدخل الصوت
  Object.assign(s, { linked: true, out: false, mic: muted ? 'muted' : 'open', retry: 0 }); room.broadcast(); return true;
}
/** اللاعبين اللي ما ربطوا صوتهم: قائمة «مين أنت؟» في ديسكورد */
function unlinked(room) {
  const l = [...room.players.values()].filter((p) => p.online).map((p) => ({ o: ownerOf(room, p), n: p.name }));
  if (!room.hostPid && room.hosts.size) l.push({ o: 'host', n: 'الهوست' });
  return l.filter((x) => !(seat(room, x.o) || { linked: true }).linked);
}
const people = (room, id) => (room && room.voice && room.voice.id === id ? unlinked(room) : null);
/* طلب دخول من ديسكورد. اللاعب والمتفرج يدخلون على طول، واللي اختار «الهوست» ينتظر موافقة الهوست في صفحته.
   ما نصدق الطلب نفسه: نسأل صفحة جلسة عنه أول */
const ASK = 300000;
const reply = (claim, yes, more) => post('/api/claim', { claim, yes, ...more });
const nameOf = (room, owner) => { const p = room.players.get(owner === 'host' ? room.hostPid : owner); return p ? p.name : 'هوست'; };
async function claim(room, owner, id) {
  if (!room || !room.voice || room.voice.state !== 'ready') return 404;
  const watch = owner === 'watch', ok = () => watch || (unlinked(room).some((y) => y.o === owner) && !room.seats.get(owner).claiming && !(owner === 'host' && room.ask));
  if (!ok()) return 409;
  const s = watch ? {} : room.seats.get(owner); s.claiming = true;
  try {
    const o = await post('/api/claim', { claim: id });
    if (o.o !== owner || !room.voice || o.id !== room.voice.id) return 404;
    if (watch) { await reply(id, true); return 200; }
    if (owner === 'host') {
      if (room.refused.has(o.u)) return 403;
      if (s.linked) return 409;
      const x = room.ask = { id: uid(10), claim: id, u: o.u, who: String(o.who || '').slice(0, 32) };
      x.t = setTimeout(() => cancel(room, true), ASK); x.t.unref(); room.broadcast();
      return 200;
    }
    const r = await reply(id, true, { k: s.k, name: nameOf(room, owner) });
    if (!linked(room, s.k, r.muted)) return 409;
    s.by = String(o.who || '').slice(0, 32); room.broadcast();                        // نسأله في صفحة اللعب: هذا أنت؟
    return 200;
  } catch (e) { return 404; } finally { s.claiming = false; }
}
/** طلب «الهوست» ينلغي: ربط صوته من صفحته، أو محد رد، أو انقفلت الغرفة */
function cancel(room, late) { const x = room.ask; if (!x) return; room.ask = null; clearTimeout(x.t); reply(x.claim, false, { late }).catch(() => {}); room.broadcast(); }
/** السؤال اللي يطلع في الصفحة: طلب ينتظر الهوست (ask)، أو تأكيد بعد الربط (by) */
function asks(room, owner) {
  if (owner === 'host' && room.ask) return [{ id: room.ask.id, who: room.ask.who, wait: true }];
  const s = room.seats.get(owner); return s && s.by ? [{ id: 'by', who: s.by }] : [];
}
async function answer(room, owner, id, yes) {
  const s = room.seats.get(owner); if (!s) return;
  if (id === 'by') { if (!s.by) return; s.by = ''; if (!yes) leave(room, owner, true); room.broadcast(); return; }
  const x = room.ask; if (owner !== 'host' || !x || x.id !== id) return;
  room.ask = null; clearTimeout(x.t); if (!yes) room.refused.add(x.u); room.broadcast();
  try {
    const o = await reply(x.claim, yes, yes ? { k: s.k, name: nameOf(room, owner) } : {});
    if (yes) { linked(room, s.k, o.muted); say(room, owner, 'تم، ادخل الغرفة من ديسكورد', 'ok'); }
  } catch (e) { console.warn('[ديسكورد]', e.message); if (yes) say(room, owner, 'ما ضبطت، جرب مرة ثانية', 'warn'); }
}
function say(room, owner, msg, kind) {
  if (owner === 'host') for (const c of room.hosts) c.send(JSON.stringify({ t: 'toast', msg, kind }));
  else room.toast(owner, msg, kind);
}
/** ضغطة اللاعب نفسه. وقت الكتم التلقائي ما يقدر يفتح */
function mic(room, owner, on) {
  const s = room.seats.get(owner);
  if (!s || !s.linked || !['open', 'muted'].includes(s.mic)) return;
  if (s.hush && on) { say(room, owner, 'المايك مقفول تلقائي الحين، وينفتح لحاله', 'warn'); return; }
  s.self = !on; s.asked = true; s.retry = 0; sync(room);
}
const autoFor = (room) => { const id = room.pick ? room.pick.gameId : room.session && room.session.stage !== 'final' ? room.session.mod.id : null; return id && registry.get(id).autoMic ? id : null; };
/** للهوست: خيار المايك التلقائي للعبة الحالية، ومين ما ربط حسابه (هذول ما يقدر البوت يكتمهم) */
function auto(room) {
  const id = room.voice && room.voice.state === 'ready' && autoFor(room); if (!id) return null;
  return { id, on: room.autoMic[id] !== false, text: registry.get(id).autoMic, missing: [...room.players.values()].filter((p) => p.online && !(room.seats.get(ownerOf(room, p)) || {}).linked).map((p) => p.name) };
}
function hushed(room, owner) {
  const pid = owner === 'host' ? room.hostPid : owner, g = room.session;                 // هوست ما يلعب: ما ينكتم
  if (!pid || !g || g.stage === 'final' || !g.mod.autoMic || room.autoMic[g.mod.id] === false || typeof g.instance.hush !== 'function') return false;
  try { return !!g.instance.hush(pid); } catch (e) { console.error('[hush]', e); return false; }
}
/** يقارن المطلوب بالوضع الحقيقي ويرسل الفرق للبوت. ينادى مع كل تحديث للغرفة */
function sync(room) {
  if (!live() || !room.voice || room.voice.state !== 'ready') return;
  const now = Date.now(), todo = []; let later = 0;
  for (const [owner, s] of room.seats) {
    const h = hushed(room, owner); if (s.hush !== h) { s.hush = h; s.retry = 0; }
    if (!s.linked || !['open', 'muted'].includes(s.mic) || (s.mic === 'muted') === (h || s.self)) continue;
    if (s.retry > now) { later = Math.min(later || Infinity, s.retry - now); continue; }
    todo.push([owner, s]);
  }
  clearTimeout(room._micT); if (later) (room._micT = setTimeout(() => sync(room), later + 20)).unref();
  for (let i = 0; i < todo.length; i += 12) send(room, todo.slice(i, i + 12));
}
async function send(room, list) {
  const was = new Map(list.map(([, s]) => [s, s.mic])), on = new Map(list.map(([, s]) => [s, s.hush || s.self]));
  for (const [, s] of list) s.mic = on.get(s) ? 'muting' : 'opening';
  room.broadcast();
  let o = {};
  try { o = await post('/api/mute', { set: Object.fromEntries(list.map(([, s]) => [s.k, on.get(s)])) }); } catch (e) {
    console.warn('[ديسكورد]', e.message);
    o = await post('/api/mute', { check: list.map(([, s]) => s.k) }).catch(() => ({}));    // ما ندري وش صار؟ نسأل ديسكورد عن الوضع الحقيقي
  }
  for (const [owner, s] of list) {
    if (room.seats.get(owner) !== s) continue;
    const r = o[s.k], shut = on.get(s), ok = r === (shut ? 'muted' : 'open'), asked = s.asked; s.asked = false;
    s.mic = r === 'muted' || r === 'open' ? r : was.get(s); s.out = r === 'out'; s.retry = ok ? 0 : Date.now() + 8000;
    if (r === 'link') { s.linked = false; s.mic = 'open'; }
    if (ok) { if (shut && s.hush) s.wasAuto = true; else if (!shut && s.wasAuto) { s.wasAuto = false; say(room, owner, 'انفتح مايكك، الحين يسمعونك'); } continue; }
    if (!asked) continue;
    s.self = s.mic === 'muted';                                                             // هو طلب وما ضبط: يرجع لوضعه وينقال له
    if (r === 'out') say(room, owner, 'أنت مو في الغرفة الصوتية، ادخلها أول', 'warn');
    else if (r === 'link') say(room, owner, 'ادخل الغرفة من الزر عشان نربط حسابك', 'warn');
    else say(room, owner, shut ? 'ما انكتم! للحين يسمعونك، جرب مرة ثانية' : 'ما انفتح مايكك، جرب مرة ثانية', 'warn');
  }
  room.broadcast();
}
/** كل دقيقة نتأكد إن المكتومين للحين مكتومين فعلا (ممكن مشرف فكهم من ديسكورد) */
async function check(room) {
  const list = [...room.seats].filter(([, s]) => s.mic === 'muted'); if (!list.length || !live()) return;
  const o = await post('/api/mute', { check: list.slice(0, 20).map(([, s]) => s.k) }).catch(() => ({}));
  for (const [owner, s] of list) if (s.mic === 'muted' && ['open', 'link'].includes(o[s.k])) {
    s.mic = 'open'; s.self = false; if (o[s.k] === 'link') s.linked = false;
    if (!s.hush) say(room, owner, 'انتبه، مايكك انفتح من ديسكورد', 'warn');
    room.broadcast();                                                                      // وقت الكتم التلقائي ينكتم من جديد لحاله
  }
}
/** طلع من الجلسة: نفك كتمه وننسى الربط */
function leave(room, owner, out) { const s = room.seats.get(owner); room.seats.delete(owner); if (s && s.linked && live()) post('/api/mute', { k: s.k, bye: true, out: !!out }).catch((e) => console.warn('[ديسكورد]', e.message)); }
module.exports = { first, open, close, status, view, idle, tell, ownerOf, seat, info, linked, mic, check, leave, auto, sync, people, claim, asks, answer };
