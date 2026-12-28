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
  titles: {
    round: [
      { id: 'fashqa', criterion: { stat: 'place', mode: 'minAvg' } },
      { id: 'nakba', criterion: { stat: 'points', mode: 'min' } },
    ],
    game: [
      { id: 'fashqa', criterion: { stat: 'place', mode: 'minAvg' } },
      { id: 'nakba', criterion: { stat: 'points', mode: 'min' } },
      { id: 'mhazzim', criterion: { stat: 'wrong', mode: 'zero', requires: { stat: 'answers', minSum: 5 } } },
    ],
  },

  achievements: [
    { id: 'lightning', label: 'أصابع برق', desc: 'كتب 5 حروف أو أكثر في الثانية', icon: 'bolt', tone: 'pro', when: 'round', need: [{ stat: 'cps', agg: 'max', gte: 5 }] },
    { id: 'sweep', label: 'محد يلحقه', desc: 'أول واحد في الخمس جولات كلها', icon: 'crown', tone: 'pro', minPlayers: 3, need: [{ stat: 'first', gte: 5 }] },
    { id: 'clean', label: 'ما يعرف الغلط', desc: 'كمل الخمس جمل بدون ولا حرف غلط', icon: 'target', tone: 'pro', need: [{ stat: 'answers', gte: 5 }, { stat: 'wrong', eq: 0 }] },
    { id: 'photo', label: 'على الشعرة', desc: 'فاز بفرق أقل من نص ثانية', icon: 'medal', tone: 'pro', when: 'round', need: [{ stat: 'photo', gte: 1 }] },
    { id: 'butter', label: 'أصابعه زبدة', desc: 'غلط 15 حرف أو أكثر في جملة وحدة', icon: 'gasp', tone: 'oops', when: 'round', need: [{ stat: 'wrong', gte: 15 }] },
    { id: 'onefinger', label: 'يكتب بأصبع واحد', desc: 'ما كمل 3 جمل أو أكثر', icon: 'hourglass', tone: 'oops', need: [{ stat: 'unfinished', gte: 3 }] },
    { id: 'almost', label: 'وقف عند الباب', desc: 'خلص الوقت وباقي له كم حرف', icon: 'door', tone: 'oops', when: 'round', need: [{ stat: 'almost', gte: 1 }] },
  ],
};
