/**
 * ════════════════════════════════════════════════════════════════
 *  theme.config.js — هوية «جلسة»: بيج دافي مستوحى من نقوش السدو والعمارة النجدية
 * ════════════════════════════════════════════════════════════════
 *  المصدر الوحيد للألوان والخطوط والمقاسات. الخادم يحوله إلى متغيرات CSS على المسار /theme.css،
 *  و public/css/globals.css يبني كل المكونات عليها فقط.
 *
 *  قواعد لأي لعبة (حالية أو جديدة):
 *   1) لا ألوان HEX داخل ملفات الألعاب — استخدم var(--c-...) أو var(--team-N).
 *   2) الأيقونات من Jalsa.icon(name) (SVG) فقط، لا إيموجي ولا رموز كيبورد.
 *   3) المكونات الجاهزة: .btn .card .badge .chip-title .avatar .tile .opt .coach
 *   4) أي لون نص فوق البيج لازم تباينه 4.5:1 أو أعلى (يفحصه test/redesign.test.js).
 *
 *  يعمل الملف في Node وفي المتصفح (UMD).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.JalsaTheme = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const theme = {
    brand: { name: 'جلسة', tagline: 'ألعاب الجلسات الجماعية' },

    colors: {
      // الخلفيات والأسطح
      bg: '#EBDCC1',            // رملي — خلفية الصفحة
      bgSoft: '#F4E9D6',        // رملي فاتح — المساحات الغائرة والحقول
      surface: '#FFFAF0',       // عاجي — البطاقات
      surfaceRaised: '#FFFFFF', // أبيض — أعلى سطح (الباركود والحقول)
      border: '#D5BE97',        // حدود
      edge: '#C2A675',          // حافة سفلية تعطي البطاقات سماكة
      // النصوص
      text: '#2C1C10',          // بني غامق
      textMuted: '#6A5139',     // بني متوسط
      textInverse: '#FFF9EC',   // نص فوق الألوان الغامقة
      // الألوان الأساسية
      primary: '#0F5B4B',       // أخضر نخلي — الإجراء الرئيسي
      primaryHover: '#13705C',
      primaryEdge: '#083A30',
      gold: '#F0B63A',          // زعفراني — تعبئة للتوجيه والتمييز (نصه غامق دائما)
      goldEdge: '#BF861A',
      accent: '#1F5F8B',        // نيلي
      violet: '#64418F',
      pink: '#A32B5C',
      info: '#1F5F8B',
      // الحالات
      success: '#2F6B1F',
      warning: '#875000',
      danger: '#B0232F',
      dangerEdge: '#74121B',
    },

    /* ألوان الفرق (بالترتيب) + لون «بدون فرق» */
    teamColors: ['#B03A22', '#1C5C9C', '#855400', '#67399A'],
    soloTeamColor: '#0F5B4B',

    /* خلفيات رموز اللاعبين المولدة تلقائيا (الحرف فوقها بلون textInverse) */
    avatarColors: ['#B03A22', '#1C5C9C', '#0F6B57', '#67399A', '#855400', '#A32B5C', '#2F6B1F', '#3C4A6B', '#8A3B12', '#0B6470', '#7A2E46', '#5A4A1E'],

    fonts: {
      ui: "'IBM Plex Sans Arabic','Noto Sans Arabic','Segoe UI',Tahoma,'Geeza Pro','Arabic UI Text',system-ui,sans-serif",
      scribe: "'Noto Naskh Arabic','Amiri','Scheherazade New','Traditional Arabic','Geeza Pro',serif",
      googleFontsUrl:
        'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap',
    },

    fontSizes: {
      xs: '13px', sm: '15px', md: '17px', lg: '20px', xl: '28px', xxl: '40px',
      hero: 'clamp(40px, 5.4vw, 96px)',    // عناوين الشاشة الكبيرة
      tv: 'clamp(20px, 2.1vw, 40px)',      // نص الشاشة الكبيرة
    },

    radii: { sm: '8px', md: '14px', lg: '20px', xl: '28px', pill: '999px' },
    spacing: { xs: '4px', sm: '8px', md: '14px', lg: '22px', xl: '34px' },
    shadows: {
      card: '0 3px 0 #C2A675, 0 14px 26px -14px rgba(92,62,24,.45)',
      lift: '0 4px 0 #C2A675, 0 24px 44px -14px rgba(92,62,24,.55)',
      soft: '0 2px 0 #D5BE97',
    },
    motion: { fast: '120ms', base: '240ms', slow: '520ms', easing: 'cubic-bezier(.2,.8,.2,1)', spring: 'cubic-bezier(.34,1.4,.64,1)' },

    components: {
      button: {
        weight: 700,
        radius: 'md',
        sizes: {
          sm: { height: '44px', padX: '16px', font: '15px' },
          md: { height: '52px', padX: '24px', font: '17px' },
          lg: { height: '64px', padX: '30px', font: '21px' },
        },
      },
      card: { padding: '22px', radius: 'lg' },
      badge: { height: '32px', padX: '12px', font: '14px', radius: 'pill' },
      tile: { size: '60px', sizeTv: 'clamp(60px, 7vw, 120px)', radius: 'md' },
      avatar: { sm: '38px', md: '54px', lg: '88px' },
      icon: { sm: '16px', md: '22px', lg: '32px', xl: '56px' },
    },
  };

  const kebab = (s) => s.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());

  /** يحول الإعدادات إلى :root{ --c-primary:...; } */
  function toCss() {
    const v = [];
    const each = (o, pre) => { for (const [k, val] of Object.entries(o)) v.push(`--${pre}-${kebab(k)}:${val}`); };
    each(theme.colors, 'c');
    theme.teamColors.forEach((c, i) => v.push(`--team-${i + 1}:${c}`));
    v.push(`--team-0:${theme.soloTeamColor}`);
    theme.avatarColors.forEach((c, i) => v.push(`--av-${i}:${c}`));
    each(theme.fontSizes, 'fs'); each(theme.radii, 'r'); each(theme.spacing, 'sp'); each(theme.shadows, 'sh'); each(theme.motion, 'm');
    v.push(`--font-ui:${theme.fonts.ui}`, `--font-scribe:${theme.fonts.scribe}`);
    const { button: b, card: c, badge: g, tile: t, avatar, icon } = theme.components;
    v.push(`--btn-weight:${b.weight}`, `--btn-radius:var(--r-${b.radius})`);
    for (const [s, o] of Object.entries(b.sizes)) v.push(`--btn-${s}-h:${o.height}`, `--btn-${s}-px:${o.padX}`, `--btn-${s}-fs:${o.font}`);
    v.push(`--card-pad:${c.padding}`, `--card-radius:var(--r-${c.radius})`);
    v.push(`--badge-h:${g.height}`, `--badge-px:${g.padX}`, `--badge-fs:${g.font}`, `--badge-radius:var(--r-${g.radius})`);
    v.push(`--tile-size:${t.size}`, `--tile-size-tv:${t.sizeTv}`, `--tile-radius:var(--r-${t.radius})`);
    each(avatar, 'avatar'); each(icon, 'icon');
    return `:root{\n  ${v.join(';\n  ')};\n}\n`;
  }

  return Object.assign({}, theme, { toCss });
});
