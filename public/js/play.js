/* play.js — جهاز اللاعب */
(function () {
  const J = window.Jalsa;
  const h = J.h;
  const root = document.getElementById('root');

  const params = new URLSearchParams(location.search);
  let code = (params.get('r') || (location.hash || '').replace('#', '') || '').replace(/\D/g, '');
  const store = {
    get: () => { try { return JSON.parse(localStorage.getItem('jalsa.p.' + code) || 'null'); } catch (e) { return null; } },
    set: (v) => localStorage.setItem('jalsa.p.' + code, JSON.stringify(v)),
    clear: () => localStorage.removeItem('jalsa.p.' + code),
  };
  // رابط استئناف: /play?r=CODE&t=TOKEN (يستخدم لفتح نفس اللاعب على جهاز آخر)
  if (code && params.get('t')) store.set({ token: params.get('t') });
  const lastName = () => localStorage.getItem('jalsa.name') || '';
  const viaQr = params.get('q') === '1';            // دخل من باركود الشاشة: الهوست لازم يقبله

  let joinMsg = null, joined = false, myId = null;

  /* ───────── شاشة الانضمام ───────── */
  const toDigits = (t) => t.replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x0660).replace(/\D/g, '');
  async function showJoin(errMsg) {
    joined = false;
    let info = null;
    if (code) { try { info = await fetch('/api/room?code=' + code, { cache: 'no-store' }).then((r) => r.json()); } catch (e) { /* نكمل بدون معلومات الغرفة */ } }
    if (joined) return;
    if (info && !info.ok && !errMsg) errMsg = 'هذي الجلسة ما عادت موجودة، تأكد من الرمز';
    const known = info && info.ok;
    const teams = known ? info.teams : [];
    const needsOk = known && (viaQr || info.playing);
    let team = null;
    root.textContent = '';
    const codeIn = h('input', { class: 'input input--code', id: 'jc', inputmode: 'numeric', maxlength: 6, placeholder: '0000', value: code, autocomplete: 'off' });
    const nameIn = h('input', { class: 'input', id: 'jn', maxlength: 14, placeholder: 'اكتب اسمك', value: lastName(), autocomplete: 'off' });
    const err = h('div', { class: 'note note--warn' + (errMsg ? '' : ' hidden'), role: 'alert' }, J.icon('alert'), h('span', null, errMsg || ''));
    const bad = (m, el) => { err.lastChild.textContent = m; err.classList.remove('hidden'); if (el) el.focus(); };
    const teamBox = h('div', { class: 'team-choice' }, teams.map((t) => h('button', { type: 'button', class: 'team-opt', vars: { '--tc': t.color }, onclick: (e) => { team = t.id; J.sfx.play('tap'); [...teamBox.children].forEach((x) => x.classList.toggle('on', x === e.currentTarget)); err.classList.add('hidden'); } }, J.icon(t.icon), h('b', null, t.name), h('small', null, t.count ? `فيه ${t.count}` : 'فاضي'))));
    const go = () => {
      const c = known ? code : toDigits(codeIn.value), n = nameIn.value.trim();
      if (!c) return bad('اكتب رمز الجلسة', codeIn);
      if (n.length < 2) return bad('اكتب اسمك، حرفين أو أكثر', nameIn);
      if (teams.length && !team) return bad('اختار فريقك أول');
      code = c;
      localStorage.setItem('jalsa.name', n);
      joinMsg = { t: needsOk ? 'player:request' : 'player:join', code, name: n, teamId: team, token: (store.get() || {}).token, career: J.career.get() };
      J.send(joinMsg);
    };
    root.append(h('div', { class: 'center' }, J.logo()),
      h('form', { class: 'card stack', onsubmit: (e) => { e.preventDefault(); go(); } },
        known ? h('div', { class: 'join-room' }, 'داخل على الجلسة', h('b', { class: 'room-code' }, code)) : [h('label', { class: 'lbl', for: 'jc' }, 'رمز الجلسة'), codeIn],
        info && info.playing ? h('div', { class: 'note' }, J.icon('play'), h('span', null, `الشلة تلعب ${info.game} الحين. اطلب الدخول وتلحق عليهم`)) : null,
        h('label', { class: 'lbl', for: 'jn' }, 'اسمك'), nameIn,
        teams.length ? [h('div', { class: 'lbl' }, 'اختار فريقك'), teamBox] : null, err,
        h('button', { class: 'btn btn--primary btn--lg btn--block', type: 'submit' }, J.icon('door'), needsOk ? 'اطلب الدخول' : 'ادخل')),
      h('div', { class: 'center' }, J.ui.careerButton()));
  }
  function showPending(m) {
    joined = false; root.textContent = '';
    root.append(h('div', { class: 'center' }, J.logo()), h('div', { class: 'card wait-card' }, h('div', { class: 'ic-badge' }, J.icon('hourglass')), h('div', { class: 'h2' }, 'طلبك وصل للهوست'), h('div', { class: 'muted' }, m.playing ? 'أول ما يقبلك تدخل مع الشلة، واللعبة ما توقف. لا تقفل الصفحة.' : 'أول ما يقبلك تدخل على طول. لا تقفل الصفحة.'),
      h('button', { class: 'btn', onclick: () => { J.send({ t: 'player:cancel' }); joinMsg = null; showJoin(); } }, 'ألغ الطلب')));
  }

  function me() { return J.state.room.players.find((p) => p.id === myId) || { id: myId, name: '…', avatar: '', teamId: null }; }

  /* ───────── الهيكل الدائم ───────── */
  const header = h('div', { class: 'pl-head' });
  const body = h('div', { class: 'stack' });
  const coach = J.ui.coach('player');
  const boast = J.ui.boastAsk();
  const voice = h('div', { class: 'host-slot' }), mic = (on) => J.send({ t: 'p:mic', on }), strip = J.ui.micStrip(mic), voiceAsk = J.ui.voiceAsk((o) => J.send({ t: 'p:voiceMe', ...o }));
  const frame = h('div', { class: 'stack' }, strip, header, coach, voice, body);

  const voiceOn = (r) => r.voice && r.voice.state === 'ready';
  function renderHeader(state) {
    const p = me();
    const t = J.team(p.teamId);
    header.textContent = '';
    header.append(J.avatar(p, null, true),
      h('div', { class: 'grow' }, h('div', { class: 'pl-name' }, p.name, ' ', J.emblems(p)), t && state.room.teams.length > 1 ? h('span', { class: 'badge badge--team', vars: { '--tc': t.color } }, J.teamIcon(t), t.name) : null),
      voiceOn(state.room) && (state.game || state.me.seat.linked || J.ui.voiceHidden(state.room.voice.link)) ? J.ui.voiceButton(state.me.seat, () => J.ui.voiceSheet(J.state.room.voice, J.state.me.seat, code, null, mic), mic) : '',
      state.game && state.game.stage !== 'final' ? h('span', { class: 'badge badge--accent' }, J.icon(state.game.icon), `جولة ${state.game.round}/${state.game.totalRounds}`) : '',
      !state.game || state.game.stage === 'final' ? J.ui.careerButton() : '');
  }

  /* ───────── اللوبي ───────── */
  function renderLobby(state) {
    J.mountKeyed(body, 'lobby', () => {
      const info = h('div', { class: 'muted' });
      const art = h('div', { class: 'me-art' });
      const nameEl = h('div', { class: 'h2' });
      const edit = h('button', { class: 'btn btn--sm', onclick: async () => {
        const v = await J.dialog({ title: 'غير اسمك', ok: 'احفظ', input: { value: me().name, max: 14 } });
        if (v) { localStorage.setItem('jalsa.name', v); J.send({ t: 'p:rename', name: v }); }
      } }, J.icon('pencil'), 'غير الاسم');
      const board = h('div');
      body.append(
        h('div', { class: 'card wait-card' }, art, nameEl,
          h('div', { class: 'row-sm' }, edit, h('button', { class: 'btn btn--sm', onclick: () => J.send({ t: 'p:avatar' }) }, J.icon('refresh'), 'شكل ثاني')),
          h('div', { class: 'note' }, J.icon('hourglass'), 'أنت داخل، ننتظر الهوست يبدا اللعبة'), info),
        h('div', { class: 'card stack-sm' }, h('h3', null, J.icon('users'), 'اللاعبين والألقاب'), board));
      let sig = '';
      return (c) => {
        const p = me(), r = c.state.room;
        const k = JSON.stringify([r.players, r.teams, r.board, r.badges, r.achievements]);
        if (k === sig) return;
        sig = k;
        nameEl.textContent = p.name; art.textContent = ''; art.append(J.avatar(p, 'lg'));
        edit.disabled = !c.state.me.canRename; edit.title = c.state.me.canRename ? '' : 'الهوست مقفل تعديل الأسماء';
        info.textContent = `${r.players.filter((x) => x.online).length} متصلين الحين`;
        board.textContent = ''; board.append(J.ui.teamsBoard({ mine: myId }));
      };
    }, { state });
  }

  /* ───────── اللعبة ───────── */
  function waitCard(icon, title, sub) {
    return h('div', { class: 'card wait-card' }, h('div', { class: 'ic-badge' }, J.icon(icon)), h('div', { class: 'h2' }, title), sub ? h('div', { class: 'muted' }, sub) : null);
  }
  function renderGame(state) {
    const g = state.game;
    const ctx = { view: g.view, game: g, state, me: state.me, act: J.act, cfg: J.cfg };
    const mod = J.games[g.id];

    if (g.participant === false) {
      J.mountKeyed(body, `spectate:${g.id}:${g.waiting}`, () => { body.append(g.waiting ? waitCard('hourglass', 'أنت معنا!', 'تدخل اللعب مع بداية الجولة الجاية. تابع الشاشة لين تبدا.') : waitCard('eye', 'اللعبة بدت قبلك', 'تابعهم على الشاشة، وتلعب معهم اللعبة الجاية.')); return () => {}; }, ctx);
      return;
    }
    if (g.stage === 'intro' && g.guide) {
      J.mountKeyed(body, `guide:${g.id}:${g.deadline}`, () => {
        const b = h('button', { class: 'btn btn--primary btn--lg btn--block', onclick: () => { J.send({ t: 'p:ready' }); J.sfx.play('tap'); } });
        const n = h('div', { class: 'muted center' });
        body.append(J.ui.guide(g), h('div', { class: 'guide-cta stack-sm' }, b, n));
        return (c) => {
          const ok = c.game.ready.includes(myId);
          b.disabled = ok; b.textContent = ''; b.append(J.icon('check'), ok ? 'تمام، ننتظر الباقين' : 'فهمت، يلا');
          n.textContent = `${c.game.ready.length} من ${c.game.activeCount} جاهزين`;
        };
      }, ctx);
      return;
    }
    if (g.stage === 'intro' && g.notice) {
      J.mountKeyed(body, `notice:${g.id}:${g.round}`, () => { body.append(J.ui.notice(g)); return () => {}; }, ctx);
      return;
    }
    if (g.stage === 'intro') {
      J.mountKeyed(body, `intro:${g.id}:${g.round}`, () => {
        body.append(h('div', { class: 'card wait-card pop' }, h('div', { class: 'ic-badge' }, J.icon(g.icon)), h('div', { class: 'h2' }, g.name), h('div', { class: 'badge badge--accent' }, `الجولة ${g.round} من ${g.totalRounds}`)));
        return () => {};
      }, ctx);
      return;
    }
    if (g.stage === 'final') {
      J.mountKeyed(body, `final:${g.id}`, () => { body.append(h('div', { class: 'card' }, J.ui.final(g.final, g, myId))); return () => {}; }, ctx);
      return;
    }
    if (g.stage === 'play') {
      J.mountKeyed(body, `play:${g.id}:${g.round}`, () => {
        const box = h('div', { class: 'stack' });
        body.append(box);
        return (c) => mod && mod.player(box, c);
      }, ctx);
    } else if (g.stage === 'reveal') {
      J.mountKeyed(body, `reveal:${g.id}:${g.round}`, () => {
        const box = h('div', { class: 'stack' });
        const rr = h('div', { class: 'card' }, J.ui.roundResult(g.roundResult, myId, g.id));
        body.append(box, rr);
        return (c) => mod && mod.player(box, c);
      }, ctx);
    }
  }

  function render(state) {
    if (!joined) return;
    if (!root.contains(frame)) { root.textContent = ''; root.append(frame); }
    renderHeader(state); voiceAsk(window.top === window ? state.me.asks : null); strip.sync(window.top !== window && parent.document.body.dataset.device !== 'phone' ? null : state.me.seat);   // الهوست في الكمبيوتر يشوف الشريط في صفحته
    coach.sync(state, myId);
    boast.sync(state, myId);
    const r = state.room, v = voiceOn(r) && window.top === window && !state.game && !state.me.seat.linked && !J.ui.voiceHidden(r.voice.link) ? r.voice.link : '';
    if (voice.__v !== v) { voice.__v = v; voice.textContent = ''; if (v) voice.append(J.ui.voiceBar(r.voice, state.me.seat, () => render(J.state))); }
    if (!state.game && r.pick) J.mountKeyed(body, 'pick:' + JSON.stringify([r.players.map((p) => [p.id, p.name, p.teamId, p.avatar]), r.teams, r.pick]), () => { body.append(h('div', { class: 'card' }, J.ui.pickBoard(r, myId))); }, {});
    else if (!state.game && r.tour) J.mountKeyed(body, J.ui.tourKey(r), () => { body.append(h('div', { class: 'card' }, J.ui.tour(r.tour, myId))); }, {});
    else if (!state.game) renderLobby(state); else renderGame(state);
  }

  J.connect({
    role: 'player',
    hello: () => {
      if (joinMsg) return { ...joinMsg, token: (store.get() || {}).token, career: J.career.get() };
      const s = store.get();
      if (code && s && s.token) { joinMsg = { t: 'player:join', code, name: lastName() || 'لاعب', token: s.token, career: J.career.get() }; return joinMsg; }
      return null;
    },
    onWelcome: (m) => {
      joined = true; myId = m.playerId; code = m.code;
      store.set({ token: m.token, id: m.playerId });
      joinMsg = { t: 'player:join', code, name: lastName(), token: m.token };
      history.replaceState(null, '', '/play?r=' + code);
      J.sfx.play('join');
      for (const [g, x] of Object.entries(J.seen.all())) J.send({ t: 'p:seen', g, h: x });       // الأسئلة اللي مرت على هذا الجهاز
    },
    onPending: showPending,
    onRejected: (msg) => { joinMsg = null; showJoin(msg); },
    onError: (msg) => {
      if (!joined) { store.clear(); joinMsg = null; showJoin(msg); }
      else J.toast(msg, 'warn');
    },
    onEnded: () => {
      store.clear(); joined = false; joinMsg = null; strip.sync(null); voiceAsk(null); root.textContent = '';
      root.append(h('div', { class: 'card wait-card' }, h('div', { class: 'ic-badge' }, J.icon('check-circle')), h('div', { class: 'h2' }, 'الهوست قفل الجلسة'), h('div', { class: 'muted' }, 'مشكورين على اللعب!'), h('a', { class: 'btn btn--primary', href: '/play' }, 'ادخل جلسة ثانية')));
    },
    onKicked: () => {
      store.clear(); joined = false; joinMsg = null; myId = null;
      root.textContent = '';
      root.append(h('div', { class: 'card wait-card' }, h('div', { class: 'ic-badge' }, J.icon('exit')), h('div', { class: 'h2' }, 'الهوست طلعك من الجلسة'), h('a', { class: 'btn btn--primary', href: '/play' }, 'ادخل من جديد')));
    },
    onState: render,
  });

  if (!(code && store.get())) {
    showJoin();
  }
})();
