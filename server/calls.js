/**
 * «ناقصكم لاعبين؟»: الهوست يأكد، وجلسته تنعلن في روم «مين يلعب» بديسكورد مع رمزها ورابط الدخول.
 * نفس طريقة الألقاب والغرفة الصوتية: نحط الطلب في قائمة (/api/calls) وننبه صفحة جلسة، وهي تقراها من هنا والبوت ينشر.
 * الإعلان ما فيه أسماء. ويتقفل لحاله إذا امتلت الجلسة، أو خلصت، أو مرت ساعة.
 * الزر ما يظهر إلا إذا صفحة جلسة تدعمه (نسألها أول)، فما يطلع لأحد زر ما يشتغل.
 */
const platform = require('../config/platform.config');
const registry = require('./registry');
const { uid } = require('./util');

const LIFE = 3600000, WAIT = 180000, HOUR = 20;
const url = () => (platform.discord && platform.discord.callsUrl) || '';
const live = () => !!url() && process.env.NODE_ENV === 'production';
let ok = false, sent = [];

async function ping() {
  const r = await fetch(url(), { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(25000) });
  const o = await r.json().catch(() => ({}));
  if (!r.ok || !Array.isArray(o.on)) { const e = new Error(o.error || 'ديسكورد ما رد'); e.status = r.status; throw e; }
  return o.on;
}
/** هل صفحة جلسة فيها الميزة؟ */
let probing = null;
function probe() {
  if (!live()) return Promise.resolve(ok);
  // 404 = صفحة جلسة قديمة بدون الميزة. أي رد غيره يعني الميزة موجودة (ممكن موقع اللعب توه يشتغل، أو ديسكورد مشغول)
  probing = probing || ping().then(() => { ok = true; }, (e) => { if (e.status) ok = e.status !== 404; if (!ok) console.warn('[ديسكورد]', 'ناقصكم لاعبين:', e.message); }).then(() => { probing = null; return ok; });
  return probing;
}
/** هوست فتح جلسة والزر مو جاهز: نسأل الحين بدل ما ينتظر */
const ready = (room) => { if (!ok && live()) probe().then((yes) => { if (yes) room.broadcast(); }); };
const nudge = () => { if (live()) ping().catch((e) => console.warn('[ديسكورد]', e.message)); };

const count = (room) => [...room.players.values()].filter((p) => p.online).length;
const full = (room) => room.isFull();
/** اللي يشوفه الهوست: null = الميزة مو متوفرة */
const view = (room) => (ok && live() ? { on: !!room.call && room.call.state === 'on', busy: !!room.call && room.call.state === 'wait', full: full(room) } : null);

async function open(room) {
  if (!ok || !live() || room.call) return;
  const now = Date.now(); sent = sent.filter((t) => now - t < LIFE);
  if (full(room)) return say(room, 'الجلسة ممتلئة، ما شاء الله', 'warn');
  if (room.callAt && now - room.callAt < WAIT) return say(room, 'توك معلن، جرب بعد شوي', 'warn');
  if (sent.length >= HOUR) return say(room, 'الإعلانات كثيرة الحين، جرب بعد شوي', 'warn');
  const c = room.call = { id: uid(12), at: now, state: 'wait' }; sent.push(now); room.broadcast();
  try {
    if (!(await ping()).includes(c.id)) throw new Error('ما انتشر');
    if (room.call !== c) return;
    c.state = 'on'; room.callAt = now; say(room, 'تم! جلستكم الحين في «مين يلعب»', 'ok');
  } catch (e) {
    console.warn('[ديسكورد]', e.message); if (room.call !== c) return;
    room.call = null; nudge(); say(room, 'ما ضبطت، جرب مرة ثانية', 'warn');
  }
  room.broadcast();
}
function close(room, quiet) { if (!room.call) return; room.call = null; nudge(); if (!quiet) room.broadcast(); }
/** كل دقيقة: امتلت، أو محد فيها، أو مرت ساعة */
function check(room) { if (room.call && (full(room) || !room.hasConnections() || Date.now() - room.call.at > LIFE)) close(room); }
/** القائمة اللي تقراها صفحة جلسة. بدون أي اسم */
const list = (rooms) => [...rooms.values()].filter((r) => r.call).map((r) => {
  const s = r.session && r.session.stage !== 'final' ? registry.get(r.session.mod.id) : null;
  return { id: r.call.id, code: r.code, n: count(r), game: s ? s.name : '', voice: !!(r.voice && r.voice.state === 'ready') };
});
function say(room, msg, kind) { for (const c of room.hosts) c.send(JSON.stringify({ t: 'toast', msg, kind })); }

const on = () => ok;

module.exports = { on, ready, open, close, check, list, view, probe };
