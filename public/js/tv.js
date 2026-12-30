/* tv.js — الشاشة الكبيرة: عرض الحالة والتحدي واللوحة الحية */
(function () {
  const J = window.Jalsa;
  const h = J.h;
  const root = document.getElementById('root');

  let code = (location.hash || '').replace('#', '') || new URLSearchParams(location.search).get('r') || '';
  code = code.replace(/\D/g, '');

  /* شاشة إدخال الرمز إن لم يوجد */
  if (!code) {
    const inp = h('input', { class: 'input input--code', inputmode: 'numeric', maxlength: 6, placeholder: '0000' });
    const go = () => { const c = inp.value.replace(/\D/g, ''); if (c) { location.hash = c; location.reload(); } };
    inp.addEventListener('keydown', (e) => e.key === 'Enter' && go());
    root.append(h('div', { class: 'tv-stage' },
      h('span', { class: 'logo', style: 'font-size:clamp(60px,10vw,140px)' }, J.icon('jalsa'), h('span', { class: 'logo-text' }, 'جلسة')),
      h('div', { class: 'card stack', style: 'width:min(480px,90vw)' }, h('div', null, 'اكتب رمز الجلسة عشان نعرضها هنا'), inp, h('button', { class: 'btn btn--primary btn--lg', onclick: go }, J.icon('tv'), 'عرض'))));
    return;
  }

  const head = h('div', { class: 'tv-head' });
  const main = h('div', { class: 'tv-main' });
  const coach = J.ui.coach('tv');
  const rail = h('aside', { class: 'tv-rail' });
  root.append(head, coach, main, rail, J.arena.el);
  let qrSig = '';
  /** باركود دايم على جنب وقت اللعب: اللي يوصل متأخر يمسحه والهوست يقبله بدون ما توقف اللعبة */
  function renderRail(state) {
    const busy = !!(state.game || state.room.pick || state.room.tour);
    root.classList.toggle('has-rail', busy);
    const sig = [busy, state.room.code, J.origin, state.room.pendingJoins].join('|');
    if (sig === qrSig) return;
    qrSig = sig; rail.textContent = '';
    if (!busy) return;
    rail.append(h('b', null, 'توك واصل؟'), J.qr(J.qrUrl(state.room.code)), h('span', null, 'امسح وادخل معنا'), h('b', { class: 'room-code' }, state.room.code),
      state.room.pendingJoins ? h('span', { class: 'rail-wait' }, J.icon('door'), `${state.room.pendingJoins} ينتظر القبول`) : '');
  }
  let errorBox = null;

  /* تفعيل الصوت (المتصفح يمنعه قبل أول نقرة) */
  const soundGate = h('div', { class: 'overlay overlay--full', onclick: () => { J.sfx.unlock(); soundGate.remove(); J.sfx.play('join'); } },
    h('div', { class: 'stack center', style: 'align-items:center' }, h('div', { class: 'ic-badge', style: '--icon-xl:120px' }, J.icon('volume')), h('div', { class: 'tv-hero' }, 'اضغط عشان يشتغل الصوت'), h('div', { class: 'muted' }, 'أصوات اللعبة تطلع من هذي الشاشة')));
  if (!/nogate/.test(location.search)) document.body.append(soundGate);

  function renderHead(state) {
    const g = state.game;
    head.textContent = '';
    head.append(
      h('span', { class: 'logo' }, J.icon('jalsa'), h('span', { class: 'logo-text' }, 'جلسة')),
      h('div', { class: 'grow' }),
      g ? h('div', { class: 'tv-now' }, J.icon(g.icon), h('b', null, g.name), state.room.tour ? h('span', { class: 'tour-tag' }, `اللعبة ${state.room.tour.i + 1} من ${state.room.tour.games.length}`) : null, h('span', null, g.stage !== 'final' ? `الجولة ${g.round} من ${g.totalRounds}` : 'النتيجة النهائية')) : '',
      J.arena.allowed() ? h('button', { class: 'icon-btn arena-btn' + (J.arena.on() ? '' : ' off'), title: J.arena.on() ? 'اطف العرض الحماسي' : 'شغل العرض الحماسي', 'aria-label': 'شغل أو اطف العرض الحماسي', onclick: () => { J.arena.toggle(); renderHead(J.state); fit(); } }, J.icon('sparkles')) : '',
      h('button', { class: 'icon-btn', title: 'الصوت', 'aria-label': 'شغل أو اكتم الصوت', onclick: (e) => { const m = J.sfx.toggle(); e.currentTarget.replaceChildren(J.icon(m ? 'volume-off' : 'volume')); } }, J.icon(J.sfx.muted ? 'volume-off' : 'volume')));
  }

  let lobbySig = '';
  function renderLobby(state) {
    const r = state.room, sig = JSON.stringify([r, J.origin]);
    if (main.__key === 'lobby' && sig === lobbySig) return;
    main.__key = 'lobby'; lobbySig = sig;
    main.textContent = '';
    const host = (J.origin || location.origin).replace(/^https?:\/\//, '');
    main.append(h('div', { class: 'tv-lobby' },
      h('div', { class: 'join-panel' },
        h('div', { class: 'tv-hero' }, 'امسح وادخل'),
        J.qr(J.qrUrl(r.code)),
        h('div', { class: 'join-manual' }, h('span', null, 'أو افتح ', h('b', { class: 'lobby-url' }, host), ' واكتب الرمز'), h('b', { class: 'room-code' }, r.code)),
        r.pendingJoins ? h('div', { class: 'rail-wait' }, J.icon('door'), `${r.pendingJoins} ينتظر الهوست يقبله`) : null),
      h('div', { class: 'tv-people' },
        h('h3', null, J.icon('users'), r.players.length ? `معنا ${r.players.length}` : 'ننتظر أول واحد يدخل'),
        J.ui.teamsBoard())));
  }

  function renderGame(state) {
    const g = state.game;
    const ctx = { view: g.view, game: g, state, me: null, act: J.act, cfg: J.cfg };
    const mod = J.games[g.id];
    const warn = g.stage === 'play' && g.activeCount < g.minPlayers
      ? h('div', { class: 'note note--warn', style: 'font-size:.6em;justify-content:center' }, J.icon('alert'), `المتصلين أقل من ${g.minPlayers}، ننتظرهم يرجعون`) : null;

    if (g.stage === 'intro' && g.guide) {
      J.mountKeyed(main, `guide:${g.id}:${g.deadline}`, () => { main.append(J.ui.guide(g, true)); return () => {}; }, ctx);
    } else if (g.stage === 'intro' && g.notice) {
      J.mountKeyed(main, `notice:${g.id}:${g.round}`, () => { main.append(J.ui.notice(g)); return () => {}; }, ctx);
    } else if (g.stage === 'intro') {
      J.mountKeyed(main, `intro:${g.id}:${g.round}`, () => { main.append(J.ui.intro(g)); return () => {}; }, ctx);
    } else if (g.stage === 'play') {
      J.mountKeyed(main, `play:${g.id}:${g.round}`, () => {
        const w = h('div');
        const stage = h('div', { class: 'tv-stage', style: 'width:100%' });
        main.append(w, stage);
        return (c) => { w.textContent = ''; if (c.warn) w.append(c.warn); if (mod) mod.tv(stage, c); };
      }, { ...ctx, warn });
    } else if (g.stage === 'reveal') {
      J.mountKeyed(main, `reveal:${g.id}:${g.round}`, () => {
        const left = h('div', { class: 'tv-stage' });
        const right = h('div', null, J.ui.roundResult(g.roundResult, null, g.id));
        main.append(h('div', { class: 'tv-split' }, left, right));
        return (c) => { if (mod) mod.tv(left, c); };
      }, ctx);
    } else if (g.stage === 'final') {
      J.mountKeyed(main, `final:${g.id}`, () => {
        main.append(h('div', { class: 'tv-stage', style: 'width:100%;justify-content:flex-start;overflow:auto' }, J.ui.final(g.final, g)));
        J.fx.confetti(220, 1.1);
        return () => {};
      }, ctx);
    }
  }

  J.connect({
    role: 'tv',
    hello: () => ({ t: 'tv:join', code }),
    onWelcome: async () => {
      await J.resolveOrigin();
      if (J.state) paint(J.state);
      if (errorBox) { errorBox.remove(); errorBox = null; } },
    onError: (msg) => {
      if (errorBox) errorBox.remove();
      errorBox = h('div', { class: 'overlay overlay--full' }, h('div', { class: 'stack center', style: 'align-items:center' }, h('div', { class: 'ic-badge' }, J.icon('alert')), h('div', { class: 'tv-hero' }, msg), h('a', { class: 'btn btn--primary', href: '/tv' }, 'غير الرمز')));
      document.body.append(errorBox);
    },
    onEnded: () => { location.href = '/tv'; },
    onState: (state) => paint(state),
  });
  function paint(state) {
    renderHead(state); renderRail(state); coach.sync(state);
    const r = state.room, full = (el) => main.append(h('div', { class: 'tv-stage', style: 'width:100%;justify-content:flex-start;overflow:auto' }, el));
    if (!state.game && r.pick) J.mountKeyed(main, 'pick:' + JSON.stringify([r.players.map((p) => [p.id, p.name, p.teamId, p.avatar]), r.teams, r.pick]), () => full(J.ui.pickBoard(r)), {});
    else if (!state.game && r.tour) J.mountKeyed(main, J.ui.tourKey(r), () => full(J.ui.tour(r.tour)), {});
    else if (!state.game) renderLobby(state); else renderGame(state);
    J.arena.sync(state);
    fit();
    clearTimeout(fitT); fitT = setTimeout(() => fit(), 700);      // مرة ثانية بعد ما تخلص الحركات
  }
  let fitT = 0;
  /** الشاشة ما فيها تمرير: لو المحتوى أطول من المساحة (لاعبين كثير أو سؤال طويل) نصغره لين يكفي */
  function fit(tight) {
    const arena = J.arena.el; let bad = false; arena.style.zoom = tight === 1 ? 0.7 : '';
    main.querySelectorAll('.tv-split>*, .guide--tv, .tv-people, .tv-lobby>.join-panel, .tv-main>.tv-stage').forEach((el) => {
      let z = 1;
      el.style.zoom = '';
      const box = el.classList.contains('guide--tv') || el.classList.contains('join-panel') ? main : el;
      const over = () => (box === main ? el.getBoundingClientRect().height > main.clientHeight + 2 || main.scrollHeight > main.clientHeight + 26 : el.scrollHeight > el.clientHeight + (el.querySelector('.rank,[data-fit]') || document.body.classList.contains('arena-on') ? 2 : 26));
      while (over() && z > 0.45) { z -= 0.05; el.style.zoom = z; }
      if (z <= 0.451 && over()) bad = true;
    });
    if (bad && tight !== 1 && !arena.classList.contains('hidden')) fit(1);                 // شاشة قصيرة وعدد كبير: المحتوى أهم من العرض
  }
  J.arena.onLayout = () => { fit(); setTimeout(() => fit(), 200); clearTimeout(fitT); fitT = setTimeout(() => fit(), 700); };
  addEventListener('resize', () => fit());
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fit());
})();
