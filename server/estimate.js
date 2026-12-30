/**
 * الوقت التقديري لكل لعبة حسب عدد اللاعبين. يطلع للهوست وهو يختار ألعاب الجولة.
 * PLAY: كم ثانية لعب فعلي في اللعبة كاملة (n = عدد اللاعبين)، بدون شاشات الشرح والنتيجة، هذي تنضاف لحالها.
 * ألعاب النقاش (TALKY) ما ينحسب لها وقت، لأنه على كيف اللاعبين. لعبة جديدة فيها نقاش: حط talk: true في ملفها.
 * لعبة جديدة: حط estimate(n, rules) داخل ملف اللعبة نفسها، وما تحتاج تعدل هنا. لو ما فيها، نحسب دقيقة لكل جولة.
 */
const platform = require('../config/platform.config');
const registry = require('./registry');

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const PLAY = {
  ratibha: (n, R) => R.rounds * clamp(35 + 3 * n, 35, 90),                       // ننتظر الكل يحل أو يخلص الوقت
  kammilha: (n, R) => R.rounds * (50 + 4 * n),                                   // كتابة ثم اختيار، والكل ينتظر الأبطأ
  ilqatha: (n, R) => R.rounds * 150,                                             // 4 محاولات تقريبا لكل كلمة
  asbiqhum: (n, R) => R.rounds * (R.readySeconds + 38),
  qablak: (n, R) => R.rounds * (R.lookSeconds + 9),
  ihbidha: (n, R) => R.rounds * ((11 * R.wordMs + R.holdMs) / 1000 + R.answerSeconds),
  ajla: (n, R) => R.rounds * (R.readySeconds + Math.min(26, 3 * n) * 7 + (n - 1) * 5),
};
const TALKY = ['mafia', 'jurhum', 'itrahh'];
const talky = (id) => TALKY.includes(id) || !!registry.get(id).talk;

function seconds(id, n) {
  const mod = registry.get(id), F = platform.flow, R = mod.rules;
  const own = PLAY[id] || mod.estimate;
  let play = 0;
  try { play = own ? Number(own(n, R)) : 0; } catch (e) { /* نستخدم التقدير العام */ }
  if (!(play > 0)) play = R.rounds * 60;
  const reveal = (F.autoAdvanceByGame || {})[id] || F.autoAdvanceSeconds;
  return Math.round(F.roundIntroSeconds * F.guideFactor * 0.6 + play + R.rounds * (F.roundIntroSeconds + reveal) + 20);      // الشرح + اللعب + النتائج + النتيجة النهائية
}
/** مصفوفة: الثواني لكل عدد لاعبين من 0 لين أقصى عدد */
const table = (id) => Array.from({ length: platform.server.maxPlayersPerRoom + 1 }, (_, n) => (talky(id) || n < registry.get(id).rules.minPlayers ? 0 : seconds(id, n)));
/** اللي تزيده جولة الألعاب: مرة وحدة، ومع كل لعبة، ومع كل لعبة فرق */
const tour = () => { const t = platform.tour; return { once: t.openerSeconds + t.podiumSeconds + 20, each: t.spinSeconds + 12, teams: 25 }; };

module.exports = { seconds, table, tour, talky };
