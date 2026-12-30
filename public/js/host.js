/* host.js — لوحة الهوست: الغرفة، طلبات الدخول، الفرق، الجولات (بدون أي إعدادات تقنية) */
(function () {
  const J = window.Jalsa;
  const h = J.h;
  const root = document.getElementById('root');
  const KEY = 'jalsa.host';
  // رابط استئناف: /host?room=CODE&key=HOSTTOKEN
  const qp = new URLSearchParams(location.search);
  if (qp.get('room') && qp.get('key')) localStorage.setItem(KEY, JSON.stringify({ code: qp.get('room'), hostToken: qp.get('key') }));
  const saved = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
  const send = (o) => J.send(o);
  const btn = (cls, icon, label, props) => h('button', Object.assign({ class: 'btn ' + cls }, props), icon ? J.icon(icon) : null, label);

  /* كل قسم ينرسم من جديد فقط لما تتغير بياناته، فما تضيع ضغطة ولا يرمش شي */
  const slots = {};
  const order = ['head', 'coach', 'requests', 'voice', 'automic', 'gamePanel', 'main', 'live', 'guide', 'tour', 'result', 'mine', 'players', 'joinme', 'games', 'titles', 'room'];
  const SIDE = ['mine', 'players', 'titles', 'room'], TOP = ['head', 'coach', 'requests'];

  /* ───────── نوع الجهاز: جوال (تبويبات وأزرار ثابتة تحت)، تابلت، كمبيوتر. الترتيب في globals.css حسب body[data-device] ───────── */
  const deviceOf = () => { const w = innerWidth, touch = matchMedia('(pointer:coarse)').matches; return w < 700 || (touch && innerHeight < 480) ? 'phone' : w < 1100 || (touch && w < 1400) ? 'tablet' : 'pc'; };
  let device = deviceOf(), tab = 'play', lastPhase = '';
  const phone = () => device === 'phone';
  addEventListener('resize', () => { const d = deviceOf(); if (d !== device) { device = d; if (J.state) render(J.state); } });
  const setTab = (t) => { tab = t; document.body.dataset.tab = t; [...nav.children].forEach((b) => { b.classList.toggle('on', b.dataset.t === t); b.setAttribute('aria-selected', String(b.dataset.t === t)); }); scrollTo(0, 0); };
  const TABS = [['mine', 'hand', 'لعبي'], ['play', 'play', 'التحكم'], ['people', 'users', 'اللاعبين'], ['room', 'qr', 'الجلسة']];
  const nav = h('nav', { class: 'host-nav', role: 'tablist' }, TABS.map(([t, icon, label]) => h('button', { type: 'button', role: 'tab', 'data-t': t, onclick: () => { J.sfx.play('tap'); setTab(t); } }, J.icon(icon), h('span', null, label), h('b'))));
  const coach = J.ui.coach('host');
  function put(name, sig, build) {
    const s = slots[name] || (slots[name] = h('div', { class: 'host-slot' }));
    const k = build ? JSON.stringify(sig) : null;
    if (s.__sig === k) return;
    s.__sig = k; s.__key = null; s.textContent = '';
    if (build) { const el = build(); if (el) s.append(...[el].flat().filter(Boolean)); }
  }

  let leaving = '';
  const bye = (to) => { leaving = to; send({ t: 'h:end' }); setTimeout(() => gone(), 1500); };             // ننتظر الخادم يقفلها، عشان ما تبقى غرفة ديسكورد
  const gone = () => { localStorage.removeItem(KEY); location.href = leaving || '/'; };
  const EXTRA = () => (J.state.room.voice && J.state.room.voice.state === 'ready' ? ' وتنحذف غرفتها الصوتية من ديسكورد.' : '');
  const newRoom = async () => { if (await J.dialog({ title: 'تفتح جلسة جديدة؟', text: 'هذي الجلسة بتخلص عند الكل.' + EXTRA(), ok: 'افتح جديدة', danger: true })) bye('/host'); };
  const endRoom = async () => { if (await J.dialog({ title: 'تقفل الجلسة؟', text: 'بتخلص عند الكل وتروح النقاط.' + EXTRA(), ok: 'اقفلها', danger: true })) bye('/'); };
  const share = async (code) => { const url = J.joinUrl(code); if (navigator.share) { try { await navigator.share({ title: 'جلسة', text: 'ادخل معنا، رمز الجلسة ' + code, url }); return; } catch (e) { if (e.name === 'AbortError') return; } } J.copy(url); };
  function header(st) {
    const code = st.room.code;
    if (phone()) return h('div', { class: 'host-bar' }, J.icon('jalsa'), h('span', { class: 'muted' }, 'الرمز'), h('b', { class: 'room-code grow' }, code), voiceIcon(st), callIcon(st), btn('btn--sm btn--primary', 'send', 'ادع الشلة', { onclick: () => share(code) }));
    return h('div', { class: 'host-head card' },
      J.logo('لوحة الهوست'),
      h('div', { class: 'host-code' }, h('span', { class: 'muted' }, 'رمز الجلسة'), h('b', { class: 'room-code' }, code)),
      h('div', { class: 'row host-links' }, voiceIcon(st), callIcon(st), voiceManage(st, 'btn--sm btn--ghost'),
        h('a', { class: 'btn btn--gold btn--sm', href: J.tvUrl(code), target: '_blank', rel: 'noopener' }, J.icon('tv'), 'شاشة التلفزيون'),
        btn('btn--sm', 'link', 'انسخ رابط الدخول', { onclick: () => J.copy(J.joinUrl(code)) }),
        btn('btn--sm btn--ghost', 'plus', 'جلسة جديدة', { onclick: newRoom }), btn('btn--sm btn--ghost', 'exit', 'اقفل الجلسة', { onclick: endRoom })));
  }
  /** تبويب «الجلسة» بالجوال: الباركود والروابط */
  function roomCard(st) {
    const code = st.room.code;
    return h('div', { class: 'card stack center host-room' }, h('div', { class: 'h2' }, 'خلهم يمسحون ويدخلون'), J.qr(J.qrUrl(code)), h('b', { class: 'room-code' }, code),
      btn('btn--primary btn--block', 'send', 'أرسل رابط الدخول', { onclick: () => share(code) }), h('a', { class: 'btn btn--gold btn--block', href: J.tvUrl(code), target: '_blank', rel: 'noopener' }, J.icon('tv'), 'افتح شاشة التلفزيون'), callManage(st), voiceManage(st, 'btn--block'), btn('btn--block', 'plus', 'جلسة جديدة', { onclick: newRoom }), btn('btn--block btn--ghost', 'exit', 'اقفل الجلسة', { onclick: endRoom }));
  }

  /* ───────── وش يصير الحين: نفس اللي على الشاشة الكبيرة، عشان الهوست يعرف الدور عند مين وكل شي بدون ما يلف راسه ───────── */
  function live(st) {
    const g = st.game, mod = g && J.games[g.id], s = slots.live;
    if (!g || !mod || !mod.tv || mod.hostLive === false || !g.view || (g.stage !== 'play' && g.stage !== 'reveal')) { put('live', null, null); return; }
    const key = `live:${g.id}:${g.round}:${g.stage}`;
    if (s.__sig !== key) {
      s.textContent = ''; s.__sig = key;
      s.__box = h('div', { class: 'live-in tv-stage' });
      s.append(h('div', { class: 'card live' }, h('h3', null, J.icon('eye'), 'وش يصير الحين'), s.__box));
    }
    mod.tv(s.__box, { view: g.view, game: g, state: st, me: null, act: () => {}, cfg: J.cfg });
  }

  /* ───────── طلبات الدخول: دايم فوق وواضحة، وما توقف اللعبة ───────── */
  function requests(st) {
    return h('div', { class: 'card stack req-card' }, h('h3', null, J.icon('door'), `يبون يدخلون (${st.requests.length})`),
      st.requests.map((r) => {
        let team = st.joinTeams.includes(r.teamId) ? r.teamId : null;
        const teams = st.room.teams.filter((t) => st.joinTeams.includes(t.id));
        const pick = teams.length ? h('div', { class: 'row-sm' }, teams.map((t) => h('button', { class: 'team-chip' + (t.id === team ? ' on' : ''), vars: { '--tc': t.color }, onclick: (e) => { team = t.id; [...pick.children].forEach((x) => x.classList.toggle('on', x === e.currentTarget)); } }, t.name))) : null;
        return h('div', { class: 'req-row' }, h('b', { class: 'req-name' }, r.name), pick,
          h('div', { class: 'row-sm req-btns' },
            btn('btn--primary', 'check', 'اقبله', { onclick: () => send({ t: 'h:joinDecision', reqId: r.id, accept: true, teamId: team }) }),
            btn('btn--danger', 'x', 'ارفضه', { onclick: () => send({ t: 'h:joinDecision', reqId: r.id, accept: false }) })));
      }));
  }

  /* ───────── اللوبي ───────── */
  async function renameTeam(t) {
    const v = await J.dialog({ title: 'اسم الفريق', text: 'اتركه فاضي عشان يرجع الاسم الأصلي.', ok: 'احفظ', input: { value: t.name, max: J.cfg.limits.teamName } });
    if (v !== null) send({ t: 'h:renameTeam', teamId: t.id, name: v });
  }
  function players(st) {
    const r = st.room, pick = r.pick, lobby = !st.game && (!r.tour || !!pick), lim = J.cfg.limits.teams;
    const free = pick ? r.players.filter((p) => !p.teamId) : [];
    const card = h('div', { class: 'card stack' }, h('h3', null, J.icon('users'), pick ? `فرق ${J.ui.gameInfo(pick.gameId).name}` : `اللاعبين (${r.players.length})`));
    const dots = (p) => h('span', { class: 'team-pick row-sm' }, r.teams.map((tt) =>
      h('button', { class: tt.id === p.teamId ? 'on' : '', vars: { '--tc': tt.color }, title: 'انقله إلى ' + tt.name, 'aria-label': `انقل ${p.name} إلى ${tt.name}`, onclick: () => send({ t: 'h:assign', playerId: p.id, teamId: tt.id }) })));
    if (lobby) {
      const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'عدد الفرق' });
      for (let n = pick ? 2 : lim[0]; n <= lim[1]; n++) seg.append(h('button', { class: r.teamCount === n ? 'on' : '', onclick: () => send({ t: 'h:setTeamCount', n }) }, n === 1 ? 'بدون فرق' : n === 2 ? 'فريقين' : n + ' فرق'));
      card.append(h('div', { class: 'row' }, seg, r.teams.length > 1 && !pick ? btn('btn--sm', 'shuffle', 'وزعهم عشوائي', { onclick: () => send({ t: 'h:shuffleTeams' }) }) : null));
    }
    if (pick) card.append(h('div', { class: 'pick-left' + (free.length ? '' : ' ok') }, h('div', { class: 'pick-left-t' }, J.icon(free.length ? 'hourglass' : 'check-circle'), free.length ? `باقي ${free.length} ما اختاروا` : 'الكل اختار فريقه'),
      free.map((p) => h('div', { class: 'member' }, J.avatar(p, 'sm', true), h('span', { class: 'nm grow' }, p.name, p.online ? null : h('small', { class: 'off-tag' }, 'منقطع')), dots(p)))));
    if (!r.players.length) card.append(h('div', { class: 'empty' }, 'ما دخل أحد للحين. شارك الرمز أو خلهم يمسحون الباركود من شاشة التلفزيون'));
    const grid = h('div', { class: 'teams-grid' });
    for (const t of r.teams) {
      const mine = r.players.filter((x) => x.teamId === t.id);
      const col = h('div', { class: 'team-col', vars: { '--tc': t.color } }, h('header', null, J.teamIcon(t), h('span', { class: 'grow' }, t.name),
        r.teams.length > 1 ? h('button', { class: 'icon-btn', title: 'غير اسم الفريق', 'aria-label': 'غير اسم ' + t.name, onclick: () => renameTeam(t) }, J.icon('pencil')) : null,
        h('span', { class: 'count' }, mine.length)));
      for (const p of mine) {
        col.append(h('div', { class: 'member' },
          J.avatar(p, 'sm', true), h('span', { class: 'nm grow' }, p.name, ' ', J.emblems(p), p.online ? null : h('small', { class: 'off-tag' }, 'منقطع')),
          lobby && r.teams.length > 1 ? dots(p) : null,
          h('button', { class: 'icon-btn', title: p.canRename ? 'يقدر يغير اسمه، اضغط للمنع' : 'ما يقدر يغير اسمه، اضغط للسماح', 'aria-label': 'تعديل الاسم لـ ' + p.name, onclick: () => send({ t: 'h:playerRename', playerId: p.id, value: !p.canRename }) }, J.icon(p.canRename ? 'unlock' : 'lock')),
          h('button', { class: 'icon-btn icon-btn--bad', title: 'طلعه', 'aria-label': 'طلع ' + p.name, onclick: async () => { if (await J.dialog({ title: `تطلع ${p.name}؟`, text: 'بتروح نقاطه وألقابه.', ok: 'طلعه', danger: true })) send({ t: 'h:kick', playerId: p.id }); } }, J.icon('x'))));
      }
      if (!mine.length && r.players.length) col.append(h('div', { class: 'muted' }, 'فاضي'));
      grid.append(col);
    }
    if (r.players.length || r.teams.length > 1) card.append(grid);
    if (pick) {
      card.append(h('button', { class: 'switch' + (pick.free ? ' on' : ''), role: 'switch', 'aria-checked': String(pick.free), onclick: () => send({ t: 'h:pickFree', value: !pick.free }) }, h('i'), h('span', null, 'اللاعبين يقدرون يغيرون فريقهم بعد ما ينضمون')),
        h('div', { class: 'row act-bar' }, btn('btn--primary btn--lg grow', 'play', 'ابدا اللعبة', { disabled: free.some((p) => p.online), onclick: () => send({ t: 'h:pickStart' }) }),
          free.length ? btn('btn--lg', 'shuffle', 'وزع الباقين عشوائي', { onclick: () => send({ t: 'h:pickFill' }) }) : null, btn('btn--ghost', 'x', 'رجوع', { onclick: () => send({ t: 'h:pickCancel' }) })));
    } else if (lobby) card.append(h('button', { class: 'switch' + (r.allowRename ? ' on' : ''), role: 'switch', 'aria-checked': String(r.allowRename), onclick: () => send({ t: 'h:allowRename', value: !r.allowRename }) }, h('i'), h('span', null, 'اللاعبين يقدرون يغيرون أسماءهم')));
    return card;
  }

  /* جولة ألعاب: كل الألعاب المناسبة للعدد تتحدد لحالها، والهوست يشيل ويرتب. null = مو في وضع الجولة */
  /* الوقت التقديري: بالدقايق، والطويل نقربه لأقرب 5 */
  const mins = (s) => { const m = Math.max(1, Math.round(s / 60)); return m > 20 ? Math.round(m / 5) * 5 : m; };
  const minText = (m) => (m === 1 ? 'دقيقة' : m === 2 ? 'دقيقتين' : m <= 10 ? `${m} دقايق` : `${m} دقيقة`);
  const span = (s) => { const m = mins(s), hr = Math.floor(m / 60), r = m % 60; return !hr ? minText(m) : (hr === 1 ? 'ساعة' : hr === 2 ? 'ساعتين' : `${hr} ساعات`) + (r ? ` و${minText(r)}` : ''); };
  const secsOf = (g, n) => (g.secs || [])[Math.min(n, (g.secs || []).length - 1)] || 0;
  const timeTag = (g, n) => (g.talk ? h('span', { class: 'game-time' }, J.icon('clock'), 'وقتها حسب نقاشكم') : secsOf(g, n) ? h('span', { class: 'game-time' }, J.icon('clock'), `تقريبا ${span(secsOf(g, n))}`) : null);
  /** الجولة كاملة: الألعاب المختارة + العروض بينها والتتويج */
  function tourTime(ids, online) {
    const T = J.cfg.tourSecs, list = J.cfg.games.filter((g) => ids.includes(g.id));
    if (!T || !list.length) return null;
    const free = list.filter((g) => g.talk), names = free.map((g) => g.name), timed = list.filter((g) => !g.talk);
    const but = free.length ? `بدون حساب وقت ${names.join(' و')}، لأن فيها نقاش` : '';
    if (!timed.length) return h('div', { class: 'tour-time', role: 'status' }, J.icon('hourglass'), h('div', { class: 'grow' }, h('b', null, 'الوقت على حسب نقاشكم'), h('small', null, but)));
    const s = T.once + timed.reduce((a, g) => a + secsOf(g, online) + T.each + (g.needsTeams ? T.teams : 0), 0);
    const end = new Date(Math.round((Date.now() + s * 1000) / 300000) * 300000), hh = end.getHours();
    return h('div', { class: 'tour-time', role: 'status' }, J.icon('hourglass'), h('div', { class: 'grow' }, h('b', null, `الوقت المتوقع: ${span(s)}`), h('small', null, but || `لو بديتوا الحين تخلصون حوالي ${hh % 12 || 12}:${String(end.getMinutes()).padStart(2, '0')} ${hh < 12 ? 'ص' : 'م'}`)));
  }
  let tourSel = null, tourMix = true;               // tourMix: الترتيب مفاجأة حتى للهوست
  const setTour = (v) => { tourSel = v; J.sfx.play('tap'); render(J.state); };
  function tourPicker(online) {
    const can = J.cfg.games.filter((g) => online >= g.minPlayers);
    tourSel = tourSel.filter((id) => can.some((g) => g.id === id));
    const n = tourSel.length;
    return h('div', { class: 'card stack' }, h('h3', null, J.icon('trophy'), 'جولة ألعاب'),
      h('div', { class: 'muted' }, `حددنا لك كل الألعاب اللي تناسب ${online} لاعبين. اضغط على اللعبة عشان تشيلها أو ترجعها، ${tourMix ? 'الترتيب مفاجأة للكل' : 'والرقم هو ترتيبها'}. الفايز في كل لعبة ياخذ نفس النقاط، والنتيجة لكل شخص لحاله.`),
      tourTime(tourSel, online),
      h('div', { class: 'games-grid' }, J.cfg.games.map((g) => {
        const few = !can.includes(g), at = tourSel.indexOf(g.id);
        return h('button', { class: 'game-tile tour-tile' + (at >= 0 ? ' on' : ''), disabled: few, 'aria-pressed': String(at >= 0), onclick: () => setTour(at >= 0 ? tourSel.filter((x) => x !== g.id) : [...tourSel, g.id]) },
          h('span', { class: 'ic-badge' }, J.icon(g.icon)),
          h('span', { class: 'grow' }, h('b', null, g.name), h('span', { class: 'game-meta' }, few ? `تحتاج ${g.minPlayers} لاعبين على الأقل` : g.needsTeams ? 'فرق: كل واحد يختار فريقه قبلها' : 'كل واحد لحاله'), few ? null : timeTag(g, online)),
          h('span', { class: 'tour-no' }, at < 0 ? '' : tourMix ? J.icon('check') : at + 1));
      })),
      h('div', { class: 'row act-bar' },
        btn('btn--primary btn--lg grow', 'play', n < 2 ? 'اختار لعبتين أو أكثر' : n === 2 ? 'ابدا الجولة (لعبتين)' : `ابدا الجولة (${n} ألعاب)`, { disabled: n < 2, onclick: () => { send({ t: 'h:startTour', games: tourSel, mix: tourMix }); tourSel = null; } }),
        btn('btn--lg', tourMix ? 'pencil' : 'shuffle', tourMix ? 'أرتبها بنفسي' : 'خلها مفاجأة', { onclick: () => { tourMix = !tourMix; setTour([...tourSel]); } }),
        btn('btn--ghost', 'x', 'رجوع', { onclick: () => setTour(null) })));
  }
  function tourPanel(t) {
    const done = t.stage === 'done', end = async () => { if (await J.dialog({ title: 'تنهي الجولة؟', text: t.played ? 'بتطلع النتيجة النهائية بالألعاب اللي خلصت.' : 'ما خلصت ولا لعبة، فبترجعون لصفحة الألعاب.', ok: 'أنه الجولة', danger: true })) send({ t: 'h:tourEnd' }); };
    return h('div', { class: 'card stack' },
      h('div', { class: 'row act-bar' }, done ? btn('btn--primary btn--lg grow', 'exit', 'ارجع لصفحة الألعاب', { onclick: () => send({ t: 'h:tourClose' }) }) : [
        btn('btn--primary btn--lg grow', t.stage === 'standing' ? 'play' : 'skip', t.stage === 'standing' ? 'ابدا اللعبة الجاية' : 'تخط العرض', { onclick: () => send({ t: 'h:tourNext' }) }),
        btn('', 'skip', 'تخط هذي اللعبة', { onclick: () => send({ t: 'h:tourSkip' }) }), btn('btn--ghost', 'exit', 'أنه الجولة', { onclick: end })]),
      J.ui.tour(t));
  }

  /** الهوست يلعب معهم: لاعب عادي، والأسرار تختفي من لوحته، واللعبة تحكم بنفسها */
  function joinCard(st) {
    if (st.mine) return h('div', { class: 'card join-me on' }, J.icon('hand'), h('div', { class: 'grow' }, h('b', null, `أنت تلعب معهم باسم ${st.mine.name}`), h('div', { class: 'muted' }, 'أسرار اللعبة مخفية عنك هنا، مثلك مثلهم')),
      btn('btn--sm', 'exit', 'اطلع من اللعب', { onclick: async () => { if (await J.dialog({ title: 'تطلع من اللعب؟', text: 'بتروح نقاطك وألقابك في هذي الجلسة، وتبقى هوست.', ok: 'اطلع', danger: true })) send({ t: 'h:play', on: false }); } }));
    return h('div', { class: 'card join-me' }, J.icon('hand'), h('div', { class: 'grow' }, h('b', null, 'تبي تلعب معهم؟'), h('div', { class: 'muted' }, 'تبقى هوست، بس تختفي عنك الأسرار عشان العدل')),
      btn('btn--primary btn--sm', 'play', 'العب معهم', { onclick: async () => { const n = await J.dialog({ title: 'وش اسمك باللعب؟', ok: 'يلا', input: { value: localStorage.getItem('jalsa.name') || '', max: 14, placeholder: 'اكتب اسمك' } }); if (n) { localStorage.setItem('jalsa.name', n); send({ t: 'h:play', on: true, name: n }); } } }));
  }
  /** وش يطلع: السؤال والسطر الصغير في اللوبي، وغيرها أيقونة مايك فوق */
  const voiceMini = (v) => !!v && (v.state === 'no' || (v.state === 'ready' && (J.ui.voiceHidden(v.link) || (J.state.seat && J.state.seat.linked))));
  const mic = (on) => send({ t: 'h:mic', on }), strip = J.ui.micStrip(mic), voiceAsk = J.ui.voiceAsk((o) => send({ t: 'h:voiceMe', ...o }));
  const voiceSheet = async () => {
    const x = J.state.room.voice;
    if (x.state === 'ready') return J.ui.voiceSheet(x, J.state.seat, J.state.room.code, async () => { if (await J.dialog({ title: 'تقفل الغرفة الصوتية؟', text: 'بتنحذف من ديسكورد ويطلع كل اللي فيها.', ok: 'اقفلها', danger: true })) send({ t: 'h:voice', on: false }); }, mic);
    if (await J.dialog({ title: 'تفتح غرفة صوتية في ديسكورد؟', text: 'خاصة بهذي الجلسة، للي يلعبون عن بعد.', ok: 'افتحها' })) send({ t: 'h:voice', on: true });
  };
  const voiceIcon = (st) => { const v = st.room.voice; return voiceMini(v) || (v && v.state === 'ready' && (st.game || st.seat.linked)) ? J.ui.voiceButton(st.seat, voiceSheet, mic) : null; };
  /** «ناقصكم لاعبين؟» جنب المايك: يعلن الجلسة في روم «مين يلعب» بعد ما يأكد الهوست */
  const callUp = async () => {
    const c = J.state.call; if (!c || c.busy) return; J.sfx.play('tap');
    if (c.on) { if (await J.dialog({ title: 'اكتمل عددكم؟', text: 'جلستكم معلنة الحين في «مين يلعب» بديسكورد. إذا اكتفيتوا نقفل الإعلان.', ok: 'اكتفينا', cancel: 'خله' })) send({ t: 'h:call', on: false }); return; }
    if (await J.dialog({ title: 'ناقصكم لاعبين؟', text: 'كل ما زاد العدد زاد الحماس! نعلن جلستكم في روم «مين يلعب» بديسكورد مع رمزها، وأي واحد يشوفها يقدر يدخل معكم.', ok: 'يلا، نادهم', cancel: 'مو الحين' })) send({ t: 'h:call', on: true });
  };
  const callIcon = (st) => { const c = st.call; if (!c || (c.full && !c.on)) return null; const t = c.on ? 'جلستكم معلنة في ديسكورد' : 'ناقصكم لاعبين؟'; return h('button', { type: 'button', class: 'icon-btn voice-btn call-btn' + (c.on ? ' live' : c.busy ? ' busy' : ''), title: t, 'aria-label': t, disabled: !!c.busy, onclick: callUp }, J.icon('megaphone')); };
  const callManage = (st) => (st.call && (st.call.on || !st.call.full) ? btn('btn--block', 'megaphone', st.call.on ? 'جلستكم معلنة في ديسكورد' : 'ناقصكم لاعبين؟', { onclick: callUp, disabled: st.call.busy }) : null);
  const voiceManage = (st, cls) => (st.seat && st.seat.linked ? btn(cls, 'door', 'الغرفة الصوتية', { onclick: voiceSheet }) : null);
  /** غرفة ديسكورد الصوتية: نسأل الهوست أول ما يفتح الجلسة */
  function voiceCard(v, code) {
    const on = () => { J.sfx.play('tap'); send({ t: 'h:voice', on: true }); }, off = () => send({ t: 'h:voice', on: false });
    if (v.state === 'wait') return h('div', { class: 'card join-me' }, J.icon('hourglass'), h('b', { class: 'grow' }, 'ثواني وتكون غرفتكم جاهزة'));
    if (v.state === 'ready') return J.ui.voiceBar(v, J.state.seat, () => render(J.state));
    const bad = v.state === 'fail';
    return h('div', { class: 'card join-me' }, J.icon(bad ? 'alert' : 'mic'), h('div', { class: 'grow' }, h('b', null, bad ? 'ما قدرنا نفتح الغرفة الصوتية' : 'تبون غرفة صوتية خاصة في ديسكورد؟'), h('div', { class: 'muted' }, bad ? 'جرب مرة ثانية، أو كملوا بدونها' : 'للي يلعبون عن بعد. ما يدخلها إلا اللي معه رمز الجلسة')),
      h('div', { class: 'row-sm' }, btn('btn--primary btn--sm', bad ? 'refresh' : 'check', bad ? 'جرب' : 'إيه، افتحها', { onclick: on }), btn('btn--sm btn--ghost', null, 'لا', { onclick: off })));
  }
  /** المايك التلقائي: خيار يطلع قبل اللعبة وأثناءها */
  const autoCard = (a) => h('div', { class: 'card stack-sm' }, h('button', { type: 'button', class: 'switch' + (a.on ? ' on' : ''), role: 'switch', 'aria-checked': String(a.on), onclick: () => { J.sfx.play('tap'); send({ t: 'h:autoMic', on: !a.on }); } }, h('i'), h('span', null, h('b', null, 'مايك تلقائي'), h('div', { class: 'muted' }, a.text))),
    a.on && a.missing.length ? h('div', { class: 'note note--warn' }, J.icon('alert'), h('span', null, 'ما ربطوا صوتهم للحين، فما نقدر نكتمهم: ' + a.missing.join('، '))) : null);
  /* ضغطة الهوست في صفحته تفعل صوت لوحة اللعب بعد */
  document.addEventListener('pointerdown', () => { const f = J.$('.mine-frame'); try { if (f) f.contentWindow.Jalsa.sfx.unlock(); } catch (e) { /* لسه ما حملت */ } });

  function games(st) {
    const online = st.room.players.filter((p) => p.online).length;
    if (tourSel) return tourPicker(online);
    const all = J.cfg.games.filter((g) => online >= g.minPlayers).map((g) => g.id);
    return h('div', { class: 'card stack' }, h('div', { class: 'row' }, h('h3', { class: 'grow' }, J.icon('play'), 'اختار اللعبة'),
      btn('btn--gold', 'trophy', 'ابدا جولة ألعاب', { disabled: all.length < 2, title: all.length < 2 ? 'تحتاج لاعبين أكثر' : 'ألعاب ورا بعض وبطل واحد في الأخير', onclick: () => setTour(all) })),
      h('div', { class: 'games-grid' }, J.cfg.games.map((g) => {
        const few = online < g.minPlayers;
        return h('button', { class: 'game-tile', disabled: few, onclick: () => { J.sfx.play('tap'); send({ t: g.needsTeams ? 'h:pickTeams' : 'h:startGame', gameId: g.id }); } },
          h('span', { class: 'ic-badge' }, J.icon(g.icon)),
          h('span', { class: 'grow' }, h('b', null, g.name), h('span', { class: 'muted' }, g.tagline),
            h('span', { class: 'game-meta' }, few ? `تحتاج ${g.minPlayers} لاعبين على الأقل` : `${g.rounds} جولات${g.needsTeams ? '، فرق' : ''}`), few ? null : timeTag(g, online)));
      })));
  }

  /* ───────── أثناء اللعبة ───────── */
  function gameMain(st) {
    const g = st.game, t = st.room.tour, lastGame = t && t.i + 1 >= t.games.length;
    const card = h('div', { class: 'card stack' }, t ? J.ui.tourStrip(t) : null,
      h('div', { class: 'row' }, h('div', { class: 'ic-badge' }, J.icon(g.icon)), h('div', { class: 'grow' }, h('div', { class: 'h2' }, g.name), h('div', { class: 'muted' }, g.stage === 'final' ? 'خلصت اللعبة' : `الجولة ${g.round} من ${g.totalRounds}`))));
    if (g.activeCount < g.minPlayers && g.stage !== 'final') card.append(h('div', { class: 'note note--warn' }, J.icon('alert'), `المتصلين ${g.activeCount} بس، واللعبة تحتاج ${g.minPlayers}. انتظرهم أو أنه اللعبة`));
    if (g.view && g.view.progress && g.view.progress.length && g.stage === 'play') card.append(J.statusRow(g.view.progress));
    const btns = h('div', { class: 'row act-bar' });
    if (g.stage === 'intro') btns.append(btn('btn--primary btn--lg grow', 'play', g.guide ? `الكل فهم؟ نبدا (${g.ready.length}/${g.activeCount})` : 'ابدا الجولة', { onclick: () => send({ t: 'h:skipIntro' }) }));
    if (g.stage === 'play') btns.append(btn('btn--lg grow', 'skip', (g.view && g.view.skipLabel) || (phone() ? 'كمل للي بعدها' : 'كمل للمرحلة اللي بعدها'), { disabled: !!(g.view && g.view.noSkip), onclick: () => send({ t: 'h:forceEnd' }) }));
    if (g.stage === 'reveal') btns.append(btn('btn--primary btn--lg grow', g.isLast ? 'trophy' : 'play', g.isLast ? 'اعرض النتيجة النهائية' : 'الجولة الجاية', { onclick: () => send({ t: 'h:next' }) }));
    if (g.stage === 'reveal' && g.auto) btns.append(btn('btn--lg', g.auto.held ? 'hourglass' : 'pause', g.auto.held ? 'شغل العداد' : 'وقف العداد', { onclick: () => send({ t: 'h:hold', on: !g.auto.held }) }));
    btns.append(btn(g.stage === 'final' ? 'btn--primary btn--lg grow' : 'btn--ghost btn--quit', 'exit', g.stage === 'final' ? (t ? (lastGame ? 'نتيجة الجولة النهائية' : 'ترتيب الجولة') : 'ارجع واختار لعبة ثانية') : 'أنه اللعبة', { onclick: async () => { if (g.stage === 'final' || await J.dialog({ title: 'تنهي اللعبة؟', text: t ? 'ما بتنحسب هذي اللعبة في الجولة، وتكملون الباقي.' : 'بترجعون لصفحة الألعاب، ونقاط الجلسة تبقى محفوظة.', ok: 'أنه اللعبة', danger: true })) send({ t: 'h:endGame' }); } }));
    card.append(btns);
    return card;
  }

  function render(st) {
    if (!slots.head) { root.textContent = '';
      const main = h('div', { class: 'host-main' }), side = h('div', { class: 'host-side' });
      order.forEach((n, i) => { const el = n === 'coach' ? coach : (slots[n] = h('div', { class: 'host-slot host-slot--' + n })); el.style.order = i; (TOP.includes(n) ? root : SIDE.includes(n) ? side : main).append(el); });
      root.prepend(strip); root.append(main, side); document.body.append(nav); setTab('play');
    }
    document.body.dataset.device = device; strip.sync(st.seat); voiceAsk(st.asks);
    const setup = !!(st.game && st.game.view && st.game.view.setup);                 // لعبة يجهزها الهوست أول (مثل مافيا)
    const phase = st.game ? 'g' + st.game.id + setup : st.room.pick ? 'pick' : st.room.tour ? 'tour' + st.room.tour.i : 'lobby';
    document.body.dataset.phase = st.game ? 'game' : st.room.pick ? 'pick' : st.room.tour ? 'tour' : 'lobby';
    const mine = st.mine, sg = st.game && st.game.stage;
    J.quiet = !!mine;
    document.body.dataset.mine = mine ? '1' : '';
    document.body.dataset.cols = mine || st.game || st.room.tour ? '2' : '1';
    document.body.dataset.act = sg === 'play' ? '' : st.game || st.room.tour || st.room.pick ? '1' : '';          // وقت اللعب نخفي أزرار التحكم من «لعبي» عشان ما تنضغط بالغلط
    nav.style.setProperty('--n', mine ? 4 : 3);
    if (phase !== lastPhase || (tab === 'mine' && !mine)) { lastPhase = phase; const t = mine && phase !== 'lobby' && !setup ? 'mine' : 'play'; if (tab !== t) setTab(t); }
    put('mine', [mine && mine.token], mine ? () => h('iframe', { class: 'mine-frame', title: 'لوحة لعبك', allow: 'autoplay', src: `/play?r=${st.room.code}&t=${mine.token}` }) : null);
    put('joinme', [mine, st.room.players.length], !st.game && !st.room.pick ? () => joinCard(st) : null);
    put('voice', [st.room.voice, st.room.code], st.room.voice && !voiceMini(st.room.voice) && !st.game && !st.room.pick && !st.room.tour ? () => voiceCard(st.room.voice, st.room.code) : null);
    put('automic', st.auto, st.auto ? () => autoCard(st.auto) : null);
    nav.children[2].lastChild.textContent = st.room.players.length || '';
    nav.children[1].lastChild.textContent = st.requests.length || '';
    const g = st.game, r = st.room;
    put('head', [r.code, phone(), r.voice, !!g, voiceMini(r.voice), st.seat, st.call], () => header(st));
    put('room', [r.code, J.origin, st.seat && st.seat.linked, st.call], phone() ? () => roomCard(st) : null);
    coach.sync(st);
    put('requests', [st.requests, st.joinTeams, r.teams], st.requests.length ? () => requests(st) : null);
    const mod = g && J.games[g.id];
    if (g && g.stage === 'play' && mod && mod.host && (mod.hostSafe || !g.hostPlays)) {
      const s = slots.gamePanel;
      if (s.__sig !== 'live') { s.textContent = ''; s.__key = null; s.__sig = 'live'; }
      mod.host(s, { view: g.view, game: g, state: st, act: J.hostAct, cfg: J.cfg });      // لوحة اللعبة (قبول/رفض) فوق باقي التحكم
    } else put('gamePanel', null, null);
    live(st);
    put('guide', g && [g.id, g.deadline], g && g.guide ? () => J.ui.guide(g) : g && g.notice ? () => J.ui.notice(g) : null);
    put('main', g && [g.id, g.stage, g.round, g.totalRounds, g.auto && g.auto.held, g.activeCount, g.ready, g.view && [g.view.progress, g.view.skipLabel, g.view.noSkip], r.players, r.tour && r.tour.i, phone()], g ? () => gameMain(st) : null);
    put('result', g && [g.stage, g.round, r.players, r.teams, r.achievements], g && g.stage === 'reveal' ? () => h('div', { class: 'card' }, J.ui.roundResult(g.roundResult, null, g.id)) : g && g.stage === 'final' ? () => h('div', { class: 'card' }, J.ui.final(g.final, g)) : null);
    put('tour', [J.ui.tourKey && r.tour && J.ui.tourKey(r), r.tour && r.tour.stage], !g && r.tour && !r.pick ? () => tourPanel(r.tour) : null);
    put('players', [!!g, r.players, r.teams, r.teamCount, r.allowRename, r.pick, !!r.tour], () => players(st));
    put('games', [r.players.filter((p) => p.online).length, r.teams.length, tourSel, tourMix], g || r.pick || r.tour ? null : () => games(st));
    const titled = Object.values(r.board).some((x) => x.length) || Object.keys(r.badges).length || Object.keys(r.achievements).length;
    put('titles', [r.board, r.badges, r.achievements, r.players, r.teams], !g && !r.tour && !r.pick && titled ? () => h('div', { class: 'card stack' }, h('h3', null, J.icon('trophy'), 'الألقاب والإنجازات'), J.ui.teamsBoard()) : null);
  }

  J.connect({
    role: 'host',
    hello: () => { const s = saved(); return s ? { t: 'host:resume', code: s.code, hostToken: s.hostToken } : { t: 'host:create' }; },
    onWelcome: (m) => { localStorage.setItem(KEY, JSON.stringify({ code: m.code, hostToken: m.hostToken })); J.resolveOrigin(); },
    onError: (msg) => {
      if (/السابقة/.test(msg)) { localStorage.removeItem(KEY); J.send({ t: 'host:create' }); }
      else J.toast(msg, 'warn');
    },
    onEnded: () => gone(),
    onState: render,
  });
})();
