/**
 * ihbidha.rules.js — معايير لعبة «اهبدها» (للمطور فقط)
 * السؤال يطلع كلمة كلمة عشان الكل يقراه، وبعدها 3 خيارات و5 ثواني. اللي يصيب ياخذ، وغيره لا.
 */
const BANK = require('./ihbidha.bank.json');

module.exports = {
  gameName: 'اهبدها',
  rounds: 10,
  minPlayers: 2,
  gameWeight: 1,

  /* الأوقات */
  wordMs: 420,                     // بين كل كلمة والثانية
  holdMs: 1200,                    // بعد آخر كلمة وقبل الخيارات
  answerSeconds: 5,
  graceMs: 400,                    // سماحية بطء النت

  pointsCorrect: 100,

  items: BANK.items,

  /* إحصائيات اللعبة: correct، wrong، miss (ما اختار)، answers، time (ثواني للصح)، streak، badStreak، lone (الوحيد اللي صاب)، onlyWrong (الوحيد اللي غلط) */
  /* الألقاب العامة والخاصة لهذي اللعبة في config/titles.config.js */
};
