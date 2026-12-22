/**
 * ratibha.rules.js — معايير لعبة «رتبها» (للمطور فقط، يعدل من الكود مباشرة)
 * ─────────────────────────────────────────────────────────────
 * ملاحظة: هذا الملف لا يقدم للمتصفح أبدا (الإجابات داخله سرية).
 */
const BANK = require('./ratibha.words.json');

module.exports = {
  /* عدد الجولات ثابت */
  rounds: 5,
  minPlayers: 2,
  gameWeight: 1,                 // وزن نقاط هذه اللعبة في المجموع التراكمي

  /* التلميح: يظهر على شكل لغز بعد هذه المدة للاعبين الذين لم ينتهوا */
  hintAfterSeconds: 30,

  /* حد زمني احتياطي للجولة (ثوان) إن تعثر لاعب — الجولة تنتهي أصلا حين ينتهي الجميع عدا الأخير */
  roundTimeLimitSeconds: 120,

  /* نقاط الترتيب التنازلي: الأول 100، الثاني 70، الثالث 50 ... والأخير دائما 0 */
  pointsByRank: [100, 70, 50, 35, 25, 15, 10, 5],
  pointsAfterList: 5,            // لمن يتجاوز طول القائمة أعلاه (ما عدا الأخير)

  /* ─── الألقاب ───
   * id يشير لقاموس الألقاب في platform.config.js (titles.dictionary)
   * الألقاب تمنح داخل كل فريق. criterion: انظر شرح المعايير في platform.config.js.
   * الإحصائيات التي تسجلها اللعبة: place (ترتيب الإنهاء؛ غير المنتهي = عدد اللاعبين)، time (ثوان)، answers، wrong
   */
  titles: {
    round: [
      { id: 'fashqa', criterion: { stat: 'place', mode: 'minAvg' } },   // الأسرع (المركز الأول)
      { id: 'nakba',  criterion: { stat: 'points', mode: 'min' } },     // الأخير (0 نقاط)
    ],
    game: [
      { id: 'fashqa', criterion: { stat: 'place', mode: 'minAvg' } },   // أفضل متوسط ترتيب
      { id: 'nakba',  criterion: { stat: 'points', mode: 'min' } },     // أقل مجموع نقاط
      { id: 'mhazzim', criterion: { stat: 'wrong', mode: 'zero', requires: { stat: 'answers', minSum: 5 } } }, // بلا أي محاولة خاطئة
    ],
  },

  /* ─── التحقق من الإجابة ───
   * تقبل الإجابة إذا طابق نصها «المطبع» (بلا تشكيل، همزات موحدة، ى=ي، ة=ه) أيا مما يلي:
   *   1) الكلمة المستهدفة word
   *   2) أي صيغة في acceptedAnswers الخاصة بالجولة (صيغ إملائية/مرادفات تكتب بنفس الحروف)
   *   3) أي كلمة في dictionary «تتطابق مجموعة أحرفها» مع حروف الجولة (anagram)
   * مثال: حروف ص-ر-ق تقبل «صقر» و«رقص» و«قصر».
   * شرط تقني: كل إجابة مقبولة يجب أن تستخدم كل البلاطات (نفس الأحرف بالضبط).
   * أسباب القبول/الرفض تعرض للمراجعة في شاشة نتائج الجولة.
   */
  validation: {
    useDictionaryAnagrams: true,  // false = لا يقبل إلا word + acceptedAnswers
  },

  /* قاموس عربي مسموح للتحقق بالحروف (أضف ما شئت، يطابق بمجموعة الأحرف تلقائيا) */
  dictionary: [
    'صقر', 'رقص', 'قصر', 'قمر', 'رقم', 'بحر', 'حبر', 'سحاب', 'حساب', 'تمر', 'مرت', 'جمل', 'لجم',
    'هاتف', 'فتاة', 'مرآة', 'مارة', 'قلم', 'ملق', 'ساعة', 'عاسة', 'نخلة', 'مطر', 'رمال', 'كتاب',
  ],

  /* ─── الكلمات والألغاز في ملف بيانات مستقل: ratibha.words.json ───
   * كل عنصر { word, hint, acceptedAnswers }. acceptedAnswers كلمات ثانية بنفس الحروف بالضبط. */
  words: BANK.items,

  /* ─── الإنجازات (server/achievements.js) ─── */
  achievements: [
    { id: 'rocket', label: 'صاروخ الحروف', desc: 'رتب الكلمة في 6 ثواني أو أقل', icon: 'rocket', tone: 'pro', when: 'round', need: [{ stat: 'time', agg: 'min', lte: 6 }] },
    { id: 'sweep', label: 'ما خلى لأحد شي', desc: 'أول واحد في الخمس جولات كلها', icon: 'crown', tone: 'pro', minPlayers: 3, need: [{ stat: 'first', gte: 5 }] },
    { id: 'clean', label: 'يده ما تغلط', desc: 'حل الخمس كلمات بدون ولا محاولة غلط', icon: 'target', tone: 'pro', need: [{ stat: 'solved', gte: 5 }, { stat: 'wrong', eq: 0 }] },
    { id: 'nohint', label: 'ما يحتاج تلميح', desc: 'حل الخمس كلمات كلها قبل يطلع التلميح', icon: 'bulb', tone: 'pro', need: [{ stat: 'noHint', gte: 5 }] },
    { id: 'blender', label: 'خلاط حروف', desc: 'غلط 6 مرات أو أكثر في كلمة وحدة', icon: 'shuffle', tone: 'oops', when: 'round', need: [{ stat: 'wrong', gte: 6 }] },
    { id: 'asleep', label: 'نايم على الحروف', desc: 'ما كمل 4 كلمات أو أكثر', icon: 'moon', tone: 'oops', need: [{ stat: 'unfinished', gte: 4 }] },
    { id: 'late', label: 'وصل بعد العشا', desc: 'حل الكلمة بعد دقيقة ونص', icon: 'hourglass', tone: 'oops', when: 'round', need: [{ stat: 'time', agg: 'max', gte: 90 }] },
  ],
};
