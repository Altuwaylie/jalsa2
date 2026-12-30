/* icons.js — مكتبة أيقونات SVG مصممة داخليا + أفاتارات متجهة + شارات الألقاب.
   ممنوع استخدام رموز الكيبورد أو الحروف كأيقونات في أي مكان: استخدم Jalsa.icon(name). */
(function () {
  const J = window.Jalsa;
  const NS = 'http://www.w3.org/2000/svg';

  /* كل أيقونة: محتوى SVG داخلي على شبكة 24×24 بخط stroke (يرث currentColor). fill:true = ممتلئة */
  const I = {
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    'check-circle': '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    'x-circle': '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
    hourglass: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>',
    users: '<circle cx="9" cy="8" r="3.3"/><path d="M3 20c0-3.4 2.7-6 6-6s6 2.6 6 6"/><circle cx="17.2" cy="9" r="2.5"/><path d="M16.2 14.2c2.8.3 4.8 2.5 4.8 5.8"/>',
    pause: '<path d="M8 5v14M16 5v14" stroke-width="3.4"/>',
    play: '<path d="M8 5.5l11 6.5-11 6.5z" fill="currentColor"/>',
    skip: '<path d="M5 5.5l9 6.5-9 6.5z" fill="currentColor"/><path d="M18 5v14"/>',
    exit: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
    shuffle: '<path d="M3 7h3.5c5 0 6 10 11 10H21M3 17h3.5c1.8 0 3-1 4-2.4M14.2 9C15 7.9 16 7 17.5 7H21M18 4l3 3-3 3M18 14l3 3-3 3"/>',
    lock: '<rect x="5" y="11" width="14" height="9.5" rx="2.5"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    unlock: '<rect x="5" y="11" width="14" height="9.5" rx="2.5"/><path d="M8 11V8a4 4 0 017.5-1.9"/>',
    pencil: '<path d="M4 20l1-4.2L16.4 4.4a1.8 1.8 0 012.5 0l.7.7a1.8 1.8 0 010 2.5L8.2 19z"/><path d="M14.5 6.3l3.2 3.2"/>',
    link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6.5A2.5 2.5 0 0013.5 4h-7A2.5 2.5 0 004 6.5v7A2.5 2.5 0 006.5 16H8"/>',
    tv: '<rect x="3" y="5" width="18" height="12" rx="2.5"/><path d="M8 21h8M12 17v4"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.6 10.8c.6.5 1.1 1.2 1.1 2.2h5c0-1 .5-1.7 1.1-2.2A6 6 0 0012 3z"/>',
    ballot: '<rect x="4" y="9" width="16" height="11" rx="2.5"/><path d="M8 9V5.5h8V9M9 14.5l2 2 4-4"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 01-8 0zM8 6H5a3 3 0 003.4 4M16 6h3a3 3 0 01-3.4 4M12 13v4M8.5 20h7M10 17h4"/>',
    volume: '<path d="M4 10v4h3.5L13 18V6L7.5 10zM16 9a4.2 4.2 0 010 6M18.6 6.5a8 8 0 010 11"/>',
    'volume-off': '<path d="M4 10v4h3.5L13 18V6L7.5 10zM17 9.5l4.5 5M21.5 9.5l-4.5 5"/>',
    eye: '<path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    sparkles: '<path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.1"/>',
    alert: '<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.4v.1"/>',
    send: '<path d="M21 3L10 14M21 3l-6.5 18-4-7.5L3 9.5z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/>',
    wifi: '<path d="M3 9.5a13 13 0 0118 0M6 13a8.5 8.5 0 0112 0M9.2 16.4a4 4 0 015.6 0M12 20v.1"/>',
    dot: '<circle cx="12" cy="12" r="4" fill="currentColor"/>',
    'mic-off': '<path d="M15 9.5V6a3 3 0 00-5.8-1M9 9.5V11a3 3 0 004.6 2.5M5.5 11.5a6.5 6.5 0 0010.6 5M18.5 11.5a6.5 6.5 0 01-.4 2.200M12 18v3M4 3.500l16 17"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0013 0M12 18v3"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"/>',
    /* شعار المنصة: ثلاثة مقاعد حول الجلسة */
    jalsa: '<circle cx="12" cy="7" r="3.2"/><circle cx="6" cy="16.5" r="3.2"/><circle cx="18" cy="16.5" r="3.2"/><path d="M9 11.5l-1.5 2M15 11.5l1.5 2M9.4 18.5h5.2" opacity=".6"/>',

    /* أيقونات الألعاب */
    tiles: '<rect x="3.5" y="4" width="7" height="7" rx="2"/><rect x="13.5" y="4" width="7" height="7" rx="2"/><rect x="3.5" y="14" width="7" height="7" rx="2"/><path d="M14 17.5h6.5M17.2 14.3v6.4" opacity=".6"/>',
    quill: '<path d="M20 4c-8 0-13 4.5-13 11v2.5M20 4c0 7.5-4.5 11.5-11.5 11.5M7 17.5l-3 3M12 12.5l-3 3"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/><path d="M8 10.5a2.5 2.5 0 012.5-2.5" opacity=".6"/>',

    /* أيقونات الألقاب */
    flame: '<path d="M12 3c.8 3.2 5 5.3 5 10a5 5 0 01-10 0c0-2.1 1-3.4 2.2-4.4.1 1.8.9 2.9 1.9 3.3C10.6 8.6 10.9 5.8 12 3z"/>',
    bolt: '<path d="M13.5 2.5L5 13.5h6l-1 8 8.5-11.5h-6z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
    paw: '<path d="M12 12.5c3 0 5.2 3 5.2 5.2 0 1.8-1.6 2.3-3.2 2-.7-.2-1.3-.4-2-.4s-1.3.2-2 .4c-1.6.3-3.2-.2-3.2-2 0-2.2 2.2-5.2 5.2-5.2z"/><circle cx="5.7" cy="10.5" r="1.8"/><circle cx="9.6" cy="6.3" r="1.8"/><circle cx="14.4" cy="6.3" r="1.8"/><circle cx="18.3" cy="10.5" r="1.8"/>',
    gasp: '<circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r=".9" fill="currentColor"/><circle cx="15" cy="10" r=".9" fill="currentColor"/><ellipse cx="12" cy="16" rx="2.1" ry="2.6"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.8 8.2l-2.1 5.5-5.5 2.1 2.1-5.5z"/>',

    /* رموز الأفاتار */
    crown: '<path d="M3.5 8l4.6 4L12 5l3.9 7 4.6-4-2 11H5.5z"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 119.5 4a7 7 0 0010.5 10.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>',
    rocket: '<path d="M12 2.5c3.2 2 5 5.8 5 9.8l-2.2 3.2H9.2L7 12.3c0-4 1.8-7.800 5-9.800z"/><circle cx="12" cy="9.5" r="1.7"/><path d="M9 15.5l-3 3M15 15.5l3 3M10.5 18.5l1.500 3 1.500-3"/>',
    diamond: '<path d="M12 3l8 7.5L12 21 4 10.500z"/><path d="M4 10.500h16M9 10.500l3 10.500 3-10.500M9 10.500L12 3l3 7.500"/>',
    leaf: '<path d="M5 19C5 10.500 10 5 20 4c0 10-5.500 15-15 15z"/><path d="M5 19c3.500-4.500 7-7.500 11-10.500"/>',
    wave: '<path d="M2.500 9c2.300-3 4.700-3 7 0s4.700 3 7 0 3.300-2.500 5-1.500M2.500 16c2.300-3 4.700-3 7 0s4.700 3 7 0 3.300-2.500 5-1.500"/>',
    mountain: '<path d="M2.500 20l6.500-11.500 4 6 3-4 5.500 9.500z"/>',
    planet: '<circle cx="12" cy="12" r="5.500"/><ellipse cx="12" cy="12" rx="10" ry="3.700" transform="rotate(-24 12 12)"/>',
    heart: '<path d="M12 20s-8-4.800-8-11a4.500 4.500 0 018-2.700A4.500 4.500 0 0120 9c0 6.200-8 11-8 11z"/>',
    shield: '<path d="M12 3l8 3v6c0 4.800-3.400 7.900-8 9-4.600-1.100-8-4.200-8-9V6z"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l2 2"/>',
    bell: '<path d="M6 17v-6a6 6 0 0112 0v6l2 2H4zM10 21h4"/>',
    /* الفرق: شكل بعدد زوايا مختلف لكل فريق */
    'team-1': '<circle cx="12" cy="12" r="8.500"/><path d="M12 8v8"/>',
    'team-2': '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M10 8v8M14 8v8"/>',
    'team-3': '<path d="M12 2.500l10 18H2z"/><path d="M9 14v4M12 12v6M15 14v4"/>',
    'team-4': '<path d="M12 2l10 10-10 10L2 12z"/><path d="M8 10v4M10.700 9v6M13.300 9v6M16 10v4"/>',

    /* التوجيه والانضمام */
    hand: '<path d="M8 12V5.500a1.500 1.500 0 013 0V11m0-6.500a1.500 1.500 0 013 0V11m0-4.500a1.500 1.500 0 013 0V14c0 4-2.200 7-6 7-3.200 0-4.600-1.600-6.200-4.600L3.400 13.300c-.8-1.500 1.200-2.700 2.300-1.300L8 14.500"/>',
    qr: '<rect x="3.500" y="3.500" width="7" height="7" rx="1"/><rect x="13.500" y="3.500" width="7" height="7" rx="1"/><rect x="3.500" y="13.500" width="7" height="7" rx="1"/><path d="M14 14h2.500v2.500M20.500 14v2.500M14 20.500h2.500M20.500 19.500v1M7 7v.1M17 7v.1M7 17v.1"/>',
    refresh: '<path d="M20 11a8 8 0 10-2 6.300M20 4.500V11h-6.500"/>',
    door: '<path d="M5 21V4.500L14 3v18M14 5h5v16M3 21h18M10.700 12v.1"/>',

    /* الإنجازات */
    medal: '<circle cx="12" cy="15" r="5.500"/><path d="M8.500 10.500L5 3h5l2 4.500L14 3h5l-3.500 7.500M12 12.800v4.400"/>',
    magnet: '<path d="M5 4v8a7 7 0 0014 0V4h-4.500v8a2.500 2.500 0 01-5 0V4zM5 8h4.500M14.500 8H19"/>',
    book: '<path d="M12 6c-2-1.600-5-2-8.500-2v14.500c3.500 0 6.500.4 8.500 2 2-1.600 5-2 8.500-2V4C17 4 14 4.400 12 6zM12 6v14.500"/>',
    ghost: '<path d="M5 21V11a7 7 0 0114 0v10l-2.300-2-2.400 2-2.300-2-2.300 2-2.400-2z"/><path d="M9.500 11v.6M14.500 11v.6"/>',
    megaphone: '<path d="M4 10v4h3l9 4.500v-13L7 10zM7.500 14l1.500 6h2.500l-1.300-5M19 9.500a4 4 0 010 5"/>',
    dice: '<rect x="4" y="4" width="16" height="16" rx="3.500"/><path d="M8.500 8.500v.1M15.500 15.500v.1M12 12v.1M15.500 8.500v.1M8.500 15.500v.1" stroke-width="2.600"/>',
    bomb: '<circle cx="10.500" cy="14.500" r="6.500"/><path d="M15 10l2-2 1.500 1.500M17.800 8.700c1-1.500 1-3 3-3.200M7.500 14.500a3 3 0 013-3"/>',
    feather: '<path d="M20 4c-8 0-14 5-14 12v3M20 4c0 7-5 12-12 12M6 19l5-5"/>',
  };

  /** أيقونة SVG: Jalsa.icon('check', 22) */
  J.icon = (name, size, cls) => {
    const el = document.createElementNS(NS, 'svg');
    el.setAttribute('viewBox', '0 0 24 24');
    el.setAttribute('class', 'ic' + (cls ? ' ' + cls : ''));
    el.setAttribute('aria-hidden', 'true');
    if (size) { el.style.width = typeof size === 'number' ? size + 'px' : size; el.style.height = el.style.width; }
    el.innerHTML = I[name] || I.dot;    // محتوى ثابت من هذا الملف فقط (لا بيانات مستخدم)
    return el;
  };
  J.hasIcon = (n) => !!I[n];

  /* ───────── رمز اللاعب: يتولد برمجيا من «شكل.لون» + أول حرف من الاسم (بدون إيموجي، فيطلع نفسه على كل جهاز) ───────── */
  const L = 'fill="none" stroke="currentColor" stroke-width="3" opacity=".5"', F = 'fill="currentColor" opacity=".24"';
  const SHAPES = {
    diamond: `<path d="M32 3l29 29-29 29L3 32z" ${F}/><path d="M32 12l20 20-20 20-20-20z" ${L}/>`,
    arch: `<path d="M12 64V32a20 20 0 0140 0v32z" ${F}/><path d="M5 64V31a27 27 0 0154 0v33" ${L}/>`,
    triangles: `<path d="M0 64l10.700-18 10.600 18 10.700-18 10.700 18 10.600-18L64 64z" ${F}/><path d="M0 18L10.700 0l10.600 18L32 0l10.700 18L53.300 0 64 18" ${L}/>`,
    rings: `<circle cx="32" cy="32" r="29" ${L}/><circle cx="32" cy="32" r="22" ${F}/>`,
    bars: `<path d="M0 6h64v7H0zM0 51h64v7H0z" ${F}/><path d="M0 19h64M0 45h64" ${L} stroke-dasharray="6 5"/>`,
    petals: `<path d="M32 0c14 10 14 22 0 32C18 22 18 10 32 0zM32 64c14-10 14-22 0-32-14 10-14 22 0 32zM0 32c10-14 22-14 32 0-10 14-22 14-32 0zM64 32c-10-14-22-14-32 0 10 14 22 14 32 0z" ${F}/>`,
    corner: `<path d="M0 0h40L0 40zM64 64H24l40-40z" ${F}/><path d="M50 0L0 50M64 14L14 64" ${L}/>`,
    dots: [8, 24, 40, 56].map((x) => [8, 24, 40, 56].map((y) => `<circle cx="${x}" cy="${y}" r="4" ${F}/>`).join('')).join(''),
  };
  const hash = (s) => { let x = 7; for (const ch of String(s)) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return x; };
  const letterOf = (name) => ([...String(name || '')].find((c) => /[\p{L}\p{N}]/u.test(c)) || '؟').toUpperCase();
  /** p: { avatar: 'diamond.3', name } */
  J.avatarArt = (p) => {
    const [shape, color] = String(p.avatar || '').split('.');
    const n = color !== undefined ? Number(color) : hash(p.id || p.name) % 12;
    const d = document.createElement('div');
    d.className = 'avatar-art';
    d.style.setProperty('--av', `var(--av-${n % 12})`);
    const el = document.createElementNS(NS, 'svg');
    el.setAttribute('viewBox', '0 0 64 64'); el.setAttribute('aria-hidden', 'true');
    el.innerHTML = SHAPES[shape] || SHAPES.rings;                 // محتوى ثابت من هذا الملف
    const t = document.createElement('b');
    t.textContent = letterOf(p.name);                             // حرف الاسم كنص عادي
    d.append(el, t);
    return d;
  };
})();
