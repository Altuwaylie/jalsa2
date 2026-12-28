/* واجهة «إلقطها» — اللاعب والشاشة الكبيرة ولوحة الهوست (قبول/رفض) */
(function () {
  const J = window.Jalsa, h = J.h;

  const teamOf = (id) => J.team(id) || { name: '', color: 'var(--team-0)', icon: 'users' };
  const teamBadge = (tid) => { const t = teamOf(tid); return h('span', { class: 'badge badge--team badge--auto', vars: { '--tc': t.color } }, J.teamIcon(t), t.name); };
  const playerChip = (id) => { const p = J.player(id); return h('span', { class: 'k-voter' }, J.avatar(p, 'sm'), p.name); };

  function clueList(v, empty) {
    const box = h('div', { class: 'clue-list' });
    if (!v.clues.length) box.append(h('div', { class: 'muted' }, empty || 'ما فيه تلميحات للحين'));
    v.clues.forEach((c) => box.append(h('span', { class: 'clue-chip', vars: { '--tc': teamOf(J.player(c.giverId).teamId).color } }, h('span', { class: 'n' }, c.n), c.text)));
    return box;
  }
  function wrongList(v) {
    if (!v.wrongGuesses || !v.wrongGuesses.length) return null;
    return h('div', { class: 'row-sm', style: 'justify-content:center;flex-wrap:wrap' }, h('span', { class: 'muted' }, 'تخمينات غلط:'), ...v.wrongGuesses.map((g) => h('span', { class: 'badge badge--wait' }, J.icon('x'), g.text)));
  }
  function oneWordInput(placeholder, label, onSend, loose) {
    const inp = h('input', { class: 'input', maxlength: 18, placeholder, autocomplete: 'off', 'aria-label': label });
    const err = h('div', { class: 'badge badge--wait badge--auto hidden' });
    const btn = h('button', { class: 'btn btn--primary btn--lg btn--block' }, J.icon('send'), label);
    const go = () => {
      const t = inp.value.trim();
      if (!t) return inp.focus();
      if (!loose && /\s/.test(t)) { err.textContent = 'كلمة وحدة بس'; err.classList.remove('hidden'); return; }
      err.classList.add('hidden'); onSend(t); inp.value = '';
    };
    btn.onclick = go; inp.addEventListener('keydown', (e) => e.key === 'Enter' && go());
    if (!loose) inp.addEventListener('input', () => err.classList.toggle('hidden', !/\s/.test(inp.value.trim())) || (/\s/.test(inp.value.trim()) && (err.textContent = 'كلمة وحدة بس')));
    return h('div', { class: 'stack-sm' }, inp, err, btn);
  }

  /** نص السؤال (للأنواع الرقمية/المتقاربة فقط) — علني للجميع، والإجابة سرية */
  const promptBar = (v) => (v.prompt ? h('div', { class: 'card card--raised center', style: 'font-size:1.15em;font-weight:700' }, J.icon('target'), ' ', v.prompt) : h('span', { class: 'hidden' }));
  const secretLabel = (v) => (v.kind === 'word' ? 'الكلمة السرية' : 'الجواب السري');

  function revealBlock(v, tv) {
    const r = v.result || {};
    const box = h('div', { class: 'stack center', style: 'width:100%;align-items:center' });
    box.append(promptBar(v), h('div', { class: 'muted' }, v.kind === 'word' ? 'الكلمة كانت' : 'الجواب كان'), h('div', { class: 'secret-word', style: 'border-style:solid' }, v.word));
    if (r.success) box.append(h('div', { class: 'win-banner' }, J.icon('check-circle'), `${J.player(r.guesserId).name} لقطها من التلميح رقم ${r.clues} (+${r.points})`));
    else box.append(h('div', { class: 'badge badge--wait badge--auto' }, J.icon('alert'), r.reason === 'forced' ? 'الهوست أنهى الجولة' : 'محد لقطها هالجولة'));
    box.append(clueList(v, 'ما فيه ولا تلميح'));
    box.append(h('details', { class: 'fold', open: tv ? null : '' }, h('summary', null, J.icon('info'), 'وش صار دور بدور'), J.ui.review(v.review || [], { max: tv ? 4 : 0 })));
    return box;
  }

  J.games.ilqatha = {
    guide: {
      goal: 'واحد من فريقك يشوف كلمة سرية ويلمح لها بكلمة وحدة، وأنتم تلقطونها.',
      steps: [
        { icon: 'bulb', text: 'اللي يلمح معه 30 ثانية يكتب كلمة وحدة. الهوست يوافق عليها، ولو هو يلعب معكم الموقع يفحصها لحاله.' },
        { icon: 'target', text: 'الفريق معه 45 ثانية وتخمين واحد بس، فتفاهموا قبل ترسلون.' },
        { icon: 'users', text: 'غلطتوا؟ الدور يروح للفريق الثاني وتبقى التلميحات والتخمينات قدامه. والكلمة تستمر لين أحد يلقطها.' },
      ],
      win: 'من أول تلميح 3 نقاط، ومن الثاني 2، وبعدها نقطة. وكل جولة يبدا فريق غير، ويلمح لاعب غير.',
    },
    coach(v, role, me) {
      if (v.stage === 'reveal') return null;
      const giver = J.player(v.giverId).name, team = teamOf(v.teamId).name;
      const mate = v.guesserIds.includes(me), isGiver = v.giverId === me;
      if (role === 'host') return v.phase === 'review' ? { text: 'التلميح عندك: يمشي أو لا؟', sub: 'ارفضه لو فيه الكلمة نفسها أو أكثر من كلمة', icon: 'ballot', mine: true } : { text: v.phase === 'clue' ? `${giver} يكتب التلميح` : `${team} يخمنون`, icon: 'hourglass' };
      if (v.phase === 'clue') {
        if (isGiver) return v.rejects ? { text: 'الهوست رفض تلميحك، اكتب غيره', sub: 'كلمة وحدة بس، وبدون الكلمة السرية', icon: 'alert', mine: true } : { text: 'لمح لفريقك بكلمة وحدة', sub: 'لا تكتب الكلمة السرية ولا شي منها', icon: 'bulb', mine: true };
        return { text: mate ? `استعد، ${giver} يكتب لكم تلميح` : `${giver} يلمح لـ ${team}`, icon: 'hourglass' };
      }
      if (v.phase === 'review') return { text: isGiver ? 'تلميحك عند الهوست، لحظة' : 'الهوست يشوف التلميح', icon: 'hourglass' };
      if (mate && !v.guessLockedBy) return { text: 'خمنوا! لكم تخمين واحد بس', sub: 'تفاهموا، وواحد منكم يرسل', icon: 'target', mine: true };
      return { text: isGiver ? 'لا تتكلم! فريقك يخمن' : `${team} يخمنون الحين`, icon: 'target' };
    },
    player(root, ctx) {
      const v = ctx.view; if (!v) return;
      const me = ctx.me.id;
      const isGiver = v.giverId === me, isGuesser = v.guesserIds.includes(me);
      if (v.stage === 'reveal') { J.mountKeyed(root, 'reveal', () => { root.append(h('div', { class: 'card' }, revealBlock(v, false))); return () => {}; }, ctx); return; }
      const key = [v.turn, v.phase, isGiver ? 'g' : isGuesser ? 'm' : 'o', v.rejects, v.guessLockedBy ? 'L' : ''].join(':');
      J.mountKeyed(root, key, () => {
        const top = h('div', { class: 'card stack center' });
        const dyn = h('div', { class: 'stack' });
        root.append(top, dyn);
        top.append(teamBadge(v.teamId), promptBar(v));
        if (isGiver) {
          top.append(h('div', { class: 'muted' }, secretLabel(v) + ' (لا تقولها!)'), h('div', { class: 'secret-word' }, v.word));
          if (v.phase === 'clue') {
            top.append(oneWordInput('تلميحك بكلمة وحدة…', 'أرسل التلميح', (t) => ctx.act('clue', { text: t })));
          } else if (v.phase === 'review') top.append(h('div', { class: 'badge badge--wait badge--auto' }, J.icon('hourglass'), `تلميحك «${v.pending}» عند الهوست`));
        } else if (isGuesser) {
          if (v.phase === 'guess') {
            if (v.guessLockedBy) top.append(h('div', { class: 'badge badge--wait badge--auto' }, J.icon('lock'), v.guessLockedBy === me ? 'انرسل تخمينك' : `${J.player(v.guessLockedBy).name} خمن عن الفريق`));
            else top.append(oneWordInput(v.kind === 'word' ? 'تخمينك بكلمة وحدة…' : 'تخمينك (رقم أو كلمة)…', 'خمن', (t) => ctx.act('guess', { text: t }), true));
          }
        }
        return (c) => {
          const vv = c.view;
          dyn.textContent = '';
          dyn.append(h('div', { class: 'card stack' }, h('h3', null, J.icon('bulb'), 'التلميحات'), clueList(vv)));
          const w = wrongList(vv); if (w) dyn.append(w);
          if (vv.timer) dyn.append(h('div', { class: 'card' }, J.ui.timer(vv.timer, false)));
        };
      }, ctx);
    },

    tv(root, ctx) {
      const v = ctx.view; if (!v) return;
      if (v.stage === 'reveal') { J.mountKeyed(root, 'reveal', () => { root.append(revealBlock(v, true)); return () => {}; }, ctx); return; }
      J.mountKeyed(root, 'play:' + v.turn, () => {
        const head = h('div', { class: 'row', style: 'justify-content:center' });
        const clues = h('div', { style: 'width:100%' });
        const timer = h('div', { style: 'width:100%' });
        const wrong = h('div');
        root.append(head, clues, timer, wrong);
        const pbox = h('div', { style: 'width:100%' }); root.prepend(pbox);
        return (c) => {
          const vv = c.view;
          pbox.textContent = ''; pbox.append(promptBar(vv));
          head.textContent = ''; head.append(teamBadge(vv.teamId), h('span', { class: 'badge badge--auto' }, `المحاولة ${vv.turn}`));
          clues.textContent = ''; clues.append(clueList(vv));
          timer.textContent = ''; timer.append(J.ui.timer(vv.timer, true));
          wrong.textContent = ''; const w = wrongList(vv); if (w) wrong.append(w);
        };
      }, ctx);
    },

    /** لوحة الهوست: الكلمة السرية + التلميح المعلق + قبول/رفض */
    host(root, ctx) {
      const v = ctx.view; if (!v || v.stage !== 'play') return;
      J.mountKeyed(root, 'host:' + v.turn, () => {
        const box = h('div', { class: 'card stack card--raised' });
        root.append(box);
        return (c) => {
          const vv = c.view;
          box.textContent = '';
          if (vv.appeal) box.append(h('div', { class: 'note note--warn', style: 'display:flex;align-items:center;gap:10px;flex-wrap:wrap' }, h('span', { class: 'grow' }, `${J.player(vv.appeal.id).name} قال «${vv.appeal.text}» وانحسبت غلط`), h('button', { class: 'btn btn--gold', onclick: () => J.hostAct('count') }, J.icon('check'), 'لا، احسبها صح')));
          box.append(h('div', { class: 'row between' }, h('h3', null, J.icon('target'), 'قرارات الهوست'), teamBadge(vv.teamId)), promptBar(vv),
            h('div', { class: 'muted' }, secretLabel(vv) + ' (تطلع لك أنت بس):'), h('div', { class: 'secret-word' }, vv.word || '—'));
          if (vv.phase === 'review' && vv.pending) {
            box.append(h('div', { class: 'muted' }, `${J.player(vv.giverId).name} كتب هالتلميح، يمشي؟`), h('div', { class: 'secret-word', style: 'border-color:var(--c-accent)' }, vv.pending),
              h('div', { class: 'row' },
                h('button', { class: 'btn btn--primary btn--lg grow', onclick: () => J.hostAct('approve') }, J.icon('check'), 'يمشي'),
                h('button', { class: 'btn btn--danger btn--lg grow', onclick: () => J.hostAct('reject') }, J.icon('x'), 'ما يمشي')),
              J.ui.timer(vv.timer, false));
          } else box.append(h('div', { class: 'badge badge--auto' }, J.icon('hourglass'), vv.phase === 'clue' ? 'ننتظر التلميح' : 'الفريق يخمن'), J.ui.timer(vv.timer, false));
          box.append(clueList(vv)); const w = wrongList(vv); if (w) box.append(w);
        };
      }, ctx);
    },
  };
})();
