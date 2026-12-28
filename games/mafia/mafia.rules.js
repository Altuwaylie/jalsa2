/**
 * mafia.rules.js — معايير لعبة «مافيا» (للمطور فقط)
 * الشخصيات وأوصافها في أول mafia.client.js (نفس القائمة يستخدمها الخادم والواجهة).
 */
const { ROLES } = require('./mafia.client');

module.exports = {
  gameName: 'مافيا',
  rounds: 12,                      // سقف الأيام. اللعبة تنتهي قبلها أول ما يفوز طرف
  minPlayers: 5,
  gameWeight: 1,

  roles: ROLES,
  /* العدد المقترح للمافيا حسب عدد اللاعبين (الهوست يغيره قبل البداية) */
  mafiaCount: (n) => (n <= 6 ? 1 : n <= 10 ? 2 : n <= 14 ? 3 : 4),

  /* الأوقات بالثواني (الهوست يقدر يتخطى أي مرحلة) */
  dealSeconds: 40,                 // كل واحد يشوف بطاقته، وتنتهي بدري لو الكل شافها
  nightSeconds: 45,
  nightMinSeconds: 10,             // أقل مدة لليل حتى لو الكل خلص، عشان ما ينعرف مين له قدرة
  dawnSeconds: 9,
  daySeconds: 120,
  moreSeconds: 30,                 // زر «زيد وقت» عند الهوست
  voteSeconds: 35,
  revengeSeconds: 20,

  chatMax: 120,                    // أقصى طول للرسالة
  chatKeep: 40,

  points: { win: 5, survive: 1, save: 2, find: 1, shot: 2, fool: 5 },

  /* إحصائيات اللعبة: wonTown، wonMafia، wonSolo، fool، saved، found، shot، regret، sniffed، goodVote، badVote، votesAgainst، firstOut، caughtEarly، survived */
  /* الألقاب العامة والخاصة لهذي اللعبة في config/titles.config.js */
};
