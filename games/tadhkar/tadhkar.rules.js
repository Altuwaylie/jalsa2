/**
 * tadhkar.rules.js — معايير لعبة «تذكرها» (للمطور فقط)
 * 12 بطاقة تطلع وحدة وحدة، وبعدها كل لاعب يرتبها بنفس الترتيب قبل ما يخلص الوقت. كل بطاقة بمكانها الصح بنقطة.
 * الرسمات في tadhkar.client.js (قائمة ART)، وأسماؤها هنا في tadhkar.bank.json. الرسمة الجديدة لازم تنضاف في الملفين بنفس id.
 */
const BANK = require('./tadhkar.bank.json');

module.exports = {
  gameName: 'تذكرها',
  rounds: 5,
  minPlayers: 2,
  gameWeight: 1,

  cards: 12,                 // عدد البطاقات في الجولة
  readySeconds: 3,           // «ركزوا» قبل أول بطاقة
  cardMs: 1000,              // مدة كل بطاقة بأجزاء الثانية (1000 = ثانية)
  gapMs: 140,                // منها وقت فاضي بين البطاقة والثانية
  orderSeconds: 20,          // وقت الترتيب
  replayMs: 1050,            // بعد الترتيب ترجع البطاقات وحدة وحدة مع صح وغلط: مدة كل بطاقة. 0 = بدون إعادة
  graceMs: 700,              // سماحية بطء النت
  pointPerCard: 1,

  drawings: BANK.drawings,

  /* إحصائيات اللعبة: right، wrong، answers، blank، time، head، tail، near، few، firstMiss */
  /* الألقاب العامة والخاصة لهذي اللعبة في config/titles.config.js */
};
