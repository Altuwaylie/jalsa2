/**
 * ════════════════════════════════════════════════════════════════
 *  titles.config.js — كل ألقاب «جلسة» في ملف واحد
 * ════════════════════════════════════════════════════════════════
 *  القسم 1: الألقاب العامة (نفسها في كل الألعاب)
 *  القسم 2: الألقاب الثابتة (صعبة جدا، تبقى في جهاز اللاعب حتى لو دخل جلسة جديدة)
 *  القسم 3: ألقاب كل لعبة: general العامة، و special المميزة، و career الثابتة الخاصة فيها
 *  القسم 4 (آخر الملف): ألقاب جولة الألعاب
 *
 *  ── الفرق بينها ──
 *   general  عادية، تطلع جنب الاسم على طول. للجلسة فقط.
 *   special  مميزة (قوية أو طقطقة)، تطلع كبيرة آخر اللعبة وتطير للاسم. للجلسة فقط.
 *   career   ثابتة، لها وسام دايم جنب الاسم في كل جلسة، وتقدمها يطلع للاعب في صفحة «ألقابي الثابتة».
 *
 *  ── وش تقدر تغير ──
 *   label  الاسم اللي يطلع جنب اللاعب
 *   desc   الشرح اللي يطلع مع اللقب
 *   الأرقام اللي بعد gte و lte و eq (الشرط)، والشرح فوق كل لقب يقول لك وش يعني الرقم.
 *          لو غيرت الرقم، عدل desc معه عشان يطابقه.
 *   icon   الأيقونة، من القائمة اللي تحت
 *   tone   'pro' لقب قوي (ذهبي)، و'oops' لقب يضحك (وردي منقط)
 *   when   'round' ينحسب كل جولة، و'game' ينحسب آخر اللعبة
 *   minPlayers  أقل عدد لاعبين عشان يطلع اللقب
 *   tier   للثابتة فقط: 'legend' وسام أسطوري غامق، و'gold' وسام ذهبي
 *
 *  ── معنى الشروط ──
 *   gte: 5  يعني 5 أو أكثر     lte: 6  يعني 6 أو أقل     eq: 0  يعني صفر بالضبط
 *   agg: 'min' أقل رقم سجله، و'max' أعلى رقم سجله. وبدونها ينحسب المجموع.
 *
 *  ── انتبه ──
 *   1) لا تغير id، ولا تمسح علامة ' أو الفاصلة , آخر السطر.
 *   2) لحذف لقب: احذفه كامل من { إلى }, اللي بعدها.
 *   3) لإضافة لقب: انسخ لقب من نفس اللعبة، وغير id لكلمة إنجليزية جديدة ما تكررت.
 *   4) بدون تشكيل ولا إيموجي.
 *
 *  الأيقونات: check، check-circle، x، x-circle، clock، hourglass، users، play، skip، exit، shuffle، lock،
 *    unlock، pencil، link، copy، tv، bulb، ballot، trophy، volume، volume-off، eye، sparkles، info،
 *    alert، send، plus، trash، wifi، dot، mic، gear، jalsa، tiles، quill، search، flame، bolt،
 *    target، paw، gasp، compass، crown، star، moon، sun، rocket، diamond، leaf، wave، mountain،
 *    planet، heart، shield، key، bell، hand، qr، refresh، door، medal، magnet، book، ghost،
 *    megaphone، dice، bomb، feather
 */
module.exports = {
  /* ════════════ القسم 1: الألقاب العامة ════════════
   * غير label و desc براحتك، وتتغير في كل الألعاب مرة وحدة.
   * criterion طريقة الحساب عبر كل ألعاب الجلسة، وخلها مثل ما هي. */
  general: {
    nakba: {
      label: 'النكبة',
      desc: 'أقل واحد نقاط بفريقه',
      icon: 'flame', color: '#B0232F',
      criterion: { stat: 'points', mode: 'min' },
    },
    fashqa: {
      label: 'الفشقة',
      desc: 'أسرع واحد يجاوب بفريقه',
      icon: 'bolt', color: '#1F5F8B',
      criterion: { stat: 'time', mode: 'minAvg', minCount: 2 },
    },
    mhazzim: {
      label: 'المحزم',
      desc: 'ما غلط ولا مرة',
      icon: 'target', color: '#2F6B1F',
      criterion: { stat: 'wrong', mode: 'zero', requires: { stat: 'answers', minSum: 3 } },
    },
    theeb: {
      label: 'الذيب',
      desc: 'أكثر واحد جمع نقاط',
      icon: 'paw', color: '#875000',
      criterion: { stat: 'points', mode: 'max', excludeZero: true },
    },
    faghir: {
      label: 'الفاغر',
      desc: 'أقل واحد نقاط',
      icon: 'gasp', color: '#A32B5C',
      criterion: { stat: 'points', mode: 'min' },
    },
    daya3: {
      label: 'الضايع',
      desc: 'أقل واحد نقاط',
      icon: 'compass', color: '#64418F',
      criterion: { stat: 'points', mode: 'min' },
    },
  },

  /* الألقاب العامة اللي تطلع في صفحة الانتظار بين الألعاب */
  lobby: ['nakba', 'fashqa', 'mhazzim'],

  /* أي لعبة جديدة ما لها قسم تحت تاخذ هذي الألقاب العامة تلقائيا */
  newGameGeneral: {
    round: [
      { id: 'theeb', criterion: { stat: 'points', mode: 'max', excludeZero: true } },   // أكثر واحد نقاط بفريقه
      { id: 'daya3', criterion: { stat: 'points', mode: 'min' } },                      // أقل واحد نقاط بفريقه
    ],
    game: [
      { id: 'theeb', criterion: { stat: 'points', mode: 'max', excludeZero: true } },
      { id: 'daya3', criterion: { stat: 'points', mode: 'min' } },
    ],
  },

  /* ════════════ القسم 2: الألقاب الثابتة ════════════
   * تتجمع مع اللاعب من كل الجلسات. الرقم بعد gte هو الهدف، وغيره براحتك (وعدل desc معه).
   * اللي أخذ اللقب يبقى له حتى لو رفعت الرقم بعدين.
   * ما تنحسب إلا اللعبة اللي خلصت كاملة وفيها 3 لاعبين أو أكثر (minPlayers).
   * الترتيب مهم: اللي فوق أقوى، ووسامه هو اللي يطلع على رمز اللاعب.
   *
   * الأرقام اللي تقدر تستخدمها في stat:
   *   games     ألعاب كملها          wins      مرات طلع الأول (أو فريقه الأول)
   *   streak    أطول سلسلة فوز ورا بعض   days      أيام مختلفة لعب فيها
   *   pro       ألقاب مميزة قوية جمعها    oops      ألقاب طقطقة جمعها
   *   tours     جولات ألعاب كملها     tourWins  جولات طلع فيها الأول
   *   eachWin   أقل عدد فوز له بين كل الألعاب (لازم يفوز في كلها)
   *   ratibha.games و ratibha.wins   نفسها بس في لعبة وحدة (وكذا لأي لعبة)
   */
  career: {
    minPlayers: 3,
    general: [
      // طلع الأول في كل لعبة 5 مرات
      {
        id: 'master',
        label: 'سيد الألعاب كلها',
        desc: 'طلع الأول 5 مرات في كل لعبة',
        icon: 'star', tier: 'legend',
        need: [{ stat: 'eachWin', gte: 5 }],
      },
      // طلع الأول 60 مرة
      {
        id: 'sultan',
        label: 'سلطان الجلسة',
        desc: 'طلع الأول 60 مرة',
        icon: 'crown', tier: 'legend',
        need: [{ stat: 'wins', gte: 60 }],
      },
      // طلع الأول في 15 جولة ألعاب
      {
        id: 'tourking',
        label: 'ملك الجولات',
        desc: 'فاز بـ 15 جولة ألعاب',
        icon: 'medal', tier: 'legend',
        need: [{ stat: 'tourWins', gte: 15 }],
      },
      // فاز 7 ألعاب ورا بعض
      {
        id: 'unbeaten',
        label: 'ما ينهزم',
        desc: 'طلع الأول 7 مرات ورا بعض',
        icon: 'flame', tier: 'legend',
        need: [{ stat: 'streak', gte: 7 }],
      },
      // لعب 150 لعبة
      {
        id: 'omda',
        label: 'عمدة الجلسات',
        desc: 'كمل 150 لعبة',
        icon: 'trophy', tier: 'legend',
        need: [{ stat: 'games', gte: 150 }],
      },
      // لعب في 40 يوم مختلف
      {
        id: 'loyal',
        label: 'راعي المجلس',
        desc: 'لعب في 40 يوم مختلف',
        icon: 'moon', tier: 'gold',
        need: [{ stat: 'days', gte: 40 }],
      },
      // جمع 200 لقب مميز قوي
      {
        id: 'vault',
        label: 'خزنة الألقاب',
        desc: 'جمع 200 لقب مميز قوي',
        icon: 'diamond', tier: 'gold',
        need: [{ stat: 'pro', gte: 200 }],
      },
      // جمع 150 لقب طقطقة
      {
        id: 'joker',
        label: 'فاكهة الجلسة',
        desc: 'جمع 150 لقب من ألقاب الطقطقة',
        icon: 'gasp', tier: 'gold',
        need: [{ stat: 'oops', gte: 150 }],
      },
    ],

    /* أي لعبة جديدة ما لها career تحت تاخذ هذا اللقب تلقائيا، و{game} ينكتب مكانها اسم اللعبة */
    newGame: { label: 'خبير {game}', desc: 'طلع الأول 40 مرة في {game}', wins: 40, tier: 'gold' },
  },

  /* ════════════ القسم 3: ألقاب كل لعبة ════════════ */
  games: {

    /* ──────────────── رتبها ──────────────── */
    ratibha: {
      /* الأرقام اللي تحسبها اللعبة، تستخدمها في stat لو بتضيف لقب:
       *   time         وقت الحل بالثواني
       *   solved       كلمات حلها
       *   first        مرات طلع الأول
       *   noHint       كلمات حلها قبل التلميح
       *   wrong        محاولات غلط
       *   unfinished   كلمات ما كملها
       *   place        مركزه في الجولة
       *   answers      كل محاولاته
       *   points       نقاطه */
      // الألقاب العامة في رتبها (id من القسم 1)
      general: {
        round: [   // بعد كل جولة
          { id: 'fashqa', criterion: { stat: 'place', mode: 'minAvg' } },   // أحسن مراكز بفريقه
          { id: 'nakba', criterion: { stat: 'points', mode: 'min' } },   // أقل واحد نقاط بفريقه
        ],
        game: [   // آخر اللعبة
          { id: 'fashqa', criterion: { stat: 'place', mode: 'minAvg' } },   // أحسن مراكز بفريقه
          { id: 'nakba', criterion: { stat: 'points', mode: 'min' } },   // أقل واحد نقاط بفريقه
          { id: 'mhazzim', criterion: { stat: 'wrong', mode: 'zero', requires: { stat: 'answers', minSum: 5 } } },   // ما غلط أبد، وجاوب 5 مرات أو أكثر
        ],
      },
      // الألقاب الخاصة بـ رتبها
      special: [
        // في أي جولة: وقت الحل بالثواني 6 أو أقل
        {
          id: 'rocket',
          label: 'صاروخ الحروف',
          desc: 'رتب الكلمة في 6 ثواني أو أقل',
          icon: 'rocket', tone: 'pro', when: 'round',
          need: [{ stat: 'time', agg: 'min', lte: 6 }],
        },
        // آخر اللعبة: مرات طلع الأول 5 أو أكثر (لازم 3 لاعبين أو أكثر)
        {
          id: 'sweep',
          label: 'ما خلى لأحد شي',
          desc: 'أول واحد في الخمس جولات كلها',
          icon: 'crown', tone: 'pro', when: 'game', minPlayers: 3,
          need: [{ stat: 'first', gte: 5 }],
        },
        // آخر اللعبة: كلمات حلها 5 أو أكثر، ومحاولات غلط = 0
        {
          id: 'clean',
          label: 'يده ما تغلط',
          desc: 'حل الخمس كلمات بدون ولا محاولة غلط',
          icon: 'target', tone: 'pro', when: 'game',
          need: [{ stat: 'solved', gte: 5 }, { stat: 'wrong', eq: 0 }],
        },
        // آخر اللعبة: كلمات حلها قبل التلميح 5 أو أكثر
        {
          id: 'nohint',
          label: 'ما يحتاج تلميح',
          desc: 'حل الخمس كلمات كلها قبل يطلع التلميح',
          icon: 'bulb', tone: 'pro', when: 'game',
          need: [{ stat: 'noHint', gte: 5 }],
        },
        // في أي جولة: محاولات غلط 6 أو أكثر
        {
          id: 'blender',
          label: 'خلاط حروف',
          desc: 'غلط 6 مرات أو أكثر في كلمة وحدة',
          icon: 'shuffle', tone: 'oops', when: 'round',
          need: [{ stat: 'wrong', gte: 6 }],
        },
        // آخر اللعبة: كلمات ما كملها 4 أو أكثر
        {
          id: 'asleep',
          label: 'نايم على الحروف',
          desc: 'ما كمل 4 كلمات أو أكثر',
          icon: 'moon', tone: 'oops', when: 'game',
          need: [{ stat: 'unfinished', gte: 4 }],
        },
        // في أي جولة: وقت الحل بالثواني 90 أو أكثر
        {
          id: 'late',
          label: 'وصل بعد العشا',
          desc: 'حل الكلمة بعد دقيقة ونص',
          icon: 'hourglass', tone: 'oops', when: 'round',
          need: [{ stat: 'time', agg: 'max', gte: 90 }],
        },
      ],
      // اللقب الثابت (يتجمع من كل الجلسات)
      career: [
        {
          id: 'sheikh',
          label: 'شيخ الحروف',
          desc: 'أول واحد يحل 120 كلمة',
          icon: 'tiles', tier: 'gold',
          need: [{ stat: 'first', gte: 120 }],
        },
      ],
    },

    /* ──────────────── كملها ──────────────── */
    kammilha: {
      /* الأرقام اللي تحسبها اللعبة، تستخدمها في stat لو بتضيف لقب:
       *   correct      مرات اختار الجواب الصح
       *   wrong        مرات صدق كذبة
       *   fooled       لاعبين صدقوا كذبته
       *   truthTyped   جولات كتب فيها الجواب الصح بنفسه
       *   wrote        كذبات كتبها
       *   time         وقت الاختيار بالثواني
       *   answers      أصواته
       *   points       نقاطه */
      // الألقاب العامة في كملها (id من القسم 1)
      general: {
        round: [   // بعد كل جولة
          { id: 'theeb', criterion: { stat: 'points', mode: 'max', excludeZero: true } },   // أكثر واحد نقاط بفريقه
          { id: 'faghir', criterion: { stat: 'points', mode: 'min' } },   // أقل واحد نقاط بفريقه
        ],
        game: [   // آخر اللعبة
          { id: 'theeb', criterion: { stat: 'points', mode: 'max', excludeZero: true } },   // أكثر واحد نقاط بفريقه
          { id: 'faghir', criterion: { stat: 'points', mode: 'min' } },   // أقل واحد نقاط بفريقه
        ],
      },
      // الألقاب الخاصة بـ كملها
      special: [
        // آخر اللعبة: لاعبين صدقوا كذبته 8 أو أكثر (لازم 3 لاعبين أو أكثر)
        {
          id: 'master',
          label: 'ملك التضليل',
          desc: 'خدع 8 مرات أو أكثر في لعبة وحدة',
          icon: 'crown', tone: 'pro', when: 'game', minPlayers: 3,
          need: [{ stat: 'fooled', gte: 8 }],
        },
        // في أي جولة: لاعبين صدقوا كذبته 3 أو أكثر (لازم 4 لاعبين أو أكثر)
        {
          id: 'net',
          label: 'مصيدة جماعية',
          desc: 'وقع 3 لاعبين في نفس الكذبة',
          icon: 'magnet', tone: 'pro', when: 'round', minPlayers: 4,
          need: [{ stat: 'fooled', gte: 3 }],
        },
        // آخر اللعبة: مرات اختار الجواب الصح 5 أو أكثر
        {
          id: 'wiki',
          label: 'موسوعة تمشي',
          desc: 'اختار الجواب الصح في الخمس جولات كلها',
          icon: 'book', tone: 'pro', when: 'game',
          need: [{ stat: 'correct', gte: 5 }],
        },
        // آخر اللعبة: جولات كتب فيها الجواب الصح بنفسه 3 أو أكثر
        {
          id: 'knows',
          label: 'عارفها من راسه',
          desc: 'كتب الجواب الصح بنفسه في 3 جولات',
          icon: 'bulb', tone: 'pro', when: 'game',
          need: [{ stat: 'truthTyped', gte: 3 }],
        },
        // آخر اللعبة: مرات صدق كذبة 5 أو أكثر
        {
          id: 'customer',
          label: 'زبون الفخاخ',
          desc: 'صدق كل كذبة في الخمس جولات',
          icon: 'gasp', tone: 'oops', when: 'game',
          need: [{ stat: 'wrong', gte: 5 }],
        },
        // آخر اللعبة: كذبات كتبها 5 أو أكثر، ولاعبين صدقوا كذبته = 0 (لازم 3 لاعبين أو أكثر)
        {
          id: 'naive',
          label: 'كذبته مكشوفة',
          desc: 'كتب 5 كذبات وما صدقه أحد',
          icon: 'eye', tone: 'oops', when: 'game', minPlayers: 3,
          need: [{ stat: 'wrote', gte: 5 }, { stat: 'fooled', eq: 0 }],
        },
        // في أي جولة: وقت الاختيار بالثواني 90 أو أكثر
        {
          id: 'frozen',
          label: 'معلق على الزر',
          desc: 'أخذ دقيقة ونص عشان يختار',
          icon: 'hourglass', tone: 'oops', when: 'round',
          need: [{ stat: 'time', agg: 'max', gte: 90 }],
        },
      ],
      // اللقب الثابت (يتجمع من كل الجلسات)
      career: [
        {
          id: 'maker',
          label: 'مصنع التصريف',
          desc: 'خدع 250 لاعب بإجاباته',
          icon: 'feather', tier: 'gold',
          need: [{ stat: 'fooled', gte: 250 }],
        },
      ],
    },

    /* ──────────────── اطرحه ──────────────── */
    itrahh: {
      /* الأرقام اللي تحسبها اللعبة، تستخدمها في stat لو بتضيف لقب:
       *   correct      مرات كشف المختلف
       *   wrong        مرات صوت غلط
       *   correctTime  وقت التصويت الصح بالثواني
       *   accused      أصوات جته وهو بريء
       *   escaped      كان المختلف وما كشفه أحد (1 = نعم)
       *   busted       كان المختلف والكل كشفه (1 = نعم)
       *   time         وقت التصويت بالثواني
       *   answers      أصواته
       *   points       نقاطه */
      // الألقاب العامة في اطرحه (id من القسم 1)
      general: {
        round: [   // بعد كل جولة
          { id: 'theeb', criterion: { stat: 'points', mode: 'max', excludeZero: true } },   // أكثر واحد نقاط بفريقه
          { id: 'daya3', criterion: { stat: 'points', mode: 'min' } },   // أقل واحد نقاط بفريقه
        ],
        game: [   // آخر اللعبة
          { id: 'theeb', criterion: { stat: 'points', mode: 'max', excludeZero: true } },   // أكثر واحد نقاط بفريقه
          { id: 'daya3', criterion: { stat: 'points', mode: 'min' } },   // أقل واحد نقاط بفريقه
        ],
      },
      // الألقاب الخاصة بـ اطرحه
      special: [
        // في أي جولة: كان المختلف وما كشفه أحد (1 = نعم) 1 أو أكثر (لازم 4 لاعبين أو أكثر)
        {
          id: 'ghost',
          label: 'شبح الجلسة',
          desc: 'كان المختلف ومحد شك فيه',
          icon: 'ghost', tone: 'pro', when: 'round', minPlayers: 4,
          need: [{ stat: 'escaped', gte: 1 }],
        },
        // آخر اللعبة: مرات كشف المختلف 4 أو أكثر (لازم 4 لاعبين أو أكثر)
        {
          id: 'detective',
          label: 'المحقق',
          desc: 'كشف المختلف 4 مرات أو أكثر',
          icon: 'search', tone: 'pro', when: 'game', minPlayers: 4,
          need: [{ stat: 'correct', gte: 4 }],
        },
        // في أي جولة: وقت التصويت الصح بالثواني 5 أو أقل (لازم 4 لاعبين أو أكثر)
        {
          id: 'snap',
          label: 'كشفها بنظرة',
          desc: 'صوت على المختلف صح في 5 ثواني أو أقل',
          icon: 'bolt', tone: 'pro', when: 'round', minPlayers: 4,
          need: [{ stat: 'correctTime', agg: 'min', lte: 5 }],
        },
        // في أي جولة: كان المختلف والكل كشفه (1 = نعم) 1 أو أكثر (لازم 4 لاعبين أو أكثر)
        {
          id: 'busted',
          label: 'مفضوح',
          desc: 'كان المختلف والكل صوت عليه',
          icon: 'eye', tone: 'oops', when: 'round', minPlayers: 4,
          need: [{ stat: 'busted', gte: 1 }],
        },
        // آخر اللعبة: مرات صوت غلط 4 أو أكثر
        {
          id: 'accuser',
          label: 'يتهم الأبرياء',
          desc: 'صوت غلط 4 مرات أو أكثر',
          icon: 'megaphone', tone: 'oops', when: 'game',
          need: [{ stat: 'wrong', gte: 4 }],
        },
        // في أي جولة: أصوات جته وهو بريء 3 أو أكثر
        {
          id: 'innocent',
          label: 'متهم بريء',
          desc: 'ثلاثة صوتوا عليه وهو ما له دخل',
          icon: 'gasp', tone: 'oops', when: 'round',
          need: [{ stat: 'accused', gte: 3 }],
        },
      ],
      // اللقب الثابت (يتجمع من كل الجلسات)
      career: [
        {
          id: 'hawk',
          label: 'عين الصقر',
          desc: 'كشف المختلف 120 مرة',
          icon: 'eye', tier: 'gold',
          need: [{ stat: 'correct', gte: 120 }],
        },
      ],
    },

    /* ──────────────── إلقطها ──────────────── */
    ilqatha: {
      /* الأرقام اللي تحسبها اللعبة، تستخدمها في stat لو بتضيف لقب:
       *   guessOk      تخمينات صح
       *   guessWrong   تخمينات غلط
       *   time         وقت التخمين الصح بالثواني
       *   oneClue      مرات لقطوها من تلميحه الأول
       *   steal        مرات لقطها بعد ما غلط فريق ثاني
       *   clueTimeout  مرات خلص وقته بدون تلميح
       *   clueRejected تلميحات رفضها الهوست
       *   wrong        كل أغلاطه
       *   answers      تخميناته
       *   points       نقاطه */
      // الألقاب العامة في إلقطها (id من القسم 1)
      general: {
        round: [   // بعد كل جولة
          { id: 'theeb', criterion: { stat: 'points', mode: 'max', excludeZero: true } },   // أكثر واحد نقاط بفريقه
          { id: 'daya3', criterion: { stat: 'points', mode: 'min' } },   // أقل واحد نقاط بفريقه
        ],
        game: [   // آخر اللعبة
          { id: 'theeb', criterion: { stat: 'points', mode: 'max', excludeZero: true } },   // أكثر واحد نقاط بفريقه
          { id: 'daya3', criterion: { stat: 'points', mode: 'min' } },   // أقل واحد نقاط بفريقه
        ],
      },
      // الألقاب الخاصة بـ إلقطها
      special: [
        // في أي جولة: تخمينات صح 1 أو أكثر، ووقت التخمين الصح بالثواني 5 أو أقل
        {
          id: 'snap',
          label: 'لقطها على الطاير',
          desc: 'خمن صح في 5 ثواني أو أقل',
          icon: 'bolt', tone: 'pro', when: 'round',
          need: [{ stat: 'guessOk', gte: 1 }, { stat: 'time', agg: 'min', lte: 5 }],
        },
        // آخر اللعبة: مرات لقطوها من تلميحه الأول 2 أو أكثر
        {
          id: 'gold',
          label: 'كلمة بألف كلمة',
          desc: 'تلميحه الأول جاب الجواب مرتين',
          icon: 'crown', tone: 'pro', when: 'game',
          need: [{ stat: 'oneClue', gte: 2 }],
        },
        // آخر اللعبة: مرات لقطها بعد ما غلط فريق ثاني 2 أو أكثر
        {
          id: 'steal',
          label: 'خطاف الجولات',
          desc: 'لقط الجواب مرتين بعد ما غلط فريق ثاني',
          icon: 'magnet', tone: 'pro', when: 'game',
          need: [{ stat: 'steal', gte: 2 }],
        },
        // آخر اللعبة: تخمينات صح 3 أو أكثر
        {
          id: 'brain',
          label: 'مخ الفريق',
          desc: 'خمن صح 3 مرات في لعبة وحدة',
          icon: 'bulb', tone: 'pro', when: 'game',
          need: [{ stat: 'guessOk', gte: 3 }],
        },
        // آخر اللعبة: مرات خلص وقته بدون تلميح 2 أو أكثر
        {
          id: 'mute',
          label: 'لسانه انربط',
          desc: 'خلص وقته مرتين بدون ما يلمح',
          icon: 'volume-off', tone: 'oops', when: 'game',
          need: [{ stat: 'clueTimeout', gte: 2 }],
        },
        // آخر اللعبة: تلميحات رفضها الهوست 3 أو أكثر
        {
          id: 'refused',
          label: 'مرفوض رسمي',
          desc: 'الهوست رفض له 3 تلميحات',
          icon: 'x-circle', tone: 'oops', when: 'game',
          need: [{ stat: 'clueRejected', gte: 3 }],
        },
        // آخر اللعبة: تخمينات غلط 3 أو أكثر
        {
          id: 'luck',
          label: 'يخمن بالبركة',
          desc: 'ضيع على فريقه 3 تخمينات',
          icon: 'dice', tone: 'oops', when: 'game',
          need: [{ stat: 'guessWrong', gte: 3 }],
        },
      ],
      // اللقب الثابت (يتجمع من كل الجلسات)
      career: [
        {
          id: 'mind',
          label: 'قارئ الأفكار',
          desc: 'خمن 100 كلمة صح',
          icon: 'bulb', tier: 'gold',
          need: [{ stat: 'guessOk', gte: 100 }],
        },
      ],
    },

    /* ──────────────── جرهم ──────────────── */
    jurhum: {
      /* الأرقام اللي تحسبها اللعبة، تستخدمها في stat لو بتضيف لقب:
       *   wonCriminal  فاز وهو مجرم (1 = نعم)
       *   wonCitizen   فاز وهو مواطن (1 = نعم)
       *   govOwn       كروت مجرمين مرت من حكومته وهو مجرم
       *   govCitizen   كروت مواطنين مرت من حكومته وهو مواطن
       *   out          طلع من اللعبة (1 = نعم)
       *   firstOut     أول واحد طلع (1 = نعم)
       *   caught       مجرمين طلعهم وهو رئيس
       *   friendly     ناس من فريقه طلعهم وهو رئيس
       *   rejectedGov  مرات انرفضت حكومته
       *   points       نقاطه */
      // الألقاب العامة في جرهم (id من القسم 1)
      general: {
        round: [   // بعد كل جولة
          { id: 'theeb', criterion: { stat: 'points', mode: 'max', excludeZero: true } },   // أكثر واحد نقاط بفريقه
          { id: 'daya3', criterion: { stat: 'points', mode: 'min' } },   // أقل واحد نقاط بفريقه
        ],
        game: [   // آخر اللعبة
          { id: 'theeb', criterion: { stat: 'points', mode: 'max', excludeZero: true } },   // أكثر واحد نقاط بفريقه
          { id: 'daya3', criterion: { stat: 'points', mode: 'min' } },   // أقل واحد نقاط بفريقه
        ],
      },
      // الألقاب الخاصة بـ جرهم
      special: [
        // آخر اللعبة: فاز وهو مجرم (1 = نعم) 1 أو أكثر، وكروت مجرمين مرت من حكومته وهو مجرم 2 أو أكثر، وطلع من اللعبة (1 = نعم) = 0
        {
          id: 'mastermind',
          label: 'العقل المدبر',
          desc: 'مجرم فاز ومر من يده كرتين مجرمين أو أكثر وما طاح',
          icon: 'crown', tone: 'pro', when: 'game',
          need: [{ stat: 'wonCriminal', gte: 1 }, { stat: 'govOwn', gte: 2 }, { stat: 'out', eq: 0 }],
        },
        // آخر اللعبة: مجرمين طلعهم وهو رئيس 1 أو أكثر
        {
          id: 'sniper',
          label: 'صايد المجرمين',
          desc: 'وهو رئيس طلع مجرم برا اللعبة',
          icon: 'target', tone: 'pro', when: 'game',
          need: [{ stat: 'caught', gte: 1 }],
        },
        // آخر اللعبة: كروت مواطنين مرت من حكومته وهو مواطن 3 أو أكثر
        {
          id: 'trusted',
          label: 'رئيس يعتمد عليه',
          desc: 'مواطن طلع 3 كروت مواطنين من حكومته',
          icon: 'shield', tone: 'pro', when: 'game',
          need: [{ stat: 'govCitizen', gte: 3 }],
        },
        // آخر اللعبة: ناس من فريقه طلعهم وهو رئيس 1 أو أكثر
        {
          id: 'friendly',
          label: 'نيران صديقة',
          desc: 'طلع واحد من فريقه برا اللعبة',
          icon: 'bomb', tone: 'oops', when: 'game',
          need: [{ stat: 'friendly', gte: 1 }],
        },
        // آخر اللعبة: مرات انرفضت حكومته 2 أو أكثر
        {
          id: 'unwanted',
          label: 'حكومة محد يبيها',
          desc: 'رفضوا حكومته مرتين أو أكثر',
          icon: 'x-circle', tone: 'oops', when: 'game',
          need: [{ stat: 'rejectedGov', gte: 2 }],
        },
        // آخر اللعبة: أول واحد طلع (1 = نعم) 1 أو أكثر
        {
          id: 'firstout',
          label: 'أول المودعين',
          desc: 'أول واحد طلع من اللعبة',
          icon: 'exit', tone: 'oops', when: 'game',
          need: [{ stat: 'firstOut', gte: 1 }],
        },
      ],
      // اللقب الثابت (يتجمع من كل الجلسات)
      career: [
        {
          id: 'boss',
          label: 'كبير المجرمين',
          desc: 'فاز 40 مرة وهو مجرم',
          icon: 'key', tier: 'gold',
          need: [{ stat: 'wonCriminal', gte: 40 }],
        },
      ],
    },

    /* ──────────────── اسبقهم ──────────────── */
    asbiqhum: {
      /* الأرقام اللي تحسبها اللعبة، تستخدمها في stat لو بتضيف لقب:
       *   time         وقت الكتابة بالثواني
       *   cps          حروف في الثانية
       *   first        مرات طلع الأول
       *   answers      جمل كملها
       *   wrong        حروف غلط
       *   photo        فاز بفرق أقل من نص ثانية (1 = نعم)
       *   unfinished   جمل ما كملها
       *   almost       وقف وباقي له شوي (1 = نعم)
       *   place        مركزه في الجولة
       *   points       نقاطه */
      // الألقاب العامة في اسبقهم (id من القسم 1)
      general: {
        round: [   // بعد كل جولة
          { id: 'fashqa', criterion: { stat: 'place', mode: 'minAvg' } },   // أحسن مراكز بفريقه
          { id: 'nakba', criterion: { stat: 'points', mode: 'min' } },   // أقل واحد نقاط بفريقه
        ],
        game: [   // آخر اللعبة
          { id: 'fashqa', criterion: { stat: 'place', mode: 'minAvg' } },   // أحسن مراكز بفريقه
          { id: 'nakba', criterion: { stat: 'points', mode: 'min' } },   // أقل واحد نقاط بفريقه
          { id: 'mhazzim', criterion: { stat: 'wrong', mode: 'zero', requires: { stat: 'answers', minSum: 5 } } },   // ما غلط أبد، وجاوب 5 مرات أو أكثر
        ],
      },
      // الألقاب الخاصة بـ اسبقهم
      special: [
        // في أي جولة: حروف في الثانية 5 أو أكثر
        {
          id: 'lightning',
          label: 'أصابع برق',
          desc: 'كتب 5 حروف أو أكثر في الثانية',
          icon: 'bolt', tone: 'pro', when: 'round',
          need: [{ stat: 'cps', agg: 'max', gte: 5 }],
        },
        // آخر اللعبة: مرات طلع الأول 5 أو أكثر (لازم 3 لاعبين أو أكثر)
        {
          id: 'sweep',
          label: 'محد يلحقه',
          desc: 'أول واحد في الخمس جولات كلها',
          icon: 'crown', tone: 'pro', when: 'game', minPlayers: 3,
          need: [{ stat: 'first', gte: 5 }],
        },
        // آخر اللعبة: جمل كملها 5 أو أكثر، وحروف غلط = 0
        {
          id: 'clean',
          label: 'ما يعرف الغلط',
          desc: 'كمل الخمس جمل بدون ولا حرف غلط',
          icon: 'target', tone: 'pro', when: 'game',
          need: [{ stat: 'answers', gte: 5 }, { stat: 'wrong', eq: 0 }],
        },
        // في أي جولة: فاز بفرق أقل من نص ثانية (1 = نعم) 1 أو أكثر
        {
          id: 'photo',
          label: 'على الشعرة',
          desc: 'فاز بفرق أقل من نص ثانية',
          icon: 'medal', tone: 'pro', when: 'round',
          need: [{ stat: 'photo', gte: 1 }],
        },
        // في أي جولة: حروف غلط 15 أو أكثر
        {
          id: 'butter',
          label: 'أصابعه زبدة',
          desc: 'غلط 15 حرف أو أكثر في جملة وحدة',
          icon: 'gasp', tone: 'oops', when: 'round',
          need: [{ stat: 'wrong', gte: 15 }],
        },
        // آخر اللعبة: جمل ما كملها 3 أو أكثر
        {
          id: 'onefinger',
          label: 'يكتب بأصبع واحد',
          desc: 'ما كمل 3 جمل أو أكثر',
          icon: 'hourglass', tone: 'oops', when: 'game',
          need: [{ stat: 'unfinished', gte: 3 }],
        },
        // في أي جولة: وقف وباقي له شوي (1 = نعم) 1 أو أكثر
        {
          id: 'almost',
          label: 'وقف عند الباب',
          desc: 'خلص الوقت وباقي له كم حرف',
          icon: 'door', tone: 'oops', when: 'round',
          need: [{ stat: 'almost', gte: 1 }],
        },
      ],
      // اللقب الثابت (يتجمع من كل الجلسات)
      career: [
        {
          id: 'keys',
          label: 'ملك الكيبورد',
          desc: 'أول واحد يكمل 120 جملة',
          icon: 'rocket', tier: 'gold',
          need: [{ stat: 'first', gte: 120 }],
        },
      ],
    },

    /* ──────────────── قبلك ──────────────── */
    qablak: {
      /* الأرقام اللي تحسبها اللعبة، تستخدمها في stat لو بتضيف لقب:
       *   booked       أسئلة حجز فيها
       *   firstBook    مرات حجز أول واحد
       *   blind        مرات حجز قبل يطلع السؤال
       *   blindOk      جاوب صح وهو حاجز قبل السؤال
       *   correct      أجوبة صح
       *   wrong        أجوبة غلط
       *   timeout      مرات خلص وقته في دوره
       *   stolen       جاوب صح بعد ما غلط اللي قبله
       *   time         وقت الجواب الصح بالثواني
       *   answers      كل أجوبته
       *   lost         نقاط انخصمت منه
       *   points       نقاطه */
      // الألقاب العامة في قبلك (id من القسم 1)
      general: {
        round: [   // بعد كل جولة
          { id: 'theeb', criterion: { stat: 'points', mode: 'max', excludeZero: true } },   // أكثر واحد نقاط بفريقه
          { id: 'daya3', criterion: { stat: 'points', mode: 'min' } },   // أقل واحد نقاط بفريقه
        ],
        game: [   // آخر اللعبة
          { id: 'theeb', criterion: { stat: 'points', mode: 'max', excludeZero: true } },   // أكثر واحد نقاط بفريقه
          { id: 'daya3', criterion: { stat: 'points', mode: 'min' } },   // أقل واحد نقاط بفريقه
        ],
      },
      // الألقاب الخاصة بـ قبلك
      special: [
        // آخر اللعبة: مرات حجز أول واحد 5 أو أكثر (لازم 3 لاعبين أو أكثر)
        {
          id: 'quickhand',
          label: 'يده أسرع من عقله',
          desc: 'أول واحد يحجز في 5 أسئلة أو أكثر',
          icon: 'bolt', tone: 'pro', when: 'game', minPlayers: 3,
          need: [{ stat: 'firstBook', gte: 5 }],
        },
        // آخر اللعبة: جاوب صح وهو حاجز قبل السؤال 3 أو أكثر
        {
          id: 'psychic',
          label: 'يقرا الغيب',
          desc: 'حجز قبل السؤال وجاوب صح 3 مرات أو أكثر',
          icon: 'eye', tone: 'pro', when: 'game',
          need: [{ stat: 'blindOk', gte: 3 }],
        },
        // آخر اللعبة: جاوب صح بعد ما غلط اللي قبله 2 أو أكثر (لازم 3 لاعبين أو أكثر)
        {
          id: 'heir',
          label: 'وارث الأدوار',
          desc: 'خطف سؤالين أو أكثر بعد ما غلط اللي قبله',
          icon: 'hand', tone: 'pro', when: 'game', minPlayers: 3,
          need: [{ stat: 'stolen', gte: 2 }],
        },
        // آخر اللعبة: أجوبة صح 3 أو أكثر، وأجوبة غلط = 0، ومرات خلص وقته في دوره = 0
        {
          id: 'surgeon',
          label: 'رصاصة وحدة تكفي',
          desc: 'جاوب 3 صح أو أكثر بدون ولا غلطة ولا وقت ضايع',
          icon: 'target', tone: 'pro', when: 'game',
          need: [{ stat: 'correct', gte: 3 }, { stat: 'wrong', eq: 0 }, { stat: 'timeout', eq: 0 }],
        },
        // في أي جولة: وقت الجواب الصح بالثواني 1 أو أقل
        {
          id: 'snap',
          label: 'قبل ترمش عينك',
          desc: 'جاوب صح في ثانية وحدة أو أقل',
          icon: 'rocket', tone: 'pro', when: 'round',
          need: [{ stat: 'time', agg: 'min', lte: 1 }],
        },
        // آخر اللعبة: أجوبة غلط 4 أو أكثر
        {
          id: 'reckless',
          label: 'حاجز وما يدري ليش',
          desc: 'جاوب غلط 4 مرات أو أكثر',
          icon: 'bomb', tone: 'oops', when: 'game',
          need: [{ stat: 'wrong', gte: 4 }],
        },
        // آخر اللعبة: مرات خلص وقته في دوره 2 أو أكثر
        {
          id: 'asleep',
          label: 'نام على دوره',
          desc: 'جاه الدور وخلص وقته مرتين أو أكثر',
          icon: 'moon', tone: 'oops', when: 'game',
          need: [{ stat: 'timeout', gte: 2 }],
        },
        // آخر اللعبة: مرات حجز قبل يطلع السؤال 5 أو أكثر، وجاوب صح وهو حاجز قبل السؤال = 0
        {
          id: 'gambler',
          label: 'مستعجل على الفاضي',
          desc: 'حجز قبل السؤال 5 مرات أو أكثر وما صابت ولا مرة',
          icon: 'dice', tone: 'oops', when: 'game',
          need: [{ stat: 'blind', gte: 5 }, { stat: 'blindOk', eq: 0 }],
        },
        // آخر اللعبة: أسئلة حجز فيها = 0 (لازم 3 لاعبين أو أكثر)
        {
          id: 'spectator',
          label: 'جاي يتفرج',
          desc: 'ما حجز ولا مرة طول اللعبة',
          icon: 'tv', tone: 'oops', when: 'game', minPlayers: 3,
          need: [{ stat: 'booked', eq: 0 }],
        },
      ],
      // اللقب الثابت (يتجمع من كل الجلسات)
      career: [
        {
          id: 'first',
          label: 'محد قبله',
          desc: 'جاوب 80 سؤال صح في قبلك',
          icon: 'bell', tier: 'gold',
          need: [{ stat: 'correct', gte: 80 }],
        },
      ],
    },

    /* ──────────────── اهبدها ──────────────── */
    ihbidha: {
      /* الأرقام اللي تحسبها اللعبة، تستخدمها في stat لو بتضيف لقب:
       *   correct      أجوبة صح
       *   wrong        أجوبة غلط
       *   miss         أسئلة ما اختار فيها
       *   answers      أسئلة اختار فيها
       *   time         وقت الجواب الصح بالثواني
       *   streak       كم صح ورا بعض
       *   badStreak    كم غلط ورا بعض
       *   lone         مرات كان الوحيد اللي صاب
       *   onlyWrong    مرات كان الوحيد اللي غلط
       *   points       نقاطه */
      // الألقاب العامة في اهبدها (id من القسم 1)
      general: {
        round: [   // بعد كل جولة
          { id: 'theeb', criterion: { stat: 'points', mode: 'max', excludeZero: true } },   // أكثر واحد نقاط بفريقه
          { id: 'daya3', criterion: { stat: 'points', mode: 'min' } },   // أقل واحد نقاط بفريقه
        ],
        game: [   // آخر اللعبة
          { id: 'theeb', criterion: { stat: 'points', mode: 'max', excludeZero: true } },   // أكثر واحد نقاط بفريقه
          { id: 'daya3', criterion: { stat: 'points', mode: 'min' } },   // أقل واحد نقاط بفريقه
        ],
      },
      // الألقاب الخاصة بـ اهبدها
      special: [
        // في أي جولة: مرات كان الوحيد اللي صاب 1 أو أكثر (لازم 4 لاعبين أو أكثر)
        {
          id: 'lone',
          label: 'هبدها وصابت',
          desc: 'الوحيد اللي جاوب صح والباقين كلهم غلط',
          icon: 'crown', tone: 'pro', when: 'round', minPlayers: 4,
          need: [{ stat: 'lone', gte: 1 }],
        },
        // آخر اللعبة: أجوبة صح 8 أو أكثر
        {
          id: 'brain',
          label: 'ما تصعب عليه',
          desc: 'جاوب 8 أسئلة صح أو أكثر من 10',
          icon: 'bulb', tone: 'pro', when: 'game',
          need: [{ stat: 'correct', gte: 8 }],
        },
        // آخر اللعبة: كم صح ورا بعض 5 أو أكثر
        {
          id: 'onfire',
          label: 'ماسك خط',
          desc: '5 أجوبة صح ورا بعض',
          icon: 'flame', tone: 'pro', when: 'game',
          need: [{ stat: 'streak', agg: 'max', gte: 5 }],
        },
        // في أي جولة: وقت الجواب الصح بالثواني 1 أو أقل
        {
          id: 'instant',
          label: 'جوابه جاهز',
          desc: 'جاوب صح في ثانية وحدة أو أقل',
          icon: 'bolt', tone: 'pro', when: 'round',
          need: [{ stat: 'time', agg: 'min', lte: 1 }],
        },
        // آخر اللعبة: أجوبة غلط 7 أو أكثر
        {
          id: 'habbad',
          label: 'هباد رسمي',
          desc: 'غلط في 7 أسئلة أو أكثر',
          icon: 'megaphone', tone: 'oops', when: 'game',
          need: [{ stat: 'wrong', gte: 7 }],
        },
        // آخر اللعبة: كم غلط ورا بعض 5 أو أكثر
        {
          id: 'drought',
          label: 'النحس راكبه',
          desc: '5 أجوبة غلط ورا بعض',
          icon: 'leaf', tone: 'oops', when: 'game',
          need: [{ stat: 'badStreak', agg: 'max', gte: 5 }],
        },
        // في أي جولة: مرات كان الوحيد اللي غلط 1 أو أكثر (لازم 4 لاعبين أو أكثر)
        {
          id: 'onlywrong',
          label: 'الكل عرفها إلا هو',
          desc: 'الوحيد اللي غلط والباقين كلهم صح',
          icon: 'ghost', tone: 'oops', when: 'round', minPlayers: 4,
          need: [{ stat: 'onlyWrong', gte: 1 }],
        },
        // آخر اللعبة: أسئلة ما اختار فيها 3 أو أكثر
        {
          id: 'frozen',
          label: 'سرحان في الخيارات',
          desc: 'خلص الوقت وما اختار 3 مرات أو أكثر',
          icon: 'hourglass', tone: 'oops', when: 'game',
          need: [{ stat: 'miss', gte: 3 }],
        },
      ],
      // اللقب الثابت (يتجمع من كل الجلسات)
      career: [
        {
          id: 'king',
          label: 'ملك الهبد',
          desc: 'جاوب 150 سؤال صح في اهبدها',
          icon: 'dice', tier: 'gold',
          need: [{ stat: 'correct', gte: 150 }],
        },
      ],
    },

    /* ──────────────── مافيا ──────────────── */
    mafia: {
      /* الأرقام اللي تحسبها اللعبة، تستخدمها في stat لو بتضيف لقب:
       *   wonTown      فاز مع المواطنين (1 = نعم)
       *   wonMafia     فاز مع المافيا (1 = نعم)
       *   wonSolo      فاز وهو الذيب (1 = نعم)
       *   fool         فاز وهو الأهبل (1 = نعم)
       *   saved        ناس أنقذهم وهو الدكتور
       *   found        مافيا كشفهم وهو الشايب
       *   shot         طلقة القناص صابت مافيا أو الذيب
       *   regret       طلقة القناص صابت مواطن
       *   sniffed      مرات الملقوف لقط أحد طالع
       *   hunch        مرات شك بالليل في واحد وطلع مافيا
       *   goodVote     صوت على مافيا وطلع
       *   badVote      صوت على مواطن وطلع
       *   votesAgainst أصوات جته طول اللعبة
       *   firstOut     أول واحد طلع (1 = نعم)
       *   caughtEarly  مافيا وانكشف أول يوم (1 = نعم)
       *   survived     كمل حي للنهاية (1 = نعم)
       *   points       نقاطه
       * خل when دايم 'game' عشان الألقاب ما تكشف الأدوار وسط اللعب */
      // الألقاب العامة في مافيا (id من القسم 1)
      general: {
        round: [   // بعد كل يوم: فاضية عشان ما تنكشف الأدوار
        ],
        game: [   // آخر اللعبة
          { id: 'theeb', criterion: { stat: 'points', mode: 'max', excludeZero: true } },   // أكثر واحد نقاط بفريقه
          { id: 'daya3', criterion: { stat: 'points', mode: 'min' } },   // أقل واحد نقاط بفريقه
        ],
      },
      // الألقاب الخاصة بـ مافيا
      special: [
        // آخر اللعبة: ناس أنقذهم وهو الدكتور 2 أو أكثر
        {
          id: 'surgeon',
          label: 'دكتور ما ينام',
          desc: 'أنقذ واحد من الموت مرتين أو أكثر وهو الدكتور',
          icon: 'heart', tone: 'pro', when: 'game',
          need: [{ stat: 'saved', gte: 2 }],
        },
        // آخر اللعبة: مافيا كشفهم وهو الشايب 2 أو أكثر
        {
          id: 'oldeye',
          label: 'عين ما تخيب',
          desc: 'كشف 2 أو أكثر من المافيا وهو الشايب',
          icon: 'search', tone: 'pro', when: 'game',
          need: [{ stat: 'found', gte: 2 }],
        },
        // آخر اللعبة: طلقة القناص صابت مافيا أو الذيب 1 أو أكثر
        {
          id: 'cleanhit',
          label: 'طلقة بمحلها',
          desc: 'القناص طخ مافيا أو الذيب من أول طلقة',
          icon: 'target', tone: 'pro', when: 'game',
          need: [{ stat: 'shot', gte: 1 }],
        },
        // آخر اللعبة: فاز مع المافيا (1 = نعم) 1 أو أكثر، وأصوات جته طول اللعبة = 0
        {
          id: 'ghostly',
          label: 'محد شم ريحته',
          desc: 'مافيا وفاز وولا صوت جاه طول اللعبة',
          icon: 'ghost', tone: 'pro', when: 'game',
          need: [{ stat: 'wonMafia', gte: 1 }, { stat: 'votesAgainst', eq: 0 }],
        },
        // آخر اللعبة: فاز وهو الأهبل (1 = نعم) 1 أو أكثر
        {
          id: 'actor',
          label: 'يستاهل أوسكار',
          desc: 'الأهبل وخلاهم يطلعونه بالتصويت',
          icon: 'gasp', tone: 'pro', when: 'game',
          need: [{ stat: 'fool', gte: 1 }],
        },
        // آخر اللعبة: فاز وهو الذيب (1 = نعم) 1 أو أكثر
        {
          id: 'lonewolf',
          label: 'ذيب ما ينشبع',
          desc: 'فاز لحاله وهو الذيب',
          icon: 'moon', tone: 'pro', when: 'game',
          need: [{ stat: 'wonSolo', gte: 1 }],
        },
        // آخر اللعبة: صوت على مافيا وطلع 2 أو أكثر
        {
          id: 'judge',
          label: 'قاضي الحارة',
          desc: 'صوت على مافيا وطلعوا مرتين أو أكثر',
          icon: 'ballot', tone: 'pro', when: 'game',
          need: [{ stat: 'goodVote', gte: 2 }],
        },
        // آخر اللعبة: أول واحد طلع (1 = نعم) 1 أو أكثر
        {
          id: 'earlybird',
          label: 'ما لحق يشرب قهوته',
          desc: 'أول واحد يطلع من اللعبة',
          icon: 'hourglass', tone: 'oops', when: 'game',
          need: [{ stat: 'firstOut', gte: 1 }],
        },
        // آخر اللعبة: صوت على مواطن وطلع 2 أو أكثر
        {
          id: 'friendlyfire',
          label: 'مع المافيا وهو ما يدري',
          desc: 'صوت على مواطنين وطلعوا مرتين أو أكثر',
          icon: 'bomb', tone: 'oops', when: 'game',
          need: [{ stat: 'badVote', gte: 2 }],
        },
        // آخر اللعبة: طلقة القناص صابت مواطن 1 أو أكثر
        {
          id: 'blind',
          label: 'قناص يبي له نظارة',
          desc: 'طخ مواطن ومات من القهر',
          icon: 'eye', tone: 'oops', when: 'game',
          need: [{ stat: 'regret', gte: 1 }],
        },
        // آخر اللعبة: أصوات جته طول اللعبة 6 أو أكثر
        {
          id: 'suspect',
          label: 'وجهه يجيب الشبهة',
          desc: 'جته 6 أصوات أو أكثر طول اللعبة',
          icon: 'megaphone', tone: 'oops', when: 'game',
          need: [{ stat: 'votesAgainst', gte: 6 }],
        },
        // آخر اللعبة: مافيا وانكشف أول يوم (1 = نعم) 1 أو أكثر
        {
          id: 'rookie',
          label: 'مافيا تحت التدريب',
          desc: 'من المافيا وانكشف من أول يوم',
          icon: 'feather', tone: 'oops', when: 'game',
          need: [{ stat: 'caughtEarly', gte: 1 }],
        },
      ],
      // اللقب الثابت (يتجمع من كل الجلسات)
      career: [
        {
          id: 'godfather',
          label: 'العراب',
          desc: 'فاز 30 مرة وهو من المافيا',
          icon: 'diamond', tier: 'gold',
          need: [{ stat: 'wonMafia', gte: 30 }],
        },
      ],
    },

    /* ──────────────── عجلة الحروف ──────────────── */
    ajla: {
      /* الأرقام اللي تحسبها اللعبة، تستخدمها في stat لو بتضيف لقب:
       *   words        كلمات صحيحة
       *   hard         كلمات بحروف صعبة (اللي عليها نقطة حمراء)
       *   time         وقت الكلمة الصحيحة بالثواني
       *   wrong        كلمات غلط
       *   answers      كل محاولاته
       *   won          مرات كان آخر واحد يبقى
       *   survived     مرات صمد لين خلصت الحروف
       *   timeout      مرات خلص وقته
       *   firstOut     مرات كان أول واحد يطلع
       *   objected     اعتراضات انحسمت
       *   objOk        اعتراضات صح
       *   objBad       اعتراضات غلط
       *   caught       كلمات له طلعت غلط بعد اعتراض
       *   defOk        كلمات انرفضت وأثبت إنها صحيحة
       *   defBad       كلمات انرفضت وأصر عليها وطلعت غلط
       *   points       نقاطه */
      // الألقاب العامة في عجلة الحروف (id من القسم 1)
      general: {
        round: [   // بعد كل جولة
          { id: 'theeb', criterion: { stat: 'points', mode: 'max', excludeZero: true } },   // أكثر واحد نقاط بفريقه
          { id: 'daya3', criterion: { stat: 'points', mode: 'min' } },   // أقل واحد نقاط بفريقه
        ],
        game: [   // آخر اللعبة
          { id: 'theeb', criterion: { stat: 'points', mode: 'max', excludeZero: true } },   // أكثر واحد نقاط بفريقه
          { id: 'fashqa', criterion: { stat: 'time', mode: 'minAvg', minCount: 3 } },   // أسرع واحد يجيب الكلمة
          { id: 'mhazzim', criterion: { stat: 'wrong', mode: 'zero', requires: { stat: 'answers', minSum: 5 } } },   // ما غلط أبد، وجاوب 5 مرات أو أكثر
        ],
      },
      // الألقاب الخاصة بـ عجلة الحروف
      special: [
        // آخر اللعبة: مرات كان آخر واحد يبقى 3 أو أكثر (لازم 3 لاعبين أو أكثر)
        {
          id: 'last',
          label: 'آخر العنقود',
          desc: 'صار آخر واحد يبقى في 3 جولات أو أكثر',
          icon: 'crown', tone: 'pro', when: 'game', minPlayers: 3,
          need: [{ stat: 'won', gte: 3 }],
        },
        // آخر اللعبة: كلمات صحيحة 15 أو أكثر
        {
          id: 'dict',
          label: 'قاموس على رجلين',
          desc: 'جاب 15 كلمة صحيحة أو أكثر في لعبة وحدة',
          icon: 'book', tone: 'pro', when: 'game',
          need: [{ stat: 'words', gte: 15 }],
        },
        // آخر اللعبة: حروف صعبة لعبها 4 أو أكثر
        {
          id: 'hard',
          label: 'يحب الصعب',
          desc: 'لعب 4 حروف صعبة أو أكثر',
          icon: 'mountain', tone: 'pro', when: 'game',
          need: [{ stat: 'hard', gte: 4 }],
        },
        // في أي جولة: وقت الكلمة الصحيحة بالثواني 3 أو أقل
        {
          id: 'quick',
          label: 'يده على الكيبورد',
          desc: 'اختار الحرف وكتب الكلمة في 3 ثواني أو أقل',
          icon: 'bolt', tone: 'pro', when: 'round',
          need: [{ stat: 'time', agg: 'min', lte: 3 }],
        },
        // آخر اللعبة: اعتراضات صح 2 أو أكثر
        {
          id: 'hawk',
          label: 'عينه على الغلط',
          desc: 'اعترض صح مرتين أو أكثر',
          icon: 'eye', tone: 'pro', when: 'game',
          need: [{ stat: 'objOk', gte: 2 }],
        },
        // آخر اللعبة: كلمات أثبتها بعد الرفض 1 أو أكثر
        {
          id: 'lawyer',
          label: 'محامي نفسه',
          desc: 'أثبت إن كلمته صحيحة بعد ما انرفضت',
          icon: 'shield', tone: 'pro', when: 'game',
          need: [{ stat: 'defOk', gte: 1 }],
        },
        // في أي جولة: اعتراضات غلط 1 أو أكثر
        {
          id: 'ownfoot',
          label: 'حفر حفرة',
          desc: 'اعترض على كلمة صحيحة وطلع هو',
          icon: 'bomb', tone: 'oops', when: 'round',
          need: [{ stat: 'objBad', gte: 1 }],
        },
        // آخر اللعبة: كلمات غلط 8 أو أكثر
        {
          id: 'author',
          label: 'يألف كلمات',
          desc: 'كتب 8 كلمات غلط أو أكثر',
          icon: 'quill', tone: 'oops', when: 'game',
          need: [{ stat: 'wrong', gte: 8 }],
        },
        // في أي جولة: كلمات طلعت غلط بعد الاعتراض 1 أو أكثر
        {
          id: 'caught',
          label: 'انمسك متلبس',
          desc: 'كلمته مشت على الموقع وكشفها واحد من الشلة',
          icon: 'search', tone: 'oops', when: 'round',
          need: [{ stat: 'caught', gte: 1 }],
        },
        // آخر اللعبة: مرات كان أول واحد يطلع 3 أو أكثر (لازم 4 لاعبين أو أكثر)
        {
          id: 'firstout',
          label: 'أول ضحية',
          desc: 'أول واحد يطلع في 3 جولات أو أكثر',
          icon: 'ghost', tone: 'oops', when: 'game', minPlayers: 4,
          need: [{ stat: 'firstOut', gte: 3 }],
        },
      ],
      // اللقب الثابت (يتجمع من كل الجلسات)
      career: [
        {
          id: 'captain',
          label: 'قبطان الحروف',
          desc: 'جاب 400 كلمة صحيحة في عجلة الحروف',
          icon: 'compass', tier: 'gold',
          need: [{ stat: 'words', gte: 400 }],
        },
      ],
    },

    /* ──────────────── تذكرها ──────────────── */
    tadhkar: {
      /* الأرقام اللي تحسبها اللعبة، تستخدمها في stat لو بتضيف لقب:
       *   right        بطاقات بمكانها الصح
       *   wrong        بطاقات بمكان غلط أو فاضية (إذا لعب الجولة)
       *   answers      كل الخانات اللي لعبها
       *   blank        خانات تركها فاضية
       *   time         كم ثانية أخذ لين ضغط «خلصت»
       *   head         كم بطاقة صح ورا بعض من البداية
       *   tail         كم بطاقة صح ورا بعض من النهاية
       *   near         بطاقات حطها جنب مكانها الصح بخانة وحدة
       *   few          جولات جاب فيها بطاقتين أو أقل
       *   firstMiss    جولات غلط فيها في أول بطاقة
       *   points       نقاطه */
      // الألقاب العامة في تذكرها (id من القسم 1)
      general: {
        round: [   // بعد كل جولة
          { id: 'theeb', criterion: { stat: 'points', mode: 'max', excludeZero: true } },   // أكثر واحد نقاط بفريقه
          { id: 'daya3', criterion: { stat: 'points', mode: 'min' } },   // أقل واحد نقاط بفريقه
        ],
        game: [   // آخر اللعبة
          { id: 'theeb', criterion: { stat: 'points', mode: 'max', excludeZero: true } },   // أكثر واحد نقاط بفريقه
          { id: 'fashqa', criterion: { stat: 'time', mode: 'minAvg', minCount: 3 } },   // أسرع واحد يرتب، وخلص 3 جولات أو أكثر
          { id: 'mhazzim', criterion: { stat: 'wrong', mode: 'zero', requires: { stat: 'answers', minSum: 24 } } },   // ما غلط ولا بطاقة
        ],
      },
      // الألقاب الخاصة بـ تذكرها
      special: [
        // في أي جولة: بطاقات صح 12
        {
          id: 'steel',
          label: 'ذاكرته فولاذ',
          desc: 'رتب الـ 12 بطاقة كلها صح في جولة وحدة',
          icon: 'crown', tone: 'pro', when: 'round',
          need: [{ stat: 'right', gte: 12 }],
        },
        // آخر اللعبة: مجموع البطاقات الصح 42 أو أكثر
        {
          id: 'album',
          label: 'ألبوم متحرك',
          desc: 'جاب 42 بطاقة صح أو أكثر من 60',
          icon: 'book', tone: 'pro', when: 'game',
          need: [{ stat: 'right', gte: 42 }],
        },
        // في أي جولة: خلص في 13 ثانية أو أقل، ومعه 9 صح أو أكثر
        {
          id: 'shutter',
          label: 'كاميرا بشرية',
          desc: 'رتبها في 13 ثانية أو أقل وجاب 9 صح أو أكثر',
          icon: 'bolt', tone: 'pro', when: 'round',
          need: [{ stat: 'time', agg: 'min', lte: 13 }, { stat: 'right', gte: 9 }],
        },
        // في أي جولة: صح متتالي من أول بطاقة 8 أو أكثر
        {
          id: 'chain',
          label: 'ماسك السلسلة',
          desc: 'أول 8 بطاقات صح ورا بعض',
          icon: 'key', tone: 'pro', when: 'round',
          need: [{ stat: 'head', gte: 8 }],
        },
        // في أي جولة: آخر 4 بطاقات صح، والأولى غلط
        {
          id: 'tailer',
          label: 'يحفظ من الذيل',
          desc: 'آخر 4 بطاقات صح وأول وحدة غلط',
          icon: 'refresh', tone: 'pro', when: 'round',
          need: [{ stat: 'tail', gte: 4 }, { stat: 'firstMiss', gte: 1 }],
        },
        // آخر اللعبة: جولات جاب فيها بطاقتين أو أقل: 3 أو أكثر
        {
          id: 'goldfish',
          label: 'ذاكرة سمكة',
          desc: 'جاب بطاقتين أو أقل في 3 جولات أو أكثر',
          icon: 'wave', tone: 'oops', when: 'game',
          need: [{ stat: 'few', gte: 3 }],
        },
        // في أي جولة: بطاقات بعيدة عن مكانها خانة وحدة: 6 أو أكثر
        {
          id: 'neighbor',
          label: 'دق باب الجيران',
          desc: '6 بطاقات أو أكثر حطها جنب مكانها بالضبط',
          icon: 'door', tone: 'oops', when: 'round',
          need: [{ stat: 'near', gte: 6 }],
        },
        // آخر اللعبة: جولات غلط فيها في أول بطاقة: 3 أو أكثر
        {
          id: 'lostfirst',
          label: 'ضيع أول الخيط',
          desc: 'نسي البطاقة الأولى في 3 جولات أو أكثر',
          icon: 'feather', tone: 'oops', when: 'game',
          need: [{ stat: 'firstMiss', gte: 3 }],
        },
        // في أي جولة: خانات ما عباها في جولة: 6 أو أكثر
        {
          id: 'frozen',
          label: 'خاناته فاضية',
          desc: 'خلص الوقت وباقي له 6 خانات فاضية أو أكثر',
          icon: 'hourglass', tone: 'oops', when: 'round',
          need: [{ stat: 'blank', gte: 6 }],
        },
      ],
      // اللقب الثابت (يتجمع من كل الجلسات)
      career: [
        {
          id: 'elephant',
          label: 'ذاكرة فيل',
          desc: 'رتب 800 بطاقة بمكانها الصح في تذكرها',
          icon: 'eye', tier: 'gold',
          need: [{ stat: 'right', gte: 800 }],
        },
      ],
    },
  },

  /* ════════════ القسم 4: ألقاب جولة الألعاب ════════════
   * تطلع بشكل كبير مع النتيجة النهائية للجولة، وتبقى مع اللاعب طول الجلسة.
   * minGames أقل عدد ألعاب خلصت في الجولة عشان يطلع اللقب.
   *
   * الأرقام اللي تقدر تستخدمها في stat (كلها على الجولة كاملة):
   *   rank       مركزه النهائي             fromLast   مركزه من تحت (1 = الأخير)
   *   points     نقاط الجولة               margin     فرق الأول عن الثاني
   *   gameWins   ألعاب طلع فيها الأول       winPct     نسبة الألعاب اللي فاز فيها من 100
   *   seconds    ألعاب طلع فيها الثاني      worstGame  أسوأ مركز له في لعبة
   *   climb      كم مركز صعد               drop       كم مركز طاح
   *   zeroPct    نسبة الألعاب اللي ما سجل فيها ولا نقطة من 100
   */
  tour: [
    // المركز الأول (لازم 3 لاعبين أو أكثر)
    {
      id: 'champion',
      label: 'بطل الجولة',
      desc: 'جمع أعلى نقاط في الجولة كلها',
      icon: 'trophy', tone: 'pro', minPlayers: 3,
      need: [{ stat: 'rank', eq: 1 }],
    },
    // فاز بكل لعبة (لازم 3 لاعبين أو أكثر، 3 ألعاب أو أكثر)
    {
      id: 'sweep',
      label: 'ما خلى لهم شي',
      desc: 'طلع الأول في كل ألعاب الجولة',
      icon: 'crown', tone: 'pro', minPlayers: 3, minGames: 3,
      need: [{ stat: 'winPct', gte: 100 }],
    },
    // طلع الأول في 3 ألعاب أو أكثر (لازم 4 لاعبين أو أكثر، 4 ألعاب أو أكثر)
    {
      id: 'hunter',
      label: 'صياد الألعاب',
      desc: 'طلع الأول في 3 ألعاب أو أكثر',
      icon: 'target', tone: 'pro', minPlayers: 4, minGames: 4,
      need: [{ stat: 'gameWins', gte: 3 }],
    },
    // ما نزل عن الثالث ولا مرة (لازم 5 لاعبين أو أكثر، 3 ألعاب أو أكثر)
    {
      id: 'steady',
      label: 'جبل ما يهتز',
      desc: 'ما نزل عن المركز الثالث في ولا لعبة',
      icon: 'mountain', tone: 'pro', minPlayers: 5, minGames: 3,
      need: [{ stat: 'worstGame', lte: 3 }],
    },
    // صعد 3 مراكز أو أكثر في ترتيب الجولة، وخلص من الثلاثة الأوائل (لازم 5 لاعبين أو أكثر، 3 ألعاب أو أكثر)
    {
      id: 'comeback',
      label: 'قلب الطاولة',
      desc: 'صعد 3 مراكز أو أكثر وخلص من الثلاثة الأوائل',
      icon: 'rocket', tone: 'pro', minPlayers: 5, minGames: 3,
      need: [{ stat: 'climb', gte: 3 }, { stat: 'rank', lte: 3 }],
    },
    // الأول بفرق نقطة وحدة (لازم 3 لاعبين أو أكثر، 2 ألعاب أو أكثر)
    {
      id: 'hair',
      label: 'خطفها على الحافة',
      desc: 'فاز بالجولة بفرق نقطة وحدة',
      icon: 'bolt', tone: 'pro', minPlayers: 3, minGames: 2,
      need: [{ stat: 'margin', eq: 1 }],
    },
    // المركز الأخير (لازم 4 لاعبين أو أكثر)
    {
      id: 'tail',
      label: 'حارس المركز الأخير',
      desc: 'أقل واحد نقاط في الجولة كلها',
      icon: 'shield', tone: 'oops', minPlayers: 4,
      need: [{ stat: 'fromLast', eq: 1 }, { stat: 'rank', gte: 2 }],
    },
    // طاح 3 مراكز أو أكثر وطلع من الثلاثة الأوائل (لازم 5 لاعبين أو أكثر، 3 ألعاب أو أكثر)
    {
      id: 'fall',
      label: 'بدا أسد وخلص قطو',
      desc: 'طاح 3 مراكز أو أكثر عن أحسن مركز له',
      icon: 'leaf', tone: 'oops', minPlayers: 5, minGames: 3,
      need: [{ stat: 'drop', gte: 3 }, { stat: 'rank', gte: 4 }],
    },
    // صفر في نص ألعابه أو أكثر (لازم 3 لاعبين أو أكثر، 2 ألعاب أو أكثر)
    {
      id: 'guest',
      label: 'ضيف شرف',
      desc: 'ما جاب ولا نقطة في نص ألعابه أو أكثر',
      icon: 'ghost', tone: 'oops', minPlayers: 3, minGames: 2,
      need: [{ stat: 'zeroPct', gte: 50 }],
    },
    // ثاني مرتين أو أكثر وما فاز ولا مرة (لازم 4 لاعبين أو أكثر، 3 ألعاب أو أكثر)
    {
      id: 'second',
      label: 'دايم الثاني',
      desc: 'طلع الثاني مرتين أو أكثر وما فاز بولا لعبة',
      icon: 'hourglass', tone: 'oops', minPlayers: 4, minGames: 3,
      need: [{ stat: 'seconds', gte: 2 }, { stat: 'gameWins', eq: 0 }],
    },
  ],
};
