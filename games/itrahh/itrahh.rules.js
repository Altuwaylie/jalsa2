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

  /* الأسئلة في ملف بيانات مستقل: itrahh.pairs.json */
  pairs: BANK.items,

  /* الألقاب العامة والخاصة لهذي اللعبة في config/titles.config.js */
};
