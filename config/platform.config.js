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

  /* ───────── قاموس الألقاب ─────────
   * أضف/عدل/احذف أي لقب هنا. كل لقب: label + icon (اسم أيقونة SVG من icons.js) + color + desc + criterion.
   * ‏criterion هنا هو المعيار «المبدئي» (التراكمي عبر الألعاب)؛ وكل لعبة تستطيع
   * تحديد معيارها الخاص في ملف rules الخاص بها (titles.round / titles.game).
   */
  titles: {
    dictionary: {
      nakba:   { label: 'النكبة',  icon: 'flame', color: '#B0232F', desc: 'أقل واحد نقاط بفريقه',
                 criterion: { stat: 'points', mode: 'min' } },
      fashqa:  { label: 'الفشقة',  icon: 'bolt', color: '#1F5F8B', desc: 'أسرع واحد يجاوب بفريقه',
                 criterion: { stat: 'time', mode: 'minAvg', minCount: 2 } },
      mhazzim: { label: 'المحزم',  icon: 'target', color: '#2F6B1F', desc: 'ما غلط ولا مرة',
                 criterion: { stat: 'wrong', mode: 'zero', requires: { stat: 'answers', minSum: 3 } } },
      theeb:   { label: 'الذيب',   icon: 'paw', color: '#875000', desc: 'أكثر واحد جمع نقاط',
                 criterion: { stat: 'points', mode: 'max', excludeZero: true } },
      faghir:  { label: 'الفاغر',  icon: 'gasp', color: '#A32B5C', desc: 'أقل واحد نقاط',
                 criterion: { stat: 'points', mode: 'min' } },
      daya3:   { label: 'الضايع',  icon: 'compass', color: '#64418F', desc: 'أقل واحد نقاط',
                 criterion: { stat: 'points', mode: 'min' } },
      // مثال لإضافة لقب جديد (أزل التعليق لتجربته):
      // zaheed: { label: 'الزهيد', icon: 'star', color: '#1F5F8B', desc: 'لقب تجريبي',
      //           criterion: { stat: 'points', mode: 'min' } },
    },

    /* الألقاب المبدئية داخل كل فريق (تعرض في اللوبي والشاشة الكبيرة وتتراكم عبر الألعاب) */
    teamDefaults: ['nakba', 'fashqa', 'mhazzim'],
  },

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
    autoAdvanceReveal: false,   // true = الانتقال تلقائيا بعد الكشف دون انتظار الهوست
    autoAdvanceSeconds: 14,     // مدة العرض قبل الانتقال التلقائي (إن فعل)
  },

  /* ───────── طلبات الانضمام بالباركود ───────── */
  join: {
    maxPending: 12,             // أقصى طلبات معلقة عند الهوست في نفس الوقت
  },

  /* ───────── العرض ───────── */
  display: {
    showNumericScores: false,   // اللوحة الحية تعرض الألقاب فقط بدل الأرقام
    showPointsOnReveal: true,   // عرض توزيع نقاط الجولة والنتيجة النهائية عند الكشف
    titleBadgeSeconds: 4,       // مدة ظهور شارة اللقب بجانب الاسم في لوحة نتائج الجولة (ثوان) ثم تختفي بحركة ناعمة
    titleBadgeSecondsFinal: 6,  // مدة ظهور الشارة في لوحة النتيجة النهائية للعبة
    maxAchievementChips: 3,     // أقصى عدد إنجازات تظهر جنب الاسم (والباقي يظهر كرقم)
  },
};
