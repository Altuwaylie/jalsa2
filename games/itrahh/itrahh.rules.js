/**
 * itrahh.rules.js — معايير لعبة «اطرحه» (للمطور فقط)
 * كل زوج: main = السؤال الذي يصل للأغلبية، odd = السؤال القريب الذي يصل للشخص المختلف.
 * تنبيه تصميمي: السؤالان يجب أن ينتجا إجابات «تبدو» متقاربة لكي لا يكشف المختلف بسهولة.
 */
const BANK = require('./itrahh.pairs.json');

module.exports = {
  rounds: 5,
  minPlayers: 3,                 // لازم 3 على الأقل ليكون للتصويت معنى
  gameWeight: 1,

  maxAnswerLength: 60,
  writeTimeLimitSeconds: null,   // null = بلا حد زمني احتياطي
  voteTimeLimitSeconds: null,

  points: {
    correctVote: 1,              // للاعب العادي: عن تصويت صحيح على الشخص المختلف
    foolPerPlayer: 1,            // للمختلف: عن كل لاعب لم يصوت عليه
  },

  titles: {
    round: [
      { id: 'theeb', criterion: { stat: 'points', mode: 'max', excludeZero: true } },
      { id: 'daya3', criterion: { stat: 'points', mode: 'min' } },
    ],
    game: [
      { id: 'theeb', criterion: { stat: 'points', mode: 'max', excludeZero: true } },
      { id: 'daya3', criterion: { stat: 'points', mode: 'min' } },
    ],
  },

  /* الأسئلة في ملف بيانات مستقل: itrahh.pairs.json */
  pairs: BANK.items,

  /* ─── الإنجازات ─── */
  achievements: [
    { id: 'ghost', label: 'شبح الجلسة', desc: 'كان المختلف ومحد شك فيه', icon: 'ghost', tone: 'pro', when: 'round', minPlayers: 4, need: [{ stat: 'escaped', gte: 1 }] },
    { id: 'detective', label: 'المحقق', desc: 'كشف المختلف 4 مرات أو أكثر', icon: 'search', tone: 'pro', minPlayers: 4, need: [{ stat: 'correct', gte: 4 }] },
    { id: 'snap', label: 'كشفها بنظرة', desc: 'صوت على المختلف صح في 5 ثواني أو أقل', icon: 'bolt', tone: 'pro', when: 'round', minPlayers: 4, need: [{ stat: 'correctTime', agg: 'min', lte: 5 }] },
    { id: 'busted', label: 'مفضوح', desc: 'كان المختلف والكل صوت عليه', icon: 'eye', tone: 'oops', when: 'round', minPlayers: 4, need: [{ stat: 'busted', gte: 1 }] },
    { id: 'accuser', label: 'يتهم الأبرياء', desc: 'صوت غلط 4 مرات أو أكثر', icon: 'megaphone', tone: 'oops', need: [{ stat: 'wrong', gte: 4 }] },
    { id: 'innocent', label: 'متهم بريء', desc: 'ثلاثة صوتوا عليه وهو ما له دخل', icon: 'gasp', tone: 'oops', when: 'round', need: [{ stat: 'accused', gte: 3 }] },
  ],
};
