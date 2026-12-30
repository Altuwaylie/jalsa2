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
async function call(code) {
  const r = await fetch(url(), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(code ? { code } : {}), signal: AbortSignal.timeout(25000) });
  const o = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(o.error || 'ديسكورد ما رد');
  return o;
}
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
  if (had) tell(room.code);
}
const status = (rooms, codes) => Object.fromEntries(codes.slice(0, 60).map((c) => { const r = rooms.get(c); return [c, (r && r.voice && r.voice.id) || null]; }));
const view = (room) => (room.voice ? { state: room.voice.state, link: room.voice.link, help: room.voice.help } : null);
/** محد متصل من 10 دقايق: نحذف الغرفة قبل ما ينام الخادم */
const idle = (room) => { if (room.voice && room.voice.id && !room.hasConnections() && Date.now() - room.lastActive > 600000) close(room); };
module.exports = { first, open, close, status, view, idle, tell };
