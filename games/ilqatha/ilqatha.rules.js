/**
 * ilqatha.rules.js — معايير لعبة «إلقطها» (للمطور فقط)
 * الآلية: التلميح التراكمي بكلمة واحدة. كل فريق بدوره يلمح بكلمة واحدة (يعتمدها الهوست)،
 * ثم يخمن زملاؤه. الفشل ينقل الدور للفريق التالي مع بقاء كل التلميحات السابقة ظاهرة للجميع.
 *
 * هذا الملف هو ترجمة حرفية للمواصفة المطلوبة (gameName/mechanic/teams/turnRules).
 */
const BANK = require('./questions_elqotha.json');

module.exports = {
  gameName: 'إلقطها',
  mechanic: 'التلميح التراكمي بكلمة واحدة',

  rounds: 5,
  minPlayers: 4,                 // فريقان × لاعبان
  gameWeight: 1,

  teams: { min: 2, max: 4, minPlayersPerTeam: 2 },   // الفريق يضم لاعبين أو أكثر ولا يقل عن ذلك؛ قائد الفريق (الملمح) ثابت طوال الجولة الواحدة ثم يدور تلقائيا في الجولة التالية

  turnRules: {
    starterSelection: 'rotate',                // أول جولة عشوائي، وبعدها كل جولة يبدا فريق غير بالدور
    cluePhase: {
      input: 'oneWord',
      timeLimit: 30,                           // ثوان؛ يتوقف العداد أثناء مراجعة الهوست ويستكمل عند الرفض
      validation: 'host',                    // قبول/رفض من الهوست
    },
    guessingPhase: {
      input: 'oneWord',
      timeLimit: 45,
      teamGuessLock: true,                     // قفل التخمين الجماعي: أول تخمين من أي عضو يقفل التخمين على باقي الفريق، وخطؤه = فشل الدور فورا
    },
    timeoutPenalty: { points: 1 },             // ifTimeOutBeforeClue: خصم من الملمح + خسارة الدور
    maxCyclesPerRound: 2,                      // أقصى دورات لكل الفرق في الجولة الواحدة قبل إغلاقها بلا فائز
  },

  maxWordLength: 18,

  points: {
    successByClue: [3, 2, 1],                  // نقاط النجاح بحسب عدد التلميحات المعتمدة (الأول/الثاني/ما بعده) — لكل من الملمح والمخمن الصائب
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

  /* بنك الأسئلة في ملف بيانات مستقل قابل للتوسيع (word / numeric_estimate / convergent) */
  bank: BANK,
  words: BANK.items,

  /* ─── الإنجازات ─── */
  achievements: [
    { id: 'snap', label: 'لقطها على الطاير', desc: 'خمن صح في 5 ثواني أو أقل', icon: 'bolt', tone: 'pro', when: 'round', need: [{ stat: 'guessOk', gte: 1 }, { stat: 'time', agg: 'min', lte: 5 }] },
    { id: 'gold', label: 'كلمة بألف كلمة', desc: 'تلميحه الأول جاب الجواب مرتين', icon: 'crown', tone: 'pro', need: [{ stat: 'oneClue', gte: 2 }] },
    { id: 'steal', label: 'خطاف الجولات', desc: 'لقط الجواب مرتين بعد ما غلط فريق ثاني', icon: 'magnet', tone: 'pro', need: [{ stat: 'steal', gte: 2 }] },
    { id: 'brain', label: 'مخ الفريق', desc: 'خمن صح 3 مرات في لعبة وحدة', icon: 'bulb', tone: 'pro', need: [{ stat: 'guessOk', gte: 3 }] },
    { id: 'mute', label: 'لسانه انربط', desc: 'خلص وقته مرتين بدون ما يلمح', icon: 'volume-off', tone: 'oops', need: [{ stat: 'clueTimeout', gte: 2 }] },
    { id: 'refused', label: 'مرفوض رسمي', desc: 'الهوست رفض له 3 تلميحات', icon: 'x-circle', tone: 'oops', need: [{ stat: 'clueRejected', gte: 3 }] },
    { id: 'luck', label: 'يخمن بالبركة', desc: 'ضيع على فريقه 3 تخمينات', icon: 'dice', tone: 'oops', need: [{ stat: 'guessWrong', gte: 3 }] },
  ],
};
