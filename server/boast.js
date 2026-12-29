/**
 * إعلان اللقب المميز أو الثابت في ديسكورد: ما ينرسل شي إلا إذا صاحب اللقب نفسه وافق في جهازه.
 * الخادم يحط الاسم واللقب في قائمة قصيرة (/api/titles) وينبه صفحة جلسة، وهي تقراها والبوت ينشر.
 * كذا ما نحتاج كلمة سر بين الموقعين: صفحة جلسة ما تصدق إلا اللي تقراه من هنا.
 */
const platform = require('../config/platform.config');
const career = require('./career');
const registry = require('./registry');
const { uid } = require('./util');

const KEEP = 2 * 3600000, MAX = 30;
let list = [];
const recent = () => (list = list.filter((x) => Date.now() - x.at < KEEP));

/** ألقاب أخذها اللاعب الحين في هذي الجلسة (مو اللي جاية من جهازه) */
function earn(p, ids) { for (const id of ids) (p.fresh = p.fresh || new Map()).set(id, false); }
function boast(p, id) {
  const d = career.defs().find((x) => x.id === id) || registry.achievements()[id] || require('./tour').publicTitles()[id];     // ثابت، أو مميز من لعبة، أو من الجولة
  if (!d || !p.fresh || !p.fresh.has(id)) throw new Error('هذا اللقب ما جبته في هذي الجلسة');
  if (p.fresh.get(id)) throw new Error('لقبك انرسل من قبل');
  if (recent().length >= MAX) throw new Error('الإعلانات كثيرة الحين، جرب بعد شوي');
  p.fresh.set(id, true);
  list.push({ id: uid(12), at: Date.now(), name: p.name, title: d.label });
  const url = platform.discord && platform.discord.announceUrl;
  if (url && process.env.NODE_ENV === 'production') fetch(url, { method: 'POST', signal: AbortSignal.timeout(15000) }).catch((e) => console.warn('[ديسكورد]', e.message));
}
module.exports = { earn, boast, recent };
