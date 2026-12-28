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
    idleCycles: 2,                             // الكلمة تستمر لين أحد يلقطها. تتقفل بس لو مر على كل الفرق دورتين كاملة ومحد لمح (يعني محد يلعب)
  },

  maxWordLength: 18,

  points: {
    successByClue: [3, 2, 1],                  // نقاط النجاح بحسب عدد التلميحات المعتمدة (الأول/الثاني/ما بعده) — لكل من الملمح والمخمن الصائب
  },

  /* بنك الأسئلة في ملف بيانات مستقل قابل للتوسيع (word / numeric_estimate / convergent) */
  bank: BANK,
  words: BANK.items,
  playTypes: ['word'],           // كلمات سرية بس. أسئلة الأرقام موقفة لأن سؤالها يطلع للكل

  /* الألقاب العامة والخاصة لهذي اللعبة في config/titles.config.js */
};
