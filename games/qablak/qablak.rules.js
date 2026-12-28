/**
 * qablak.rules.js — معايير لعبة «قبلك» (للمطور فقط)
 * تطلع 5 أجوبة قبل السؤال، والكل يقدر يحجز دور. بعدها يطلع السؤال، وكل واحد بدوره عنده 3 ثواني يجاوب.
 */
const BANK = require('./qablak.bank.json');

module.exports = {
  gameName: 'قبلك',
  rounds: 8,
  minPlayers: 2,
  gameWeight: 1,

  /* الأوقات بالثواني */
  lookSeconds: 3,                  // الأجوبة لحالها قبل ما يطلع السؤال
  readSeconds: 0,                  // وقت زيادة لقراءة السؤال قبل ما يبدا عد أول واحد. 0 = على طول
  answerSeconds: 3,                // وقت الجواب لكل واحد بدوره
  gapSeconds: 1.2,                 // لحظة بين واحد والثاني عشان يبان الغلط
  bookSeconds: 12,                 // لو ما فيه أحد حاجز، ننتظر كذا وبعدها يطلع الجواب
  graceMs: 400,                    // سماحية بطء النت

  /* اللي يجاوب من أول محاولة ياخذ الكاملة، وكل غلطة قبله تنقصها لأن الخيارات صارت أقل */
  pointsByTry: [100, 80, 60, 40],

  items: BANK.items,

  /* إحصائيات اللعبة: booked، firstBook، blind (حجز قبل السؤال)، blindOk، correct، wrong، timeout، stolen، time (ثواني للجواب الصح)، answers */
  /* الألقاب العامة والخاصة لهذي اللعبة في config/titles.config.js */
};
