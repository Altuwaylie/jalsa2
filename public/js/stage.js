/* stage.js — عروض جولة الألعاب: البداية، اختيار اللعبة الجاية، منصة التتويج، وستارة بين الجولات */
(function () {
  const J = window.Jalsa;
  const h = J.h;
  const ui = J.ui;
  const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const points = (n) => (n === 1 ? 'نقطة وحدة' : n === 2 ? 'نقطتين' : n >= 3 && n <= 10 ? `${n} نقاط` : `${n} نقطة`);
  let live = null;                                       // { key, el, timers }

  const stop = () => { if (!live) return; live.timers.forEach(clearTimeout); live.el.remove(); live = null; };
  /**
   * عرض بملء الشاشة. كل حركة لها وقت ثابت من بداية العرض (--at بالثواني)، و--el كم راح منه،
   * فاللي يفتح متأخر أو يحدث الصفحة يدخل على نفس اللحظة مع الباقين.
   */
  function start(key, from, ms, cls, kids, marks, onSkip) {
    if (live && live.key === key) return;
    stop();
    const gone = J.now() - from;
    if (gone >= ms) return;
    const el = h('div', { class: 'jshow ' + cls, role: 'status', vars: { '--el': (gone / 1000).toFixed(2) + 's' } },
      h('i', { class: 'jshow-rays' }), h('i', { class: 'jshow-sadu top' }), h('i', { class: 'jshow-sadu' }), h('div', { class: 'jshow-body' }, kids),
      J.role === 'host' ? h('button', { type: 'button', class: 'btn jshow-skip', onclick: onSkip }, J.icon('skip'), 'تخط العرض') : null);
    document.body.append(el);
    live = { key, el, timers: [] };
    const at = (t, fn) => { const left = t * 1000 - gone; if (left > -150) live.timers.push(setTimeout(fn, Math.max(0, left))); };
    marks.forEach(([t, fn]) => at(t, typeof fn === 'string' ? () => J.sfx.play(fn) : fn));
    at(ms / 1000 - 0.35, () => el.classList.add('leave'));
    at(ms / 1000, () => { if (live && live.key === key) stop(); });
  }
  const A = (t, more) => ({ '--at': t + 's', ...more });
  const shake = () => { if (live && !calm()) live.el.animate([{ transform: 'none' }, { transform: 'translate(-9px,6px)' }, { transform: 'translate(8px,-5px)' }, { transform: 'translate(-4px,3px)' }, { transform: 'none' }], 320); };
  const boom = () => { J.sfx.play('boom'); shake(); };

  /* ───────── 1) بداية الجولة ───────── */
  function opener(t, r) {
    const ms = t.until - t.from, people = r.players.filter((p) => p.online), n = t.games.length;
    const step = Math.min(0.28, 1.9 / Math.max(1, people.length)), cd = ms / 1000 - 3.2;
    start('open:' + t.from, t.from, ms, 'jshow--open', [
      h('div', { class: 'jshow-scene' },
        h('div', { class: 'st-kicker st-up', vars: A(0.15) }, 'استعدوا'),
        h('div', { class: 'st-title st-slam', vars: A(0.6) }, 'جولة ألعاب'),
        h('div', { class: 'st-sub st-up', vars: A(1.3) }, `${n === 2 ? 'لعبتين' : n + ' ألعاب'} ورا بعض، وبطل واحد`),
        h('div', { class: 'st-people' }, people.map((p, i) => h('div', { class: 'st-man st-pop', vars: A((2 + i * step).toFixed(2)) }, J.avatar(p), h('b', null, p.name)))),
        h('div', { class: 'st-games' }, h('span', { class: 'st-up', vars: A(4.1) }, J.icon('sparkles'), 'كل لعبة مفاجأة')),
        h('div', { class: 'st-rule st-up', vars: A(4.9) }, J.icon('trophy'), `الفايز بأي لعبة ياخذ ${points(t.scale[0])}`)),
      h('div', { class: 'st-count' }, ['3', '2', '1', 'يلا!'].map((x, i) => h('b', { class: i === 3 ? 'go' : '', vars: A((cd + i * 0.8).toFixed(2)) }, x))),
    ], [[0, 'whoosh'], [0.62, boom], ...people.map((_, i) => [2 + i * step, 'pop']), [4.1, 'whoosh'], [cd, 'count'], [cd + 0.8, 'count'], [cd + 1.6, 'count'], [cd + 2.4, () => { boom(); J.sfx.play('go'); J.fx.confetti(120, 1); }]],
    () => J.send({ t: 'h:tourNext' }));
  }

  /* ───────── 2) اللعبة الجاية: بكرة تلف وتوقف عليها ───────── */
  function spin(t) {
    const ms = t.until - t.from, g = ui.gameInfo(t.next), n = t.games.length, last = t.i === n - 1, spinT = 2.7;
    const all = J.cfg.games.map((x) => x.id), reel = Array.from({ length: 17 }, (_, i) => all[(i * 5 + t.i + 1) % all.length]);
    if (reel[16] === t.next) reel[16] = all.find((x) => x !== t.next) || t.next;
    reel.push(t.next);
    const top = Object.entries(t.points).sort((a, b) => b[1] - a[1])[0], lead = t.played && top && top[1] > 0 ? J.player(top[0]) : null;
    // توقيت الطقطقة يمشي مع حركة البكرة (تبطى في الأخير)
    const ticks = Array.from({ length: 17 }, (_, i) => [0.35 + spinT * (1 - (1 - (i + 1) / 17) ** (1 / 3)), 'reel']);
    start('spin:' + t.from, t.from, ms, 'jshow--spin' + (last ? ' last' : ''), [
      h('div', { class: 'jshow-scene' },
        h('div', { class: 'st-kicker st-up', vars: A(0.1) }, last && n > 1 ? 'اللعبة الأخيرة، كل شي ممكن' : `اللعبة ${t.i + 1} من ${n}`),
        lead ? h('div', { class: 'st-rule st-up', vars: A(0.4) }, J.icon('crown'), `المتصدر ${lead.name} (${points(top[1])})، مين يوقفه؟`) : null,
        h('div', { class: 'reel st-pop', vars: A(0.15) }, h('div', { class: 'reel-in', vars: { ...A(0.35), '--n': 17, '--dur': spinT + 's' } }, reel.map((id) => h('div', null, J.icon(ui.gameInfo(id).icon))))),
        h('div', { class: 'st-title st-slam', vars: A(spinT + 0.45) }, g.name),
        h('div', { class: 'st-sub st-up', vars: A(spinT + 0.8) }, g.tagline || '')),
    ], [[0, 'whoosh'], ...ticks, [spinT + 0.45, () => { boom(); J.sfx.play('award'); }]], () => J.send({ t: 'h:tourNext' }));
  }

  /* ───────── 3) منصة التتويج: الثالث ثم الثاني ثم البطل ───────── */
  function podium(t, r) {
    // المراكز بدون فجوات: لو تعادل اثنين على الثاني، اللي بعدهم ثالث. واللي نقاطه صفر يطلع عادي، إلا لو كانوا كثير فيروحون للقائمة تحت
    const pts = t.final.playerPoints, all = r.players.filter((p) => pts[p.id] !== undefined).sort((a, b) => pts[b.id] - pts[a.id]);
    const levels = [...new Set(all.map((p) => pts[p.id]))], place = (p) => 1 + levels.indexOf(pts[p.id]);
    const at = (n) => { const g = all.filter((p) => place(p) === n); return g.length > 3 && !(pts[g[0].id] > 0) ? [] : g; };
    const rest = all.filter((p) => ![1, 2, 3].some((n) => at(n).includes(p)));
    const ms = t.final.podium, k = ms / 14000, T = { 3: 1.8 * k, 2: 4.2 * k, 1: 7.8 * k };
    const word = { 1: 'البطل', 2: 'الثاني', 3: 'الثالث' };
    const col = (n) => {
      const who = at(n);
      if (!who.length) return h('div', { class: `pod pod--${n} none` });
      return h('div', { class: `pod pod--${n}`, vars: A(T[n].toFixed(2)) },
        h('div', { class: 'pod-hide' }, h('span', null, '؟')),
        h('div', { class: 'pod-who' }, n === 1 ? h('span', { class: 'pod-crown' }, J.icon('crown')) : null,
          h('div', { class: 'pod-faces' }, who.slice(0, 3).map((p) => J.avatar(p, n === 1 ? 'lg' : null))),
          h('b', null, who.length > 3 ? `${who[0].name} و${who.length - 1} معه` : who.map((p) => p.name).join(' و')), h('span', { class: 'pod-pts' }, points(pts[who[0].id]))),
        h('div', { class: 'pod-box' }, h('b', null, n), h('span', null, word[n])));
    };
    const has = (n, fn) => (at(n).length ? [[T[n], fn]] : []);
    start('pod:' + t.final.at, t.final.at, ms, 'jshow--pod', [
      h('div', { class: 'pod-light', vars: A(T[1].toFixed(2)) }),
      h('div', { class: 'jshow-scene' },
        h('div', { class: 'pod-title' }, h('span', { class: 'st-up', vars: A(0.4) }, 'مين البطل؟'), h('span', { class: 'st-slam', vars: A((T[1] + 0.25).toFixed(2)) }, at(1).length > 1 ? 'أبطال الجولة!' : 'بطل الجولة!')),
        h('div', { class: 'pods' }, col(2), col(1), col(3)),
        rest.length ? h('div', { class: 'pod-rest st-up', vars: A((T[1] + 1.8).toFixed(2)) }, rest.map((p) => h('span', null, h('b', null, place(p)), J.avatar(p, 'sm', true), p.name))) : null),
    ], [[0, 'whoosh'], [0.5, 'drum'], ...has(3, () => { boom(); J.sfx.play('correct'); }), ...has(2, () => { boom(); J.sfx.play('correct'); }), [T[1] - 2.6, 'drum'], [T[1], () => { boom(); J.sfx.play('fanfare'); J.sfx.play('cheer'); J.fx.confetti(260, 1.2); }], [T[1] + 1.6, () => J.fx.confetti(180, 1.1)], [T[1] + 3.2, () => J.fx.confetti(140, 1)]], stop);
  }

  /** ينادى مع كل حالة */
  ui.stageSync = (state) => {
    const r = state.room, t = r.tour;
    if (!t || state.game || r.pick) return stop();
    if (t.stage === 'opener') return opener(t, r);
    if (t.stage === 'spin') return spin(t);
    if (t.stage === 'done' && t.final.podium) { if (!live || live.key !== 'pod:' + t.final.at) { if (J.now() - t.final.at < t.final.podium && ui.__pod !== t.final.at) { ui.__pod = t.final.at; podium(t, r); } else stop(); } return undefined; }
    return stop();
  };

  /* ───────── ستارة بين الجولات داخل أي لعبة ───────── */
  let lastRound = '';
  ui.curtainSync = (state) => {
    const g = state.game, key = g && g.stage === 'intro' && !g.guide && !g.notice ? `${g.id}:${g.round}:${g.deadline}` : '';
    if (!key || key === lastRound) { if (!g) lastRound = ''; return; }
    lastRound = key;
    if (J.role === 'host' || calm()) return;
    const el = h('div', { class: 'curtain' + (g.isLast ? ' last' : ''), 'aria-hidden': 'true' }, h('i'), h('i'), h('div', { class: 'curtain-n' }, h('span', null, g.isLast ? 'الجولة الأخيرة' : 'الجولة'), g.isLast ? null : h('b', null, g.round)));
    document.body.append(el);
    J.sfx.play('whoosh'); setTimeout(() => J.sfx.play('boom'), 330);
    setTimeout(() => el.remove(), 2500);
  };

  /* ───────── ترتيب الجولة: الصفوف تبدا من مكانها القديم وتتحرك للجديد ───────── */
  let moved = '';
  ui.animateRanks = (box, t) => {
    const last = t.results[t.results.length - 1], key = t.i + ':' + t.played;
    if (!last || t.played < 2 || moved === key || calm()) return;
    moved = key;
    setTimeout(() => {
      const rows = [...box.querySelectorAll('.fin-row')], spots = rows.map((x) => [x.offsetLeft, x.offsetTop]);
      const old = rows.map((x, i) => ({ i, v: t.points[x.dataset.pid] - (last.points[x.dataset.pid] || 0) })).sort((a, b) => b.v - a.v || a.i - b.i);
      let any = false;
      old.forEach((o, from) => {
        const dx = spots[from][0] - spots[o.i][0], dy = spots[from][1] - spots[o.i][1];
        if (!dx && !dy) return;
        any = true;
        rows[o.i].animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: `translate(${dx}px,${dy}px)`, offset: 0.45 }, { transform: 'none' }], { duration: 1900, easing: 'cubic-bezier(.4,0,.2,1)' });
      });
      if (any) setTimeout(() => J.sfx.play('whoosh'), 850);
    }, 30);
  };
})();
