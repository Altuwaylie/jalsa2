/**
 * kammilha.rules.js — معايير لعبة «كملها» (للمطور فقط)
 * النص يحتوي ____ مكان الفراغ، و answer هي الكلمة الصحيحة.
 * acceptedAnswers: صيغ أخرى مقبولة كإجابة صحيحة (يرفض أن يكتبها لاعب كتضليل). التطبيع العربي مفعل تلقائيا.
 */
const BANK = require('./kammilha.bank.json');

module.exports = {
  rounds: 5,
  minPlayers: 2,
  gameWeight: 1,

  maxAnswerLength: 24,           // أقصى طول لإجابة التضليل

  /* حدود زمنية احتياطية بالثواني — null = بلا حد (تنتهي المرحلة فقط حين ينتهي الجميع أو بقرار الهوست) */
  writeTimeLimitSeconds: null,
  voteTimeLimitSeconds: null,

  points: {
    correctPick: 1,              // اختيار الإجابة الصحيحة
    foolPerPlayer: 1,            // عن كل لاعب يقع في فخ إجابتك
  },

  titles: {
    round: [
      { id: 'theeb',  criterion: { stat: 'points', mode: 'max', excludeZero: true } },
      { id: 'faghir', criterion: { stat: 'points', mode: 'min' } },
    ],
    game: [
      { id: 'theeb',  criterion: { stat: 'points', mode: 'max', excludeZero: true } },
      { id: 'faghir', criterion: { stat: 'points', mode: 'min' } },
    ],
  },

  /* ─── بنك الأسئلة (صعبة الإجابة): عواصم، مخترعون وعلماء، تواريخ وأعوام، معلومات دقيقة ───
   * البيانات في kammilha.bank.json (قابل للتوسيع بإضافة عناصر {text, answer, acceptedAnswers, category}).
   * الفراغ ____ مكان الإجابة. المطابقة بعد التطبيع العربي والأرقام الهندية، وacceptedAnswers ترفض كتضليل. */
  items: BANK.items,

  /* ─── الإنجازات ─── */
  achievements: [
    { id: 'master', label: 'ملك التضليل', desc: 'خدع 8 مرات أو أكثر في لعبة وحدة', icon: 'crown', tone: 'pro', minPlayers: 3, need: [{ stat: 'fooled', gte: 8 }] },
    { id: 'net', label: 'مصيدة جماعية', desc: 'وقع 3 لاعبين في نفس الكذبة', icon: 'magnet', tone: 'pro', when: 'round', minPlayers: 4, need: [{ stat: 'fooled', gte: 3 }] },
    { id: 'wiki', label: 'موسوعة تمشي', desc: 'اختار الجواب الصح في الخمس جولات كلها', icon: 'book', tone: 'pro', need: [{ stat: 'correct', gte: 5 }] },
    { id: 'knows', label: 'عارفها من راسه', desc: 'كتب الجواب الصح بنفسه في 3 جولات', icon: 'bulb', tone: 'pro', need: [{ stat: 'truthTyped', gte: 3 }] },
    { id: 'customer', label: 'زبون الفخاخ', desc: 'صدق كل كذبة في الخمس جولات', icon: 'gasp', tone: 'oops', need: [{ stat: 'wrong', gte: 5 }] },
    { id: 'naive', label: 'كذبته مكشوفة', desc: 'كتب 5 كذبات وما صدقه أحد', icon: 'eye', tone: 'oops', minPlayers: 3, need: [{ stat: 'wrote', gte: 5 }, { stat: 'fooled', eq: 0 }] },
    { id: 'frozen', label: 'معلق على الزر', desc: 'أخذ دقيقة ونص عشان يختار', icon: 'hourglass', tone: 'oops', when: 'round', need: [{ stat: 'time', agg: 'max', gte: 90 }] },
  ],
};
