/**
 * ════════════════════════════════════════════════════════════════
 *  titles.config.js — كل ألقاب «جلسة» في ملف واحد
 * ════════════════════════════════════════════════════════════════
 *  القسم 1: الألقاب العامة (نفسها في كل الألعاب)
 *  القسم 2: ألقاب كل لعبة (العامة اللي تطلع فيها + الخاصة فيها)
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

  /* ════════════ القسم 2: ألقاب كل لعبة ════════════ */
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
    },
  },
};
