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

  /* ─── بنك الأسئلة (صعبة الإجابة): عواصم، مخترعون وعلماء، تواريخ وأعوام، معلومات دقيقة ───
   * البيانات في kammilha.bank.json (قابل للتوسيع بإضافة عناصر {text, answer, acceptedAnswers, category}).
   * الفراغ ____ مكان الإجابة. المطابقة بعد التطبيع العربي والأرقام الهندية، وacceptedAnswers ترفض كتضليل. */
  items: BANK.items,

  /* الألقاب العامة والخاصة لهذي اللعبة في config/titles.config.js */
};
