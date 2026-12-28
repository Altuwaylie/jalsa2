/* واجهة «جرهم» — اللاعب والشاشة الكبيرة */
(function () {
  const J = window.Jalsa, h = J.h;
  const ROLE = {
    criminal: { label: 'مجرم', icon: 'flame', hint: 'مشي كروت المجرمين ولا تنكشف.' },
    citizen: { label: 'مواطن', icon: 'shield', hint: 'مشي كروت المواطنين واكشف المجرمين.' },
  };
  const CARD = { citizen: { label: 'مواطن', icon: 'shield' }, criminal: { label: 'مجرم', icon: 'flame' } };
  const name = (id) => J.player(id).name;
  const WIN = { citizens: 'فازوا المواطنين', criminals: 'فازوا المجرمين' };

  const cardEl = (type, onClick, big) => h(onClick ? 'button' : 'div', { class: 'game-card ' + type + (big ? ' big' : ''), onclick: onClick || null }, J.icon(CARD[type].icon), h('b', null, CARD[type].label));

  /** لوحة البطاقات المقرة + عداد الرفض + الموتى */
  function board(v) {
    const row = (type) => h('div', { class: 'board-row ' + type }, h('span', { class: 'board-lab row-sm' }, J.icon(CARD[type].icon), CARD[type].label),
      ...Array.from({ length: v.board.win }, (_, i) => h('span', { class: 'slot' + (i < v.board[type] ? ' on' : '') }, i < v.board[type] ? J.icon(CARD[type].icon) : '')));
    return h('div', { class: 'stack-sm' }, row('citizen'), row('criminal'),
      h('div', { class: 'row-sm', style: 'justify-content:center;flex-wrap:wrap' },
        h('span', { class: 'badge badge--auto' + (v.rejections ? ' badge--wait' : '') }, J.icon('x'), `مرات الرفض ${v.rejections} من ${v.maxRejections}`),
        v.forceNext ? h('span', { class: 'badge badge--wait badge--auto' }, J.icon('alert'), 'الرئيس الجاي يختار نائبه بدون تصويت') : null,
        ...v.revealedCards.map((c) => h('span', { class: 'badge badge--auto ' + (c.role === 'criminal' ? 'badge--wait' : 'badge--ok') }, J.icon(CARD[c.role].icon), `${name(c.id)}: ${CARD[c.role].label}`))));
  }

  /** رسالة كبيرة للجميع (شاشة منتصف) */
  const bigMsg = (title, sub, cls, icon) => h('div', { class: 'big-msg ' + (cls || '') }, icon ? J.icon(icon) : null, h('div', { class: 'big-msg__t' }, title), sub ? h('div', { class: 'big-msg__s' }, sub) : null);
  const govLine = (pid, aid) => `الرئيس ${name(pid)} والنائب ${name(aid)}`;

  function tile(id, v) {
    const dead = !v.alive.includes(id);
    return h('div', { class: 'avatar-tile' + (dead ? ' dead' : '') + (v.presidentId === id ? ' lead' : '') + (v.expelTarget === id && v.stage === 'expel_vote' ? ' bar' : '') },
      J.avatar(J.player(id)), h('span', null, name(id)),
      dead ? h('small', null, 'طلع') : null,
      v.presidentId === id ? h('small', { class: 'row-sm' }, J.icon('crown', 14), 'الرئيس') : null,
      v.assistantId === id ? h('small', { class: 'row-sm' }, J.icon('key', 14), 'النائب') : null);
  }
  function pickList(ids, onPick) {
    const g = h('div', { class: 'pick-grid' });
    ids.forEach((id) => g.append(h('button', { class: 'opt', onclick: () => { J.sfx.play('tap'); onPick(id); } }, J.avatar(J.player(id), 'sm'), name(id))));
    return g;
  }
  const yesNo = (onYes, onNo, yl, nl) => h('div', { class: 'row' },
    h('button', { class: 'btn btn--primary btn--lg grow', onclick: onYes }, J.icon('check'), yl), h('button', { class: 'btn btn--danger btn--lg grow', onclick: onNo }, J.icon('x'), nl));

  function voteBreakdown(lv) {
    if (!lv) return null;
    if (lv.forced) return h('div', { class: 'badge badge--wait badge--auto' }, J.icon('alert'), 'مشت بدون تصويت بعد رفضين');
    const chip = (x) => h('span', { class: 'k-voter' }, J.avatar(J.player(x.id), 'sm'), name(x.id));
    return h('div', { class: 'stack-sm' },
      h('div', { class: 'badge badge--auto ' + (lv.accepted ? 'badge--ok' : 'badge--wait') }, J.icon(lv.accepted ? 'check-circle' : 'x-circle'), `الحكومة ${lv.accepted ? 'مشت' : 'انرفضت'}: ${lv.yes} موافق و${lv.no} معترض${lv.tieAccept && lv.accepted ? ' (التعادل يمشيها)' : ''}`),
      !lv.votes.some((x) => x.accept) ? null : h('div', { class: 'row-sm', style: 'flex-wrap:wrap' }, h('span', { class: 'muted' }, 'وافقوا:'), ...lv.votes.filter((x) => x.accept).map(chip)),
      !lv.votes.some((x) => !x.accept) ? null : h('div', { class: 'row-sm', style: 'flex-wrap:wrap' }, h('span', { class: 'muted' }, 'اعترضوا:'), ...lv.votes.filter((x) => !x.accept).map(chip)));
  }

  function penaltyNote(p) {
    if (!p) return null;
    if (p.type === 'skip') return h('div', { class: 'badge badge--wait badge--auto' }, J.icon('skip'), `عقوبة: راح دور الرئيس ${name(p.skipped)}`);
    if (p.type === 'peek' && p.viewer) return h('div', { class: 'badge badge--wait badge--auto' }, J.icon('eye'), `${name(p.viewer)} شاف كرت ${name(p.target)}`);
    if (p.type === 'kill' && p.target) return h('div', { class: 'badge badge--wait badge--auto' }, J.icon('x-circle'), `عقوبة: طلع ${name(p.target)} من اللعبة`);
    if (p.type === 'expel' && p.target) return h('div', { class: 'badge badge--wait badge--auto' }, J.icon('exit'), p.expelled === undefined ? `تصويت على طرد ${name(p.target)}` : (p.expelled ? `انطرد ${name(p.target)} (${p.yes} ضد ${p.no})` : `ما انطرد ${name(p.target)} (${p.yes} ضد ${p.no})`));
    return null;
  }

  /** شاشة منتصف: تحديد الرئيس والنائب / مرفوضة */
  function announceBlock(v) {
    if (v.stage === 'rejected') {
      const g = v.rejectedGov;
      return bigMsg('مرفوضة', g ? govLine(g.presidentId, g.assistantId) : null, 'danger', 'x-circle');
    }
    if (v.announceKind === 'reselect') {
      return bigMsg(`الرئيس الجديد ${name(v.presidentId)}`, v.forceNext ? 'بيختار نائبه وتمشي الحكومة بدون تصويت' : 'والحين يختار نائبه', 'accent', 'crown');
    }
    // لو فيه عقوبة تنفذت، نتيجتها تطلع مع إعلان الرئيس عشان الكل يعرف وش صار
    return h('div', { class: 'stack-sm', style: 'width:100%;align-items:center' }, penaltyNote(v.penalty), bigMsg(`الرئيس ${name(v.presidentId)}`, 'والحين يختار نائبه', 'accent', 'crown'));
  }

  /** الكشف: إعلان البطاقة النهائية بحماس ثم فترة النقاش 120 ث (الجزء الديناميكي فقط يعاد رسمه) */
  function revealBlock(v, tv) {
    const r = v.result;
    const box = h('div', { class: 'stack', style: 'width:100%;align-items:center' });
    if (r.enacted) box.append(bigMsg(r.enacted === 'citizen' ? 'طلع كرت مواطنين!' : 'طلع كرت مجرمين!',
      r.enacted === 'citizen' ? 'المواطنين قربوا من الفوز' : 'المجرمين قربوا من الفوز، مين السبب؟', r.enacted === 'citizen' ? 'ok' : 'danger', CARD[r.enacted].icon));
    else box.append(h('div', { class: 'badge badge--wait badge--auto' }, J.icon('alert'), 'خلصت الجولة بدون كرت'));
    const disc = h('div', { class: 'stack-sm', style: 'width:100%;align-items:center' });
    box.append(...[disc, board(v), voteBreakdown(v.lastVote), penaltyNote(v.penalty)].filter(Boolean));
    if (v.pendingPenalty) box.append(h('div', { class: 'badge badge--wait badge--auto' }, J.icon('alert'), 'فيه عقوبة تنتظر الرئيس الجديد'));
    if (r.over) {
      box.append(h('div', { class: 'win-banner' }, J.icon('crown'), `${WIN[r.over.winner]} ${r.over.how === 'cards' ? 'بالكروت' : 'لأن الطرف الثاني طلع كله'}`),
        h('div', { class: 'pick-grid' }, ...r.over.roles.map((x) => h('div', { class: 'avatar-tile' }, J.avatar(J.player(x.id)), h('span', null, name(x.id)), h('small', { class: 'row-sm' }, J.icon(ROLE[x.role].icon, 14), ROLE[x.role].label)))));
    }
    if (!tv) box.append(h('details', { class: 'fold' }, h('summary', null, J.icon('info'), 'وش صار بالجولة'), J.ui.review(v.review || [], { max: 0 })));
    box.updateDisc = (vv) => {
      disc.textContent = '';
      const d = vv.discussion;
      if (!d) return;
      if (d.done) disc.append(bigMsg('خلص وقت النقاش', 'ننتظر الهوست يبدا الجولة الجاية', 'wait', 'hourglass'));
      else disc.append(J.ui.timer({ endsAt: d.endsAt, total: d.total }, tv));
    };
    box.updateDisc(v);
    return box;
  }
  const mountReveal = (root, ctx, tv, me) => J.mountKeyed(root, 'reveal:' + ctx.view.round, () => {
    const rb = revealBlock(ctx.view, tv);
    root.append(...[me ? roleStrip(me) : null, tv ? h('div', { style: 'width:100%;font-size:.65em' }, rb) : h('div', { class: 'card' }, rb)].filter(Boolean));
    return (c) => rb.updateDisc(c.view);
  }, ctx);

  J.games.jurhum = {
    guide: {
      goal: 'بينكم مجرمين اثنين متخفين، والباقين مواطنين. كل واحد يشوف دوره على جواله، والباقي تخمين وكلام ومراوغة.',
      steps: [
        { icon: 'crown', text: 'كل جولة فيها رئيس يختار نائبه، والباقين يوافقون أو يعترضون.' },
        { icon: 'x', text: 'الرئيس يسحب 3 كروت ويرمي واحد، والنائب يرمي واحد، والباقي يطلع للكل.' },
        { icon: 'users', text: 'بعد كل كرت معكم دقيقتين نقاش: مين تشكون فيه؟' },
        { icon: 'alert', text: 'كل كرت مجرمين يجيب عقوبة عشوائية بداية الجولة اللي بعدها، وما تتكرر.' },
      ],
      win: 'أول فريق يجمع 5 كروت يفوز. والمواطنين يفوزون بعد لو طلعوا كل المجرمين.',
    },
    coach(v, role, me) {
      const P = name(v.presidentId), A = v.assistantId ? name(v.assistantId) : '', m = v.me || {};
      const out = role === 'player' && m.alive === false;
      const watch = (text, sub, icon) => ({ text, sub, icon: icon || 'eye' });
      if (v.stage === 'reveal') {
        if (v.result && v.result.over) return watch('انكشفت الأدوار! شوفوا مين كان مين', null, 'trophy');
        if (v.discussion && !v.discussion.done) return { text: 'تناقشوا: مين تشكون فيه؟', sub: role === 'host' ? 'تقدر تبدا الجولة الجاية متى ما تبي' : 'ليش طلع هالكرت؟ اسألوا الرئيس والنائب', icon: 'users', mine: !out && role === 'player' };
        return null;
      }
      if (out) return watch('أنت برا اللعبة، تفرج وخلك ساكت', null, 'moon');
      switch (v.stage) {
        case 'announce': return m.isPresident ? { text: 'أنت الرئيس! جهز نائبك', icon: 'crown', mine: true } : watch(`الرئيس الحين ${P}`, 'بيختار نائبه بعد ثواني', 'crown');
        case 'rejected': return watch('انرفضت الحكومة', 'الدور يروح لرئيس جديد', 'x-circle');
        case 'nominate': return m.canNominate ? { text: 'اختار نائبك', sub: 'اختار واحد تثق فيه، الباقين بيصوتون عليكم', icon: 'crown', mine: true } : watch(`${P} يختار نائبه`, v.forceNext ? 'هالمرة بدون تصويت' : 'بعدها تصوتون عليهم', 'hourglass');
        case 'vote':
          if (m.canVote) return { text: `توافق على ${P} و${A}؟`, sub: 'اعترض لو تشك في واحد منهم', icon: 'ballot', mine: true };
          return role === 'player' ? watch(m.isPresident || m.isAssistant ? 'الباقين يصوتون عليكم' : 'وصل صوتك، ننتظر الباقين', null, 'hourglass') : watch('توافقون على هالحكومة؟', 'صوتوا من جوالاتكم، والتعادل يمشيها', 'ballot');
        case 'discard1': return m.hand ? { text: 'ارم كرت من الثلاثة', sub: 'الاثنين الباقية تروح لنائبك', icon: 'x', mine: true } : watch(`الرئيس ${P} يرمي كرت`, 'لا يقول وش عنده', 'hourglass');
        case 'discard2': return m.hand ? { text: 'ارم كرت من الاثنين', sub: 'اللي يبقى يطلع للكل', icon: 'x', mine: true } : watch(`النائب ${A} يرمي كرت`, 'والباقي يطلع لكم', 'hourglass');
        case 'pen_peek': return m.pen ? { text: 'عقوبة: اختار مين يشوف كرت مين', icon: 'eye', mine: true } : watch('عقوبة: كشف كرت', `${P} يختار مين يشوف كرت مين`, 'eye');
        case 'pen_kill': return m.pen ? { text: 'عقوبة: طلع واحد من اللعبة', sub: 'اختار اللي تشك فيه', icon: 'alert', mine: true } : watch('عقوبة: واحد بيطلع من اللعبة', `${P} يختار`, 'alert');
        case 'pen_expel': return m.pen ? { text: 'عقوبة: اختار واحد يصوتون على طرده', icon: 'exit', mine: true } : watch('عقوبة: تصويت طرد', `${P} يختار على مين`, 'exit');
        case 'expel_vote':
          if (role === 'host') return v.hostCanReveal ? { text: 'تقدر تكشف كرته للكل، بسرعة!', icon: 'eye', mine: true } : watch('يصوتون على الطرد', null, 'ballot');
          return m.canExpelVote ? { text: `نطرد ${name(v.expelTarget)}؟ صوت`, sub: 'لازم أغلبية، والتعادل يخليه', icon: 'ballot', mine: true } : watch(me && me === v.expelTarget ? 'التصويت عليك! دافع عن نفسك' : `التصويت على طرد ${name(v.expelTarget)}`, null, 'ballot');
        default: return null;
      }
    },
    player(root, ctx) {
      const v = ctx.view; if (!v || !v.me) return;
      const me = v.me;
      if (v.stage === 'reveal') return mountReveal(root, ctx, false, me);
      if (v.stage === 'announce' || v.stage === 'rejected') {
        J.mountKeyed(root, ['ann', v.stage, v.round, v.presidentId, v.rejections].join(':'), () => { root.append(roleStrip(me), announceBlock(v)); return () => {}; }, ctx); return;
      }
      const key = [v.stage, v.round, v.presidentId, v.assistantId, v.rejections, me.alive, me.canNominate, me.canVote, !!me.hand, me.pen, me.canExpelVote, v.revealedCards.length].join(':');
      J.mountKeyed(root, key, () => {
        const main = h('div', { class: 'card stack' });
        const act = h('div', { class: 'stack-sm' });
        const timer = h('div');
        main.append(act, timer);
        const pub = h('div', { class: 'card stack-sm' });
        root.append(roleStrip(me), h('div', { class: 'row-sm', style: 'justify-content:center;flex-wrap:wrap' },
          h('span', { class: 'badge badge--accent badge--auto' }, J.icon('crown'), 'الرئيس: ' + name(v.presidentId)), v.assistantId ? h('span', { class: 'badge badge--auto' }, J.icon('key'), 'النائب: ' + name(v.assistantId)) : null), main, pub);
        const wait = (t) => act.append(h('div', { class: 'muted center' }, t));
        if (!me.alive) wait('طلعت من اللعبة، تابعهم من الشاشة');
        else if (v.stage === 'nominate') {
          act.append(h('div', { class: 'muted' }, v.forceNext ? 'هالمرة النائب يمشي بدون تصويت' : v.attempt === 1 ? 'نائب الجولة اللي راحت ما ينختار' : 'المحاولة الثانية، وتقدر تختار أي أحد'));
          if (me.canNominate) act.append(pickList(me.nominees, (id) => ctx.act('nominate', { id })));
          else wait(`${name(v.presidentId)} يختار نائبه`);
        } else if (v.stage === 'vote') {
          act.append(bigMsg(govLine(v.presidentId, v.assistantId), null, 'accent', 'key'));
          if (me.canVote) act.append(yesNo(() => ctx.act('vote', { accept: true }), () => ctx.act('vote', { accept: false }), 'موافق', 'معترض'));
          else if (me.isPresident || me.isAssistant) wait('أنت من الحكومة، ما تصوت');
          else wait('وصل صوتك، ننتظر الباقين');
        } else if (v.stage === 'discard1' || v.stage === 'discard2') {
          const who = v.stage === 'discard1' ? 'الرئيس' : 'النائب', wid = v.stage === 'discard1' ? v.presidentId : v.assistantId;
          if (me.hand) act.append(bigMsg('ارم كرت', v.stage === 'discard1' ? 'اضغط الكرت اللي تبي ترميه، والاثنين الباقية تروح للنائب' : 'اضغط الكرت اللي تبي ترميه، والباقي يطلع للكل', 'accent', 'x'),
            h('div', { class: 'row', style: 'justify-content:center' }, ...me.hand.map((c, i) => cardEl(c, () => ctx.act('discard', { index: i })))));
          else act.append(bigMsg(`${who} ${name(wid)} يرمي كرت`, 'راقبوه زين', 'wait', 'hourglass'));
        } else if (v.stage === 'pen_peek') {
          if (me.pen) {
            let viewer = null;
            const box = h('div', { class: 'stack-sm' });
            const step1 = () => { box.textContent = ''; box.append(h('div', { class: 'muted' }, 'أول شي: مين بيشوف الكرت؟'), pickList(v.alive, (id) => { viewer = id; step2(); })); };
            const step2 = () => { box.textContent = ''; box.append(h('div', { class: 'muted' }, `كرت مين بيشوفه ${name(viewer)}؟`), pickList(v.alive.filter((x) => x !== viewer), (id) => ctx.act('peek', { viewer, target: id }))); };
            step1(); act.append(h('div', { class: 'badge badge--wait badge--auto' }, J.icon('eye'), 'خل واحد يشوف كرت واحد ثاني. الكل يعرف الأسماء بس'), box);
          } else wait(`${name(v.presidentId)} يختار مين يشوف كرت مين`);
        } else if (v.stage === 'pen_kill') {
          if (me.pen) act.append(h('div', { class: 'badge badge--wait badge--auto' }, J.icon('x-circle'), 'لازم تختار واحد يطلع من اللعبة'), pickList(v.alive.filter((x) => x !== me.id), (id) => ctx.act('kill', { id })));
          else wait(`${name(v.presidentId)} يختار واحد يطلع من اللعبة`);
        } else if (v.stage === 'pen_expel') {
          if (me.pen) act.append(h('div', { class: 'badge badge--wait badge--auto' }, J.icon('exit'), 'اختار واحد يصوتون على طرده'), pickList(v.alive.filter((x) => x !== me.id), (id) => ctx.act('expel', { id })));
          else wait(`${name(v.presidentId)} يختار واحد تصوتون على طرده`);
        } else if (v.stage === 'expel_vote') {
          act.append(h('div', { class: 'badge badge--wait badge--auto' }, J.icon('exit'), `تصويت على طرد ${name(v.expelTarget)}`));
          const rc = v.revealedCards.find((c) => c.id === v.expelTarget);
          if (rc) act.append(bigMsg(`كرت ${name(rc.id)}: ${CARD[rc.role].label}`, 'الهوست كشفه للكل', rc.role === 'criminal' ? 'danger' : 'ok', CARD[rc.role].icon));
          if (me.canExpelVote) act.append(yesNo(() => ctx.act('expelVote', { yes: true }), () => ctx.act('expelVote', { yes: false }), 'اطردوه', 'خلوه'));
          else if (me.id === v.expelTarget) act.append(h('div', { class: 'muted center' }, 'التصويت عليك أنت، فما تصوت'));
          else wait('ننتظر الباقين');
        }
        pub.append(board(v), h('div', { class: 'pick-grid', style: 'font-size:.8em' }, ...v.roster.map((id) => tile(id, v))));
        if (me.seen && me.seen.length) pub.append(h('div', { class: 'stack-sm' }, h('div', { class: 'muted' }, 'الكروت اللي شفتها:'), ...me.seen.map((s) => h('div', { class: 'badge badge--auto' }, J.icon('eye'), `${name(s.target)}: ${CARD[s.role].label}`))));
        return (c) => { timer.textContent = ''; if (c.view.timer) timer.append(J.ui.timer(c.view.timer, false)); };
      }, ctx);
    },

    /** لوحة الهوست: حالة اللعبة + زر «اكشف البطاقة» (10 ثوان فقط أثناء تصويت الطرد) */
    host(root, ctx) {
      const v = ctx.view; if (!v || v.stage === 'reveal') return;
      J.mountKeyed(root, 'host:' + v.round + ':' + v.stage + ':' + v.rejections, () => {
        const box = h('div', { class: 'card stack card--raised' });
        root.append(box);
        let tm = null;
        return (c) => {
          const vv = c.view; box.textContent = ''; clearTimeout(tm);
          box.append(h('div', { class: 'row between' }, h('h3', null, J.icon('shield'), 'وضع اللعبة'), h('span', { class: 'badge badge--auto' }, `المحاولة ${vv.attempt}`)),
            h('div', { class: 'muted' }, vv.phaseLabel), h('div', { class: 'row-sm', style: 'flex-wrap:wrap' },
              h('span', { class: 'badge badge--accent badge--auto' }, J.icon('crown'), 'الرئيس: ' + name(vv.presidentId)), vv.assistantId ? h('span', { class: 'badge badge--auto' }, J.icon('key'), 'النائب: ' + name(vv.assistantId)) : null));
          if (vv.stage === 'expel_vote') {
            const left = vv.revealButtonUntil - J.now();
            if (vv.hostCanReveal && left > 0) {
              const btn = h('button', { class: 'btn btn--primary btn--lg btn--block', onclick: () => J.hostAct('revealCard') }, J.icon('eye'), `اكشف كرت ${name(vv.expelTarget)}`);
              box.append(btn, h('div', { class: 'muted center' }, 'الزر يختفي بعد 10 ثواني'));
              tm = setTimeout(() => btn.remove(), left);
            } else box.append(h('div', { class: 'muted' }, vv.revealedCards.some((x) => x.id === vv.expelTarget) ? 'الكرت انكشف للكل' : 'راح وقت كشف الكرت'));
          }
          if (vv.timer) box.append(J.ui.timer(vv.timer, false));
        };
      }, ctx);
    },

    tv(root, ctx) {
      const v = ctx.view; if (!v) return;
      if (v.stage === 'reveal') return mountReveal(root, ctx, true, null);
      if (v.stage === 'announce' || v.stage === 'rejected') {
        J.mountKeyed(root, ['ann', v.stage, v.round, v.presidentId, v.rejections].join(':'), () => { root.append(h('div', { style: 'width:100%;font-size:1.6em' }, announceBlock(v))); return () => {}; }, ctx); return;
      }
      J.mountKeyed(root, 'play:' + v.round + ':' + v.stage, () => {
        const title = h('div', { class: 'tv-hero', style: 'font-size:clamp(28px,3.4vw,56px)' });
        const roles = h('div', { class: 'row', style: 'justify-content:center' });
        const bd = h('div', { style: 'width:min(900px,90%);font-size:.75em' });
        const timer = h('div', { style: 'width:100%;font-size:.6em' });
        const grid = h('div', { class: 'pick-grid', style: 'width:100%;font-size:.7em' });
        const note = h('div', { style: 'font-size:.6em' });
        root.append(title, roles, bd, timer, grid, note);
        return (c) => {
          const vv = c.view;
          const tvLabel = { vote: govLine(vv.presidentId, vv.assistantId || vv.presidentId), discard1: `الرئيس ${name(vv.presidentId)} يرمي كرت`, discard2: `النائب ${vv.assistantId ? name(vv.assistantId) : ''} يرمي كرت`, expel_vote: `نطرد ${name(vv.expelTarget)}؟` };
          title.textContent = tvLabel[vv.stage] || vv.phaseLabel;
          roles.textContent = '';
          roles.append(...[h('span', { class: 'badge badge--accent badge--auto' }, J.icon('crown'), 'الرئيس: ' + name(vv.presidentId)), vv.assistantId ? h('span', { class: 'badge badge--auto' }, J.icon('key'), 'النائب: ' + name(vv.assistantId)) : null].filter(Boolean));
          bd.textContent = ''; bd.append(board(vv));
          timer.textContent = ''; timer.append(J.ui.timer(vv.timer, true));
          grid.textContent = ''; vv.roster.forEach((id) => grid.append(tile(id, vv)));
          note.textContent = ''; const rc = vv.stage === 'expel_vote' ? vv.revealedCards.find((c) => c.id === vv.expelTarget) : null; if (rc) note.append(bigMsg(`كرت ${name(rc.id)}: ${CARD[rc.role].label}`, 'الهوست كشفه للكل', rc.role === 'criminal' ? 'danger' : 'ok', CARD[rc.role].icon)); const pn = penaltyNote(vv.penalty); if (pn) note.append(pn); const lv = vv.stage !== 'nominate' && vv.lastVote && !vv.lastVote.accepted ? voteBreakdown(vv.lastVote) : null; if (lv) note.append(lv);
        };
      }, ctx);
    },
  };

  function roleStrip(me) {
    const R = ROLE[me.role];
    return h('div', { class: 'role-card ' + me.role },
      h('div', { class: 'ic-badge' }, J.icon(R.icon)),
      h('div', { class: 'grow' }, h('div', { class: 'h3' }, R.label), h('div', { class: 'muted', style: 'font-size:var(--fs-sm)' }, R.hint),
        me.mates && me.mates.length > 1 ? h('div', { class: 'row-sm', style: 'margin-top:6px;flex-wrap:wrap' }, h('span', { class: 'muted' }, 'ربعك:'), ...me.mates.filter((x) => x !== me.id).map((x) => h('span', { class: 'k-voter' }, J.avatar(J.player(x), 'sm'), name(x)))) : null));
  }
})();
