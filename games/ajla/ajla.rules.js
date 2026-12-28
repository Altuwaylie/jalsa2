/**
 * ajla.rules.js — معايير لعبة «عجلة الحروف» (للمطور فقط)
 * كل جولة فئة. اللاعب بدوره يختار حرف ويكتب كلمة من الفئة قبل ما يخلص وقته، وآخر واحد يبقى يفوز.
 * الفئات والكلمات في ajla.bank.json: زيد كلمة داخل words لأي فئة، أو زيد فئة كاملة بنفس الشكل.
 */
const BANK = require('./ajla.bank.json');

module.exports = {
  gameName: 'عجلة الحروف',
  rounds: 5,                       // كل جولة فئة مختلفة
  minPlayers: 2,
  gameWeight: 1,

  /* الأوقات بالثواني */
  readySeconds: 4,                 // تطلع الفئة قبل أول دور
  turnSeconds: 10,                 // اختيار الحرف وكتابة الكلمة
  gapSeconds: 1.6,                 // بين دور والثاني
  lastGapSeconds: 7,               // بعد آخر حرف، عشان يلحقون يعترضون
  hostSeconds: 60,                 // مهلة قرار الهوست في الاعتراض، وبعدها يتلغى الاعتراض
  voteSeconds: 20,                 // مهلة التصويت لو الهوست يلعب معهم
  verdictSeconds: 3,               // عرض القرار
  resumeSeconds: 4,                // أقل وقت يرجع لصاحب الدور بعد الاعتراض
  graceMs: 700,                    // سماحية بطء النت

  minWords: 2,                     // الحرف اللي كلماته أقل من كذا في الفئة ما يطلع
  hardLetters: 5,                  // أصعب 5 حروف في كل فئة عليها زيادة
  maxLength: 30,

  points: { word: 20, hard: 15, last: 100, survive: 60, catch: 40 },

  categories: BANK.categories,
  general: 'general',              // هذي الفئة تقبل كلمات كل الفئات
  exact: ['boys', 'girls'],        // فئات ما نتسامح فيها بحرف زايد أو ناقص (سمير غير سميرة)
  plurals: ['food', 'veg', 'animals', 'home', 'jobs', 'general'],     // فئات نقبل فيها المفرد والجمع

  /* إحصائيات اللعبة: words، hard، time، wrong، answers، won، survived، timeout، firstOut، objected، objOk، objBad، caught، defOk، defBad */
  /* الألقاب العامة والخاصة لهذي اللعبة في config/titles.config.js */
};
