/**
 * asbiqhum.rules.js — معايير لعبة «اسبقهم» (للمطور فقط)
 * جملة وحدة تطلع للكل بلون باهت، وأسرع واحد يكتبها صح ياخذ أكثر. الحرف الغلط ما ينكتب.
 */
const BANK = require('./asbiqhum.bank.json');

module.exports = {
  gameName: 'اسبقهم',
  rounds: 5,
  minPlayers: 2,
  gameWeight: 1,

  /* صعوبة الجملة في كل جولة (level في البنك) */
  levels: [1, 1, 2, 2, 3],

  /* الأوقات بالثواني */
  readySeconds: 5,                 // تجهيز الكيبورد قبل ما تطلع الجملة
  timeLimitSeconds: 90,            // أقصى وقت للجملة
  afterFirstSeconds: 30,           // بعد ما يخلص أول واحد، هذا الباقي للبقية

  maxCharsPerSecond: 20,           // أسرع من كذا يعني نسخ ولصق، فينعاد من البداية

  /* الأول 100، الثاني 80 ... واللي ما كمل ما ياخذ شي */
  pointsByRank: [100, 80, 65, 50, 40, 30, 20, 10],
  pointsAfterList: 5,

  items: BANK.items,

  /* إحصائيات اللعبة: place، time (ثواني)، answers (كمل)، wrong (حروف غلط)، first، cps (حرف بالثانية)، photo، unfinished، almost */

  /* الألقاب العامة والخاصة لهذي اللعبة في config/titles.config.js */
};
