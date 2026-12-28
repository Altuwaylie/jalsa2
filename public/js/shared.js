/* shared.js — مكونات عرض مشتركة بين الشاشة الكبيرة وجهاز اللاعب والهوست */
(function () {
  const J = window.Jalsa;
  const h = J.h;
  const ui = (J.ui = {});

  /** {teamId:[{titleId,playerIds}]} → {playerId:[titleId]} */
  ui.titlesByPlayer = (obj) => {
    const out = {};
    for (const list of Object.values(obj || {})) for (const { titleId, playerIds } of list) {
      for (const pid of playerIds) (out[pid] = out[pid] || []).push(titleId);
    }
    return out;
  };

  /**
   * لوحة الفرق: داخل كل فريق الأعضاء مع ألقابهم (لا ترتيب رقمي).
   * opts: { ids: Set|null، titles: {pid:[titleId]}|null (null = الألقاب الحية الدائمة)،
   *         temp: {key, seconds} (شارات مؤقتة تختفي)، deltas، points، mine }
   */
  ui.teamsBoard = (opts = {}) => {
    const room = J.state.room;
    const grid = h('div', { class: 'teams-grid' });
    const life = opts.temp ? J.lifeLeft(opts.temp.key, opts.temp.seconds) : null;
    for (const t of room.teams) {
      const members = room.players.filter((p) => p.teamId === t.id && (!opts.ids || opts.ids.has(p.id)));
      const col = h('div', { class: 'team-col', vars: { '--tc': t.color } },
        h('header', null, J.teamIcon(t), h('span', { class: 'grow' }, t.name), room.teams.length > 1 ? h('span', { class: 'count' }, members.length) : null));
      if (!members.length) col.append(h('div', { class: 'muted center' }, 'ما فيه أحد للحين'));
      for (const p of members) {
        const titles = opts.titles ? (opts.titles[p.id] || []).map((id) => J.titleChip(id, 1, life)) : J.playerTitles(p.id);
        titles.push(...J.playerAchievements(p.id, opts.achievements ? opts.achievements[p.id] || [] : null));
        const delta = opts.deltas && opts.deltas[p.id] != null ? opts.deltas[p.id] : null;
        col.append(h('div', { class: 'member' + (opts.mine === p.id ? ' me' : '') },
          J.avatar(p, 'sm', true),
          h('span', { class: 'nm' }, p.name), J.emblems(p),
          h('span', { class: 'titles' }, titles),
          delta != null && J.cfg.display.showPointsOnReveal ? h('span', { class: 'delta' }, (delta > 0 ? '+' : '') + delta) : null,
          opts.points && J.cfg.display.showPointsOnReveal ? h('span', { class: 'delta' }, opts.points[p.id] || 0) : null));
      }
      grid.append(col);
    }
    return grid;
  };

  /** نتيجة الجولة: نقاط الجولة + ألقاب الجولة (مؤقتة بجانب الاسم) */
  ui.roundResult = (rr, mine) => {
    const ids = new Set(Object.keys(rr.deltas));
    return h('div', { class: 'stack slide-up' },
      h('h3', null, J.icon('trophy'), 'نتيجة الجولة ' + rr.round),
      ui.teamsBoard({ ids, titles: ui.titlesByPlayer(rr.titles), deltas: rr.deltas, mine, achievements: rr.achievements || {} }));
  };

  /** النتيجة النهائية للعبة */
  ui.final = (fin, game, mine) => {
    const room = J.state.room;
    const wrap = h('div', { class: 'stack slide-up', style: 'width:100%' });
    if (fin.winners.length) {
      const names = fin.winners.map((id) => { const t = J.team(id); return t ? t.name : ''; }).join(' و ');
      wrap.append(h('div', { class: 'win-banner center' }, J.icon('trophy'), (fin.winners.length > 1 ? 'تعادل بين ' : 'الفايز: ') + names));
    } else if (room.teams.length === 1) {
      wrap.append(h('div', { class: 'win-banner center' }, J.icon('trophy'), 'ترتيب ' + game.name));
    } else {
      wrap.append(h('div', { class: 'win-banner center' }, J.icon('trophy'), 'تعادل!'));
    }
    if (room.teams.length > 1 && J.cfg.display.showPointsOnReveal) {
      wrap.append(h('div', { class: 'row', style: 'justify-content:center' }, room.teams.map((t) =>
        h('span', { class: 'badge badge--team badge--auto', vars: { '--tc': t.color, 'font-size': '1em' } }, J.teamIcon(t), `${t.name}: `, h('b', null, String(fin.teamPoints[t.id] || 0))))));
    }
    wrap.append(ui.finalBoard(fin, mine));
    return wrap;
  };

  /** شاشة مقدمة الجولة */
  ui.intro = (game) => h('div', { class: 'tv-stage' },
    h('div', { class: 'ic-badge pop', style: '--icon-xl:clamp(90px,9vw,160px)' }, J.icon(game.icon)),
    h('div', { class: 'tv-hero' }, game.name),
    h('div', { class: 'badge badge--accent badge--auto', style: 'font-size:1.1em' }, game.isLast && game.totalRounds > 1 ? 'الجولة الأخيرة' : `الجولة ${game.round} من ${game.totalRounds}`));

  /** إعلان بارز قبل الجولة (مثل عقوبة جرهم): يطلع لحاله على كل الشاشات مع عد تنازلي */
  ui.notice = (game) => { const n = game.notice; return h('div', { class: 'notice', role: 'alert' },
    h('div', { class: 'notice-kicker' }, J.icon('alert'), n.kicker),
    h('div', { class: 'notice-ic' }, J.icon(n.icon)),
    h('div', { class: 'notice-title' }, n.title),
    h('p', { class: 'notice-text' }, n.text),
    h('div', { class: 'notice-left' }, 'تبدا الجولة بعد ', h('span', { class: 'timer', 'data-deadline': game.deadline }))); };

  /**
   * شاشة الشرح أول كل لعبة. النص من Jalsa.games.<id>.guide = { goal, steps: [{ icon, text }], win }
   * (اختياري: لو اللعبة ما عرفته نعرض وصفها القصير)
   */
  ui.guide = (game, tv) => {
    const g = (J.games[game.id] || {}).guide || { goal: (J.cfg.games.find((x) => x.id === game.id) || {}).tagline || '', steps: [] };
    const left = h('span', { class: 'timer', 'data-deadline': game.deadline });
    return h('div', { class: 'guide' + (tv ? ' guide--tv' : ' card') },
      h('div', { class: 'guide-head' }, h('div', { class: 'ic-badge' }, J.icon(game.icon)), h('div', { class: 'grow' }, h('div', { class: 'guide-kicker' }, 'كيف نلعب'), h('div', { class: 'guide-name' }, game.name)), h('div', { class: 'guide-left' }, left, h('small', null, 'ثانية ونبدا'))),
      h('p', { class: 'guide-goal' }, g.goal),
      h('ol', { class: 'guide-steps' }, g.steps.map((s) => h('li', null, J.icon(s.icon), h('span', null, s.text)))),
      g.win ? h('div', { class: 'guide-win' }, J.icon('trophy'), h('span', null, g.win)) : null);
  };

  /**
   * شريط التوجيه: يقول لكل واحد وش المطلوب منه الحين. النص من Jalsa.games.<id>.coach(view, role, meId)
   * يرجع { text, sub, icon, mine }. mine = الدور عليك أنت (لون أقوى واهتزاز خفيف بالجوال).
   */
  ui.coachFor = (state, role, meId) => {
    const g = state.game, r = state.room;
    if (!g && r.pick) {
      const p = r.players.find((x) => x.id === meId), t = p && J.team(p.teamId), name = ui.gameInfo(r.pick.gameId).name;
      if (role === 'player') return t ? { text: `أنت مع ${t.name}`, sub: r.pick.free ? 'تقدر تغير فريقك قبل يبدا الهوست' : 'ننتظر الباقين والهوست يبدا', icon: 'check-circle' } : { text: 'اختار فريقك', sub: `${name} تنلعب فرق. اختار زين، ما تقدر تغير بعدين إلا إذا سمح الهوست`, icon: 'users', mine: true };
      return role === 'tv' ? { text: 'اختاروا فرقكم من جوالاتكم', sub: `الحين بنلعب ${name}`, icon: 'users' } : { text: 'اللاعبين يختارون فرقهم', sub: 'تقدر تنقل أي واحد بنفسك', icon: 'users' };
    }
    if (!g && r.tour) {
      if (r.tour.stage === 'done') return { text: 'خلصت الجولة! شوفوا البطل والألقاب', icon: 'trophy' };
      if (r.tour.stage !== 'standing') return { text: r.tour.stage === 'opener' ? 'جولة الألعاب بتبدا، استعدوا' : 'اللعبة الجاية جاية', icon: 'play' };
      return role === 'host' ? { text: 'ابدا اللعبة الجاية لما تجهزون', icon: 'play', mine: true } : { text: 'ننتظر الهوست يبدا اللعبة الجاية', icon: 'hourglass' };
    }
    if (!g) return null;
    if (g.stage === 'intro') return g.guide || g.notice ? null : { text: `الجولة ${g.round} بتبدا، استعدوا`, icon: 'play' };
    if (g.stage === 'final') return { text: 'خلصت اللعبة! شوفوا الترتيب والألقاب', icon: 'trophy' };
    if (role === 'player' && !g.participant) return null;
    const mod = J.games[g.id];
    const c = g.view && mod && mod.coach ? mod.coach(g.view, role, meId) : null;
    if (c) return c;
    if (g.stage === 'reveal') {
      const what = g.isLast ? 'النتيجة النهائية' : 'الجولة الجاية';
      if (g.auto && !g.auto.held) return { text: 'هذي نتيجة الجولة', sub: `${what} ${g.isLast ? 'بتطلع' : 'بتبدا'} لحالها`, icon: 'trophy' };
      return { text: role === 'host' ? `اضغط زر ${what} لما تجهزون` : 'هذي نتيجة الجولة، ننتظر الهوست يكمل', icon: 'trophy', mine: role === 'host' };
    }
    return g.view && g.view.phaseLabel ? { text: g.view.phaseLabel, icon: 'info' } : null;
  };
  ui.coach = (role) => {
    const el = h('div', { class: 'coach hidden', role: 'status', 'aria-live': 'polite' });
    let last = '';
    el.sync = (state, meId) => {
      const c = ui.coachFor(state, role, meId), g = state.game, talk = g && g.view && g.view.discussion;
      const auto = c && g && g.stage === 'reveal' && g.auto && !g.auto.held && !(talk && !talk.done) ? g.auto : null;      // عداد الجولة الجاية
      const key = c ? [state.game && state.game.stage, state.game && state.game.round, c.text, c.sub, c.mine, auto && auto.endsAt].join('|') : '';
      if (key === last) return;
      last = key;
      el.classList.toggle('hidden', !c);
      el.textContent = '';
      if (!c) return;
      el.className = 'coach' + (c.mine ? ' coach--mine' : '');
      el.append(h('span', { class: 'coach-ic' }, J.icon(c.icon || 'hand')), h('span', { class: 'grow' }, h('b', null, c.text), c.sub ? h('small', null, c.sub) : null));
      if (auto) el.append(h('span', { class: 'coach-next', 'data-deadline': auto.endsAt, 'data-tick': role === 'tv' ? '1' : '' }, Math.max(0, Math.ceil((auto.endsAt - J.now()) / 1000))));
      void el.offsetWidth; el.classList.add('coach--in');
      if (role !== 'host') J.sfx.play('coach');
      if (c.mine && role === 'player' && navigator.vibrate) { try { navigator.vibrate(70); } catch (e) { /* تجاهل */ } }
    };
    return el;
  };

  /**
   * مراجعة القبول/الرفض: items = [{ id (لاعب)، ok: true|false|null، text، reason }]
   * opts.max لتقليص العدد على الشاشة الكبيرة (تقدم الأحكام الحاسمة أولا)
   */
  /** عداد متزامن: t = {endsAt,total} أو {paused:true,remainingMs,total}. big = للشاشة الكبيرة */
  ui.timer = (t, big) => {
    if (!t) return h('span');
    if (t.paused) {
      return h('div', { class: 'timer-box paused' }, h('div', { class: big ? 'big-timer' : 'mid-timer' }, Math.ceil(t.remainingMs / 1000)), h('div', { class: 'muted row-sm', style: 'justify-content:center' }, J.icon('hourglass'), 'الوقت واقف'));
    }
    const num = h('div', { class: big ? 'big-timer' : 'mid-timer', 'data-deadline': t.endsAt, 'data-total': t.total, 'data-tick': big ? '1' : '' });
    const bar = h('div', { class: 'pbar', 'data-deadline': t.endsAt, 'data-total': t.total }, h('i'));
    return h('div', { class: 'timer-box' }, num, bar);
  };

  ui.review = (items, opts = {}) => {
    const box = h('div', { class: 'review' });
    let list = items || [];
    if (opts.max && list.length > opts.max) {
      const weight = (i) => (i.ok === false ? 0 : i.ok === true ? 1 : 2);
      list = [...list].sort((a, b) => weight(a) - weight(b)).slice(0, opts.max);
    }
    list.forEach((it) => {
      const p = J.player(it.id);
      box.append(h('div', { class: 'review-row ' + (it.ok === true ? 'ok' : it.ok === false ? 'bad' : 'neutral') },
        J.icon(it.ok === true ? 'check-circle' : it.ok === false ? 'x-circle' : 'info'),
        h('span', { class: 'who-mini' }, J.avatar(p, 'sm'), p.name),
        h('span', { class: 'grow' }, h('div', { class: 'rt' }, it.text), h('div', { class: 'rr' }, it.reason))));
    });
    if (!list.length) box.append(h('div', { class: 'muted center' }, 'ما فيه شي نراجعه'));
    return box;
  };
})();
