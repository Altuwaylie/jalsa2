/* titles.js — الألقاب الثابتة (وسام اللاعب وصفحة تقدمه) وعرض الألقاب المميزة آخر كل لعبة */
(function () {
  const J = window.Jalsa;
  const h = J.h;
  const ui = J.ui;
  const NS = 'http://www.w3.org/2000/svg';
  const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* ───────── سجل الجهاز ───────── */
  const KEY = 'jalsa.career';
  const enc = (o) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const dec = (t) => JSON.parse(atob(t.replace(/-/g, '+').replace(/_/g, '/')));
  const read = (f) => { try { const c = f(); return c && c.s && c.e ? c : null; } catch (e) { return null; } };
  /** نفس قاعدة الخادم: الأكبر يفوز، فما ينحسب شي مرتين */
  const merge = (a, b) => {
    if (!a || !b) return a || b;
    const s = { ...a.s };
    for (const k in b.s) s[k] = Math.max(s[k] || 0, b.s[k]);
    return { s, e: { ...b.e, ...a.e }, cur: ((b.s.games || 0) > (a.s.games || 0) ? b : a).cur, day: Math.max(a.day || 0, b.day || 0) };
  };
  const career = (J.career = {
    get() {
      return merge(read(() => JSON.parse(localStorage.getItem(KEY))), read(() => { const m = document.cookie.match(/(?:^|; )jalsa\.c=([^;]+)/); return m && dec(m[1]); })) || { s: {}, e: {}, cur: 0, day: 0 };
    },
    save(c) {
      const all = merge(c, career.get());
      try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { /* التخزين مقفل: الكوكي تكفي */ }
      if (all.s.games) fetch('/api/keep', { method: 'POST', body: enc(all) }).catch(() => {});
      return all;
    },
  });
  const def = (id) => (J.cfg.career || []).find((d) => d.id === id);
  const value = (c, stat) => (stat === 'eachWin' ? Math.min(...J.cfg.games.map((g) => c.s[g.id + '.wins'] || 0)) : c.s[stat] || 0);
  /** أبعد شرط عن الهدف هو اللي يحدد التقدم */
  const progress = (c, d) => d.need.map((n) => { const v = Math.min(value(c, n.stat), n.gte); return { v, of: n.gte, r: v / n.gte }; }).sort((a, b) => a.r - b.r)[0];

  /* ───────── الوسام: نجمة ثمانية بإطار ذهبي ───────── */
  const star = (R, r) => Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8 - Math.PI / 2, q = i % 2 ? r : R; return `${(50 + q * Math.cos(a)).toFixed(1)},${(50 + q * Math.sin(a)).toFixed(1)}`; }).join(' ');
  const OUT = star(49, 38), IN = star(41, 32);
  J.emblem = (id, cls) => {
    const d = typeof id === 'string' ? def(id) : id;
    if (!d) return null;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `<polygon class="em-rim" points="${OUT}"/><polygon class="em-in" points="${IN}"/><circle class="em-ring" cx="50" cy="50" r="28"/>`;
    return h('span', { class: `emblem emblem--${d.tier}${cls ? ' ' + cls : ''}`, title: `${d.label}: ${d.desc}`, role: 'img', 'aria-label': 'لقب ثابت: ' + d.label }, svg, J.icon(d.icon));
  };
  /** أوسمة اللاعب جنب اسمه (الأقوى أول) */
  J.emblems = (p, max = 3) => {
    const ids = (p && p.career) || [];
    if (!ids.length) return null;
    return h('span', { class: 'emblems' }, ids.slice(0, max).map((id) => J.emblem(id)), ids.length > max ? h('span', { class: 'emblem-more', title: ids.slice(max).map((id) => (def(id) || {}).label).join('، ') }, '+' + (ids.length - max)) : null);
  };

  /* ───────── صفحة «ألقابي الثابتة» ───────── */
  ui.careerButton = () => {
    const n = Object.keys(career.get().e).length;
    return h('button', { type: 'button', class: 'btn btn--sm career-btn', 'aria-label': 'ألقابي الثابتة', onclick: ui.careerSheet }, J.icon('medal'), h('span', null, 'ألقابي الثابتة'), n ? h('b', { class: 'n' }, n) : null);
  };
  ui.careerSheet = async () => {
    if (J.$('.career')) return;
    if (!J.cfg) { try { J.cfg = await fetch('/api/cfg').then((r) => r.json()); } catch (e) { return J.toast('ما قدرنا نفتحها، جرب مرة ثانية', 'warn'); } }
    const c = career.get();
    const rows = J.cfg.career.map((d, i) => ({ d, i, has: !!c.e[d.id], p: progress(c, d) })).sort((a, b) => b.has - a.has || (a.has ? a.i - b.i : b.p.r - a.p.r || a.i - b.i));
    const got = rows.filter((r) => r.has).length;
    const stat = (v, t) => h('div', null, h('b', null, v || 0), h('span', null, t));
    const close = () => { box.remove(); document.removeEventListener('keydown', key); };
    const key = (e) => { if (e.key === 'Escape') close(); };
    const x = h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'اقفل', onclick: close }, J.icon('x'));
    const box = h('div', { class: 'overlay career', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'ألقابي الثابتة', onclick: (e) => e.target === box && close() },
      h('div', { class: 'card career-card' },
        h('div', { class: 'career-top' }, h('div', { class: 'grow' }, h('div', { class: 'h2' }, 'ألقابي الثابتة'), h('div', { class: 'muted' }, `معك ${got} من ${rows.length}. تبقى معك في كل جلسة`)), x),
        h('div', { class: 'career-list' },
          h('div', { class: 'career-stats' }, stat(c.s.games, 'ألعاب كملتها'), stat(c.s.wins, 'مرات طلعت الأول'), stat(c.s.streak, 'أطول سلسلة فوز')),
          rows.map(({ d, has, p }) => h('div', { class: 'career-row' + (has ? ' has' : '') },
            J.emblem(d, has ? '' : 'emblem--off'),
            h('div', { class: 'grow' }, h('b', { class: 'career-name' }, d.label), d.game ? h('span', { class: 'career-game' }, d.game) : null, h('div', { class: 'career-desc' }, d.desc),
              has ? h('div', { class: 'career-done' }, J.icon('check-circle'), 'صار لك') : h('div', { class: 'career-prog' }, h('div', { class: 'career-bar', role: 'progressbar', 'aria-valuenow': p.v, 'aria-valuemin': 0, 'aria-valuemax': p.of }, h('i', { style: `width:${(p.r * 100).toFixed(1)}%` })), h('span', null, `${p.v} من ${p.of}`), h('b', null, `باقي ${p.of - p.v}`))))),
          h('p', { class: 'career-note' }, `تنحسب لك كل لعبة خلصت وفيها ${J.cfg.careerMin} لاعبين أو أكثر. وهي محفوظة في متصفح هذا الجهاز، فلو مسحت بيانات المتصفح أو دخلت من جهاز ثاني تبدا من جديد.`))));
    document.body.append(box); document.addEventListener('keydown', key); x.focus();
  };

  /* ───────── شاشة النهاية: الترتيب، ثم كل لقب مميز يطلع كبير ويطير لاسم صاحبه ───────── */
  const LEAD = 2400, SHOW = { special: 6000, career: 8500 }, FLY = 750;
  /** جدول العرض محسوب من وقت الخادم، فالكل يشوف نفس اللحظة، واللي يحدث الصفحة ما يعيده من أول */
  const plan = (fin) => {
    let t = fin.at + LEAD + (fin.podium || 0);                  // جولة الألعاب: بعد ما تخلص منصة التتويج
    return [...(fin.specials || []).map((x) => ({ ...x, kind: 'special' })), ...(fin.career || []).map((x) => ({ ...x, kind: 'career' }))].map((x, i) => {
      const s = { ...x, i, from: t, land: t + SHOW[x.kind] - 500 };
      t += SHOW[x.kind];
      return s;
    });
  };
  ui.finalBoard = (fin, mine) => {
    const steps = plan(fin), titles = ui.titlesByPlayer(fin.titles), teams = J.state.room.teams;
    const cells = fin.cells || [], list = J.state.room.players.filter((p) => fin.playerPoints[p.id] !== undefined).sort((a, b) => fin.playerPoints[b.id] - fin.playerPoints[a.id]);
    let rank = 0, last = null;
    return h('ol', { class: 'rank' + (list.length > (cells.length ? 4 : 6) ? ' rank--many' : ''), vars: { '--rows': Math.ceil(list.length / 2) } }, list.map((p, i) => {
      const pts = fin.playerPoints[p.id], t = J.team(p.teamId);
      if (pts !== last) { rank += 1; last = pts; }               // بدون فجوات: 1، 2، 2، 3
      const old = { ...p, career: (p.career || []).filter((id) => !steps.some((s) => s.kind === 'career' && s.id === id && s.pids.includes(p.id) && J.now() < s.land)) };
      const chips = [...(titles[p.id] || []).map((id) => J.titleChip(id)), ...steps.filter((s) => s.kind === 'special' && s.pids.includes(p.id)).map((s) => {
        const el = J.achChip(s.key);
        if (el && J.now() < s.land) { el.classList.add('wait'); el.dataset.step = s.i; }
        return el;
      })];
      return h('li', { class: `fin-row${rank === 1 && pts > 0 ? ' first' : ''}${mine === p.id ? ' me' : ''}`, 'data-pid': p.id, vars: { '--tc': J.teamColor(p.teamId), '--d': Math.min(i, 9) * 90 + 'ms' } },
        h('b', { class: 'rank-n' }, rank), J.avatar(old, 'sm', true),
        h('div', { class: 'grow rank-who' }, h('div', { class: 'rank-name' }, h('span', { class: 'nm' }, p.name), h('span', { class: 'rank-em' }, J.emblems(old)), !fin.solo && teams.length > 1 && t ? h('span', { class: 'rank-team' }, t.name) : null), h('span', { class: 'titles' }, chips),
          cells.length ? h('span', { class: 'rank-cells' }, cells.map((c) => h('span', { title: c.name }, J.icon(c.icon), c.points[p.id] === undefined ? '–' : c.points[p.id]))) : null),
        fin.gain && fin.gain[p.id] ? h('span', { class: 'rank-gain' }, '+' + fin.gain[p.id]) : null,
        J.cfg.display.showPointsOnReveal ? h('b', { class: 'rank-pts' }, pts) : null);
    }));
  };

  /* ───────── «ننشر لقبك في ديسكورد؟»: سؤال يطلع مع اللقب في جهاز صاحبه بس.
     ما ينتشر شي بدون موافقته، والبوت هو اللي ينشر، فما يحتاج حساب ديسكورد.
     لو بدت لعبة قبل ما يرد، ينتظره السؤال لين تخلص ───────── */
  ui.boastAsk = () => {
    const KEY_ASK = 'jalsa.asked', queue = [];                 // [{ key, id, label, at }]
    const asked = new Set((() => { try { return JSON.parse(sessionStorage.getItem(KEY_ASK)) || []; } catch (e) { return []; } })());
    let free = false, timer = null, up = null;
    const drop = () => { if (up) { up.el.remove(); up = null; } };
    const answer = (x, yes) => {
      queue.splice(queue.indexOf(x), 1); asked.add(x.key);
      try { sessionStorage.setItem(KEY_ASK, JSON.stringify([...asked])); } catch (e) { /* عادي */ }
      J.sfx.play('tap'); if (yes) J.send({ t: 'p:boast', id: x.id });
      drop(); paint();
    };
    const paint = () => {
      clearTimeout(timer);
      if (!free || !queue.length) return drop();
      const x = queue[0], wait = x.at - J.now();
      if (wait > 0) { drop(); timer = setTimeout(paint, wait + 30); return; }
      if (up && up.x === x) return;
      drop();
      const el = h('div', { class: 'card stack-sm boast-ask', role: 'dialog', 'aria-label': 'نشر اللقب في ديسكورد' },
        h('div', { class: 'h2 center' }, 'ننشر لقبك في ديسكورد؟'), h('div', { class: 'muted center' }, `ينزل اسمك ولقب «${x.label}» عند جلسة، وما تحتاج حساب`),
        h('div', { class: 'boast-btns' }, h('button', { type: 'button', class: 'btn btn--primary', onclick: () => answer(x, true) }, J.icon('check'), 'إيه، انشروه'),
          h('button', { type: 'button', class: 'btn btn--ghost', onclick: () => answer(x, false) }, 'لا')));
      up = { x, el }; document.body.append(el);
    };
    return { sync(state, me) {
      const g = state.game, t = state.room.tour;
      free = !!J.cfg.boast && (!g || g.stage === 'final');
      for (const fin of [g && g.stage === 'final' && g.final, t && t.stage === 'done' && t.final]) if (fin) {
        for (const s of plan(fin)) {
          const id = s.kind === 'career' ? s.id : s.key, key = fin.at + id, d = s.kind === 'career' ? def(id) : J.cfg.achievements[id];
          if (d && s.pids.includes(me) && !asked.has(key) && !queue.some((x) => x.key === key)) queue.push({ key, id, label: d.label, at: s.from + 1800 });
        }
      }
      paint();
    } };
  };

  /* ───────── غرفة الجلسة الصوتية: سطر صغير مرة وحدة، وبعد الدخول أو الإخفاء تصير أيقونة مايك فوق ───────── */
  const VK = 'jalsa.voice';
  let vHid = (() => { try { return sessionStorage.getItem(VK); } catch (e) { return null; } })();
  const vGo = (v, seat, cls, label, after) => h('a', { class: 'btn btn--primary ' + cls, href: seat ? seat.url : v.link, target: '_blank', rel: 'noopener', onclick: () => { ui.voiceHide(v.link); setTimeout(after, 300); } }, J.icon('mic'), label);
  ui.voiceHide = (link) => { vHid = link; try { sessionStorage.setItem(VK, link); } catch (e) { /* عادي */ } };
  ui.voiceHidden = (link) => vHid === link;
  ui.voiceBar = (v, seat, redraw) => h('div', { class: 'card voice-bar' }, h('b', { class: 'grow' }, 'لكم غرفة صوتية خاصة'), vGo(v, seat, 'btn--sm', 'ادخل', redraw),
    h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'اخف', onclick: () => { ui.voiceHide(v.link); redraw(); } }, J.icon('x')));
  /* زر المايك: مربوط = يكتم ويفك. مو مربوط، أو طلع من الغرفة = يفتح لوحة الدخول */
  ui.voiceButton = (seat, sheet, set) => {
    const on = seat && seat.linked && !seat.out, off = on && seat.mic !== 'open', busy = on && /ing$/.test(seat.mic), label = !on ? 'الغرفة الصوتية' : busy ? 'لحظة' : off ? 'افتح مايكك' : 'اكتم مايكك';
    return h('button', { type: 'button', class: 'icon-btn voice-btn' + (busy ? ' busy' : off ? ' off' : ''), title: label, 'aria-label': label, disabled: !!busy, onclick: () => { J.sfx.play('tap'); if (on) set(seat.mic === 'muted' || !!seat.hush); else sheet(); } }, J.icon(off ? 'mic-off' : 'mic'));
  };
  /** واحد في ديسكورد اختار «الهوست»: ينتظر موافقته. أو اختار اسم لاعب: نتأكد من صاحبه */
  ui.voiceAsk = (send) => {
    let el = null, last = '';
    return (list) => {
      const x = (list || [])[0], id = x ? x.id : ''; if (id === last) return; last = id; if (el) { el.remove(); el = null; } if (!x) return;
      const go = (yes) => () => { J.sfx.play('tap'); send({ id, yes }); };
      el = h('div', { class: 'card stack-sm boast-ask', role: 'dialog', 'aria-label': 'دخول الصوت' }, h('div', { class: 'h2 center' }, x.wait ? 'فيه طلب من ديسكورد' : 'هذا أنت في ديسكورد؟'), h('div', { class: 'muted center' }, x.wait ? `حساب «${x.who}» يبي يدخل الصوت باسم الهوست. هذا أنت؟` : `انربط صوتك بحساب «${x.who}»`),
        h('div', { class: 'boast-btns' }, h('button', { type: 'button', class: 'btn btn--primary', onclick: go(true) }, J.icon('check'), x.wait ? 'إيه، وافق' : 'إيه، أنا'), h('button', { type: 'button', class: 'btn btn--ghost', onclick: go(false) }, x.wait ? 'ارفض' : 'مو أنا')));
      document.body.append(el); J.sfx.play('pop');
    };
  };
  /** شريط ثابت فوق مع إطار أحمر حول الشاشة، يبقى ظاهر وهو ينزل ويلعب */
  ui.micStrip = (set) => {
    const el = h('div', { class: 'mic-strip hidden', role: 'status', 'aria-live': 'polite' }), frame = h('div', { class: 'mic-frame hidden' }); let last = '';
    document.body.append(frame);
    el.sync = (seat) => {
      const m = seat && seat.linked ? seat.mic : 'open', a = !!(seat && seat.hush), key = m + a; if (key === last) return; last = key;
      el.className = 'mic-strip ' + (m === 'open' ? 'hidden' : m); frame.className = 'mic-frame' + (m === 'muted' ? '' : ' hidden'); el.textContent = '';
      if (m === 'muting') el.append(J.icon('hourglass'), h('b', { class: 'grow' }, 'جاري الكتم، للحين يسمعونك'));
      if (m === 'opening') el.append(J.icon('hourglass'), h('b', { class: 'grow' }, 'جاري فتح مايكك، للحين ما يسمعونك'));
      if (m === 'muted') el.append(J.icon('mic-off'), h('b', { class: 'grow' }, a ? 'المايك مقفول تلقائي، محد يسمعك' : 'مايكك مقفول، محد يسمعك'), a ? '' : h('button', { type: 'button', class: 'btn btn--sm', onclick: () => set(true) }, 'افتحه'));
    };
    return el;
  };
  ui.voiceSheet = (v, seat, code, onClose, set) => {
    const out = () => { box.remove(); document.removeEventListener('keydown', key); }, key = (e) => { if (e.key === 'Escape') out(); };
    const box = h('div', { class: 'overlay', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'الغرفة الصوتية', onclick: (e) => e.target === box && out() },
      h('div', { class: 'card stack dialog voice' }, h('div', { class: 'h2' }, 'غرفتكم الصوتية في ديسكورد'), vGo(v, seat, 'btn--block', 'ادخل الغرفة الصوتية', out),
        seat && seat.linked && !seat.hush && !/ing$/.test(seat.mic) ? h('button', { type: 'button', class: 'btn btn--block', onclick: () => { out(); set(seat.mic === 'muted'); } }, J.icon(seat.mic === 'muted' ? 'mic' : 'mic-off'), seat.mic === 'muted' ? 'افتح مايكي' : 'اكتم مايكي') : null,
        v.help ? h('p', null, 'ما ظهرت لك؟ ', h('a', { href: v.help, target: '_blank', rel: 'noopener' }, 'افتح روم «صوت-جلستك»'), ' واضغط الزر الأخضر واكتب الرمز ', h('b', null, code), ' واختار اسمك') : null,
        h('div', { class: 'row' }, onClose ? h('button', { type: 'button', class: 'btn btn--danger grow', onclick: () => { out(); onClose(); } }, 'اقفل الغرفة') : null, h('button', { type: 'button', class: 'btn grow', onclick: out }, 'رجوع'))));
    document.body.append(box); document.addEventListener('keydown', key); box.querySelector('a').focus();
  };

  /* ───────── جولة الألعاب ───────── */
  const gameInfo = (id) => J.cfg.games.find((g) => g.id === id) || { name: '', icon: 'dice' };
  ui.gameInfo = gameInfo;
  /** شريط ألعاب الجولة: اللي خلصت، والحالية، والباقية */
  ui.tourStrip = (t) => h('ol', { class: 'tour-strip' }, t.games.map((id, i) => {
    const g = id && gameInfo(id), done = i < t.i || t.stage === 'done';           // اللي ما جا دورها ما يرسلها الخادم أصلا
    return h('li', { class: done ? 'done' : i === t.i ? 'now' : '', title: g ? g.name : 'مفاجأة' }, g ? [J.icon(g.icon), h('span', null, g.name)] : h('b', null, '؟'));
  }));
  /** ترتيب الجولة بين الألعاب، أو نتيجتها النهائية */
  ui.tour = (t, mine) => {
    const last = t.results[t.results.length - 1];
    if (t.stage !== 'done') {
      if (t.stage !== 'standing' && !t.played) return h('div', { class: 'stack tour' }, h('div', { class: 'win-banner center' }, J.icon('trophy'), 'جولة ألعاب'), ui.tourStrip(t));
      const box = h('div', { class: 'stack tour' }, h('div', { class: 'win-banner center' }, J.icon('trophy'), 'ترتيب الجولة'), ui.tourStrip(t),
        ui.finalBoard({ at: 0, titles: {}, playerPoints: t.points, solo: true, gain: last ? last.points : null }, mine),
        h('div', { class: 'tour-next' }, J.icon('sparkles'), h('b', null, t.i + 1 === t.games.length ? 'باقي لعبة وحدة، مفاجأة' : 'اللعبة الجاية مفاجأة')));
      if (t.stage === 'standing') ui.animateRanks(box, t);
      return box;
    }
    const top = Math.max(0, ...Object.values(t.final.playerPoints)), won = J.state.room.players.filter((p) => top && t.final.playerPoints[p.id] === top);
    return h('div', { class: 'stack tour' },
      h('div', { class: 'win-banner win-banner--cup center' }, J.icon('trophy'), won.length ? `${won.length > 1 ? 'تعادل على البطولة' : 'بطل الجولة'}: ${won.map((p) => p.name).join(' و')}` : 'خلصت الجولة'),
      ui.finalBoard({ ...t.final, solo: true, cells: t.results.map((r) => ({ ...gameInfo(r.gameId), points: r.points })) }, mine));
  };
  /** مفتاح إعادة الرسم: يتغير فقط لو تغير شي يطلع في الشاشة */
  ui.tourKey = (r) => 'tour:' + JSON.stringify([r.tour.stage, r.tour.i, r.tour.points, r.players.map((p) => [p.id, p.name, p.avatar])]);

  /* ───────── لوحة «انضم لفريق» ───────── */
  ui.pickBoard = (r, meId) => {
    const me = meId && r.players.find((p) => p.id === meId), free = r.players.filter((p) => !p.teamId);
    const person = (p) => h('span', { class: 'pick-man' + (p.id === meId ? ' me' : '') }, J.avatar(p, 'sm', true), h('b', null, p.name), J.emblems(p, 1));
    return h('div', { class: 'stack pick' },
      h('div', { class: 'pick-teams', vars: { '--n': r.teams.length } }, r.teams.map((t) => {
        const mine = me && me.teamId === t.id, locked = me && me.teamId && !mine && !r.pick.free;
        return h('div', { class: 'pick-team' + (mine ? ' mine' : ''), vars: { '--tc': t.color } },
          h('header', null, J.teamIcon(t), h('b', { class: 'grow' }, t.name), h('span', { class: 'count' }, r.players.filter((p) => p.teamId === t.id).length)),
          h('div', { class: 'pick-men' }, r.players.filter((p) => p.teamId === t.id).map(person)),
          me ? h('button', { type: 'button', class: 'btn btn--block' + (mine ? '' : ' btn--team'), disabled: mine || locked, onclick: () => { J.sfx.play('join'); J.send({ t: 'p:team', teamId: t.id }); } }, J.icon(mine ? 'check' : locked ? 'lock' : 'door'), mine ? 'أنت هنا' : locked ? 'مقفل' : me.teamId ? 'انقل هنا' : 'انضم') : null);
      })),
      free.length ? h('div', { class: 'pick-left' }, h('div', { class: 'pick-left-t' }, J.icon('hourglass'), `باقي ${free.length} ما اختاروا`), h('div', { class: 'pick-men' }, free.map(person))) : h('div', { class: 'pick-left ok' }, J.icon('check-circle'), 'الكل اختار فريقه'));
  };

  let live = null;
  const stop = () => { if (!live) return; live.timers.forEach(clearTimeout); if (live.el) live.el.remove(); document.querySelectorAll('.fly').forEach((x) => x.remove()); live = null; };
  const row = (pid) => J.$(`.fin-row[data-pid="${pid}"]`);
  function land(s) {
    for (const pid of s.pids) {
      const r = row(pid);
      if (!r) continue;
      if (s.kind === 'special') r.querySelectorAll(`[data-step="${s.i}"]`).forEach((c) => { c.classList.remove('wait'); c.classList.add('stuck'); });
      else { const box = J.$('.rank-em', r); box.textContent = ''; const e = J.emblems(J.player(pid)); if (e) box.append(e); box.classList.add('stuck'); }
      r.classList.remove('hit'); void r.offsetWidth; r.classList.add('hit');
    }
    dispatchEvent(new Event('resize'));                    // الشاشة الكبيرة تعيد قياس المساحة بعد ما زادت الشارات
    J.sfx.play('stick');
  }
  function reveal(s) {
    if (J.quiet) return;                                  // الهوست يلعب: العرض يطلع في لوحة اللعب
    if (live.el) live.el.remove();
    const d = s.kind === 'career' ? def(s.id) : J.cfg.achievements[s.key];
    if (!d) return;
    const people = s.pids.map(J.player);
    const names = people.length > 4 ? `${people.slice(0, 3).map((p) => p.name).join('، ')} و${people.length - 3} غيرهم` : people.map((p) => p.name).join('، ');
    const art = s.kind === 'career' ? J.emblem(d) : h('span', { class: 'show-ic' }, J.icon(d.icon));
    const el = live.el = h('div', { class: `show show--${s.kind === 'career' ? 'career' : d.tone}${d.tour ? ' show--cup' : ''}`, role: 'status' },
      h('div', { class: 'show-card' }, h('i', { class: 'show-rays' }), art,
        h('div', { class: 'show-kicker' }, s.kind === 'career' ? 'لقب ثابت جديد' : d.tour ? (d.tone === 'pro' ? 'لقب الجولة' : 'طقطقة الجولة') : d.tone === 'pro' ? 'لقب قوي' : 'لقب طقطقة'),
        h('div', { class: 'show-label' }, d.label), h('div', { class: 'show-desc' }, d.desc),
        h('div', { class: 'show-who' }, people.slice(0, 4).map((p) => J.avatar(p, 'sm', true)), h('b', null, names)),
        s.kind === 'career' ? h('div', { class: 'show-stay' }, 'يبقى معه في كل جلسة') : null));
    document.body.append(el);
    J.sfx.play(s.kind === 'career' ? 'fanfare' : d.tone === 'pro' ? 'award' : 'oops');
    if (s.kind === 'career') J.fx.confetti(200, 1.1); else if (d.tone === 'pro') J.fx.confetti(60, 0.8);
    live.timers.push(setTimeout(() => {
      const from = art.getBoundingClientRect();
      if (!calm()) for (const pid of s.pids) {
        const r = row(pid); if (!r) continue;
        const to = (J.$('.nm', r) || r).getBoundingClientRect();
        const f = art.cloneNode(true);
        f.classList.add('fly'); f.classList.toggle('show--oops', d.tone === 'oops');
        Object.assign(f.style, { left: from.left + 'px', top: from.top + 'px', width: from.width + 'px', height: from.height + 'px' });
        document.body.append(f);
        const dx = to.left + to.width / 2 - from.left - from.width / 2, dy = Math.max(0, Math.min(innerHeight, to.top + to.height / 2)) - from.top - from.height / 2;
        f.animate([{ transform: 'none' }, { transform: `translate(${dx * 0.35}px,${dy * 0.35 - 60}px) scale(.75) rotate(-10deg)`, offset: 0.45 }, { transform: `translate(${dx}px,${dy}px) scale(.16)`, opacity: 0.9 }], { duration: FLY, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'forwards' }).onfinish = () => f.remove();
      }
      el.classList.add('out');
    }, Math.max(0, s.land - FLY - J.now())));
  }
  /** ينادى مع كل حالة: يبدا العرض مرة وحدة، ويوقفه لو الهوست طلع من شاشة النهاية */
  ui.finaleSync = (state) => {
    const g = state && state.game, tour = state && !g && state.room.tour;
    const fin = g ? (g.stage === 'final' && g.participant !== false ? g.final : null) : tour && tour.stage === 'done' ? tour.final : null;
    if (!fin || !fin.at) return stop();
    if (live && live.at === fin.at) return;
    stop();
    live = { at: fin.at, timers: [], el: null };
    for (const s of plan(fin)) {
      const now = J.now();
      if (now >= s.land) continue;
      if (now < s.from + 1200) live.timers.push(setTimeout(() => reveal(s), Math.max(0, s.from - now)));
      live.timers.push(setTimeout(() => land(s), s.land - now), setTimeout(() => { if (live && live.el && live.el.classList.contains('out')) { live.el.remove(); live.el = null; } }, s.land - now + 250));
    }
  };
})();
