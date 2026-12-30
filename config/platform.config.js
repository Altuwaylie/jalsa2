/**
 * ════════════════════════════════════════════════════════════════
 *  platform.config.js — إعدادات المنصة المركزية (للمطور فقط)
 * ════════════════════════════════════════════════════════════════
 *  تنبيه: لا شيء هنا يظهر في واجهة الهوست. التعديل يتم من الكود فقط ثم إعادة تشغيل الخادم.
 *
 *  ما يحتويه الملف:
 *   1) إعدادات الخادم واللاعبين والفرق.
 *   2) قاموس الألقاب (titles.dictionary) وقائمة الألقاب المبدئية داخل كل فريق (titles.teamDefaults).
 *   3) القواعد العامة لحساب النقاط والربط المستمر بين الألعاب (scoring).
 *   4) تدفق الجولات والعرض (flow / display).
 *
 *  ─── كيف يعمل نظام الألقاب؟ ───
 *  كل لقب له «معيار» (criterion) بالشكل:
 *     { stat: 'points' | 'time' | 'wrong' | 'place' | ...,   // الإحصائية المقاسة
 *       mode: 'max' | 'min' | 'maxAvg' | 'minAvg' | 'zero',  // نوع المقارنة
 *       minCount: 0,                                         // أقل عدد عينات ليحق للاعب المنافسة
 *       excludeZero: false,                                  // تجاهل القيمة 0 (مثلا لا «ذيب» بصفر نقاط)
 *       requires: { stat, minSum } }                         // شرط إضافي (مع mode:'zero')
 *  - max/min: أعلى/أقل مجموع.  maxAvg/minAvg: أعلى/أقل متوسط.
 *  - zero: كل لاعب قيمته صفر (مثل «المحزم»: صفر أخطاء بعد عدد محدد من الإجابات).
 *  - تمنح الألقاب داخل كل فريق على حدة، ولا تمنح إذا تساوى كل أعضاء الفريق.
 *  الإحصائيات تسجلها الألعاب عبر ctx.stat(playerId, key, value).
 */
const TITLES = require('./titles.config');

module.exports = {
  /* ───────── الخادم ───────── */
  server: {
    port: Number(process.env.PORT) || 3000,
    roomCodeLength: 4,          // رمز الغرفة أرقام فقط ليسهل إدخاله من الجوال
    roomIdleMinutes: 240,       // حذف الغرفة الخالية من أي اتصال بعد هذه المدة
    maxPlayersPerRoom: 16,
  },

  /* ───────── اللاعبون ───────── */
  players: {
    minNameLength: 2,
    maxNameLength: 14,
    defaultAllowRename: true,   // القيمة الابتدائية لصلاحية تعديل الاسم (الهوست يبدلها)
    // رمز اللاعب يتولد تلقائيا: شكل هندسي + لون (theme.avatarColors) + أول حرف من الاسم. الرسم في public/js/icons.js → Jalsa.avatarArt
    avatarShapes: ['diamond', 'arch', 'triangles', 'rings', 'bars', 'petals', 'corner', 'dots'],
  },

  /* ───────── الفرق ───────── */
  teams: {
    min: 1,                     // 1 = بدون فرق (الكل فريق واحد)
    max: 4,
    list: [
      { id: 't1', name: 'الفريق الأول', icon: 'team-1' },
      { id: 't2', name: 'الفريق الثاني', icon: 'team-2' },
      { id: 't3', name: 'الفريق الثالث', icon: 'team-3' },
      { id: 't4', name: 'الفريق الرابع', icon: 'team-4' },
    ],
    solo: { id: 't0', name: 'كل اللاعبين', icon: 'users' },
    maxNameLength: 18,          // أقصى طول لاسم الفريق لما يعدله الهوست
  },

  /* ───────── الألقاب: كلها في titles.config.js ───────── */
  titles: { dictionary: TITLES.general, teamDefaults: TITLES.lobby },

  /* ───────── القواعد العامة للنقاط والربط المستمر ───────── */
  scoring: {
    persistTotals: true,        // النقاط والإحصائيات تبقى في الخلفية بين الألعاب داخل نفس الغرفة
    globalMultiplier: 1,        // معامل عام يضرب في كل نقاط المنصة
    roundDecimals: 0,           // تقريب النقاط الناتجة بعد الضرب في المعاملات
    // الوزن النهائي لنقاط لعبة = globalMultiplier × rules.gameWeight (يحدد في ملف معايير اللعبة)
  },

  /* ───────── تدفق الجولات ───────── */
  flow: {
    roundIntroSeconds: 3,       // شاشة «الجولة X من Y» قبل البدء
    guideFactor: 10,            // مدة شاشة الشرح أول كل لعبة = roundIntroSeconds × هذا الرقم (30 ثانية). تنتهي قبل لو الكل ضغط «فهمت» أو الهوست بدا
    noticeFactor: 3,            // مدة إعلان اللعبة قبل الجولة (مثل عقوبة جرهم) = roundIntroSeconds × هذا الرقم (9 ثواني). الهوست يقدر يتجاوزه
    /* بعد نتيجة كل جولة يطلع عداد وتبدا الجولة اللي بعدها لحالها. الهوست يقدر يبداها بدري أو يوقف العداد */
    autoAdvanceReveal: true,    // false = ننتظر الهوست يضغط كل مرة
    autoAdvanceSeconds: 15,     // مدة عرض النتيجة بالثواني
    autoAdvanceByGame: { qablak: 10, ihbidha: 10, kammilha: 20, itrahh: 20 },      // ألعاب لها مدة غير. جرهم تنتظر نقاشها يخلص لحالها
    autoAdvanceTitleSeconds: 3, // زيادة لكل لقب خاص يطلع في الجولة (بالكثير 3 ألقاب) عشان يلحقون يقرونه
    autoAdvanceAfterTalk: 6,    // بعد ما يخلص وقت النقاش
  },

  /* ───────── جولة الألعاب ───────── */
  tour: {
    points: [5, 3, 2, 1],       // نقاط موحدة لكل لعبة: الأول 5، الثاني 3، الثالث 2، الرابع 1. الأخير واللي ما جاب شي = 0
    openerSeconds: 11,         // عرض بداية الجولة. 0 = بدون عرض
    spinSeconds: 9,             // عرض اختيار اللعبة الجاية قبل كل لعبة. 0 = بدون عرض
    podiumSeconds: 18,          // منصة التتويج قبل النتيجة الكاملة. 0 = بدون منصة
  },

  /* ───────── طلبات الانضمام بالباركود ───────── */
  join: {
    maxPending: 12,             // أقصى طلبات معلقة عند الهوست في نفس الوقت
  },

  /* ───────── ديسكورد ───────── */
  discord: {
    announceUrl: 'https://jalsa.maiass511.workers.dev/api/titles',   // صفحة جلسة اللي فيها البوت. '' = بدون زر «أعلنه في ديسكورد»
    callsUrl: process.env.CALLS_URL || 'https://jalsa.maiass511.workers.dev/api/calls',   // زر «ناقصكم لاعبين؟». '' = بدونه
    voiceUrl: process.env.VOICE_URL || 'https://jalsa.maiass511.workers.dev/api/voice',   // غرفة صوتية لكل جلسة. '' = بدونها
  },

  /* ───────── العرض ───────── */
  display: {
    showNumericScores: false,   // اللوحة الحية تعرض الألقاب فقط بدل الأرقام
    showPointsOnReveal: true,   // عرض توزيع نقاط الجولة والنتيجة النهائية عند الكشف
    maxAchievementChips: 3,     // أقصى عدد إنجازات تظهر جنب الاسم (والباقي يظهر كرقم)
    tvArena: true,              // العرض الحماسي على التلفزيون (سباق الهجن والمجلس). false = يرجع التلفزيون مثل قبل بالضبط
    tvArenaNoScore: ['mafia', 'jurhum'],      // ألعاب الأدوار السرية: بدون سباق نقاط بين الجولات
  },
};
