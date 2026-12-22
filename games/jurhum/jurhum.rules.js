/**
 * jurhum.rules.js — معايير لعبة «جرهم» (للمطور فقط)
 * فريقان خفيان: مواطنون ومجرمون. كل جولة حكومة: رئيس + نائب يقران بطاقة (مواطن/مجرم) على اللوحة.
 * الفوز: أول فريق يجمع winCards بطاقات، أو يقصى كل المجرمين فيفوز المواطنون.
 */
module.exports = {
  gameName: 'جرهم',
  rounds: 9,                       // سقف الجولات (5+4): تقر كل جولة بطاقة، فيحسم أحد الفريقين حتما قبل نهايتها
  minPlayers: 5,
  gameWeight: 1,

  /* عدد المجرمين: 1–5 لاعبين = 1، 6–7 = 2، 8–9 = 3، 10–11 = 4 ... (يقيد دائما بأقل من عدد اللاعبين) */
  criminalCount: (playerCount) => (playerCount <= 5 ? 1 : Math.floor((playerCount - 2) / 2)),

  /* مجموعة البطاقات */
  deck: { citizen: 9, criminal: 8 },
  draw: { president: 3, assistant: 2 },   // الرئيس يسحب 3 ويحذف 1، النائب يستلم 2 ويحذف 1، والأخيرة تعلن
  winCards: 5,

  /* انتخاب الحكومة */
  government: {
    maxRejections: 2,              // بعد الرفض الثاني: الرئيس الجديد يختار نائبه بلا تصويت أو اعتراض
    tieAccepts: true,              // تعادل الأصوات = قبول فوري
    banPreviousDeputyFirstAttempt: true,   // في المحاولة الأولى من كل جولة يمنع نائب الجولة السابقة فقط؛ المحاولة الثانية وما بعدها القائمة كاملة
  },

  /* الأوقات بالثواني (عند انتهائها تحسم المرحلة بقيمة عشوائية صالحة) */
  seconds: { announce: 4, rejected: 3, nominate: 30, vote: 45, discard: 30, penalty: 30, expelVote: 45, revealButton: 10, discussion: 120 },

  /* عقوبات عشوائية بدون تكرار: تسحب من كيس مخلوط عند كشف بطاقة مجرم، وتنعلن وتنفذ مطلع الجولة التالية.
   * weight: 0 يلغي العقوبة. وبما أن 5 كروت مجرمين تنهي اللعبة، فأقصى شي 4 عقوبات وكلها مختلفة */
  penalties: [
    { id: 'peek', weight: 1 },     // كشف ورقة لاعب للاعب آخر مع إعلان الاسمين فقط (دون الصفة)
    { id: 'kill', weight: 1 },     // قتل إجباري يحدده الرئيس
    { id: 'expel', weight: 1 },    // تصويت طرد مع زر «اكشف البطاقة» للهوست 10 ثوان فقط
    { id: 'skip', weight: 1 },     // تخطي دور الرئيس الحالي
  ],

  points: {
    cardOwnGovernment: 1,          // لكل من الرئيس والنائب إن وافقت البطاقة المقرة فريقه
    winFaction: 3,                 // لكل أفراد الفريق الفائز
  },

  /* ─── الإنجازات: كلها آخر اللعبة عشان ما تكشف دور أحد ─── */
  achievements: [
    { id: 'mastermind', label: 'العقل المدبر', desc: 'مجرم فاز ومر من يده كرتين مجرمين أو أكثر وما طاح', icon: 'crown', tone: 'pro', need: [{ stat: 'wonCriminal', gte: 1 }, { stat: 'govOwn', gte: 2 }, { stat: 'out', eq: 0 }] },
    { id: 'sniper', label: 'صايد المجرمين', desc: 'وهو رئيس طلع مجرم برا اللعبة', icon: 'target', tone: 'pro', need: [{ stat: 'caught', gte: 1 }] },
    { id: 'trusted', label: 'رئيس يعتمد عليه', desc: 'مواطن طلع 3 كروت مواطنين من حكومته', icon: 'shield', tone: 'pro', need: [{ stat: 'govCitizen', gte: 3 }] },
    { id: 'friendly', label: 'نيران صديقة', desc: 'طلع واحد من فريقه برا اللعبة', icon: 'bomb', tone: 'oops', need: [{ stat: 'friendly', gte: 1 }] },
    { id: 'unwanted', label: 'حكومة محد يبيها', desc: 'رفضوا حكومته مرتين أو أكثر', icon: 'x-circle', tone: 'oops', need: [{ stat: 'rejectedGov', gte: 2 }] },
    { id: 'firstout', label: 'أول المودعين', desc: 'أول واحد طلع من اللعبة', icon: 'exit', tone: 'oops', need: [{ stat: 'firstOut', gte: 1 }] },
  ],

  titles: {
    round: [
      { id: 'theeb', criterion: { stat: 'points', mode: 'max', excludeZero: true } },
      { id: 'daya3', criterion: { stat: 'points', mode: 'min' } },
    ],
    game: [
      { id: 'theeb', criterion: { stat: 'points', mode: 'max', excludeZero: true } },
      { id: 'daya3', criterion: { stat: 'points', mode: 'min' } },
    ],
  },
};
