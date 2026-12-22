/* واجهة «كملها» — اللاعب والشاشة الكبيرة (كشف مبسط: الصحيحة أولا ثم المضللات ثم نجم الجولة) */
(function () {
  const J = window.Jalsa, h = J.h;

  const voterChip = (id, pt, trap) => { const p = J.player(id); return h('span', { class: 'k-voter' + (trap ? ' trap' : '') }, J.avatar(p, 'sm'), p.name, pt ? h('span', { class: 'pt' }, pt) : null); };
  const authorChip = (id) => { const p = J.player(id); return h('span', { class: 'k-voter' }, J.avatar(p, 'sm'), p.name); };

  /** نجم الجولة من نقاط roundResult (يتعامل مع التعادل) */
  function mvp(game) {
    const d = (game.roundResult && game.roundResult.deltas) || {};
    const best = Math.max(0, ...Object.values(d));
    if (best <= 0) return null;
    return { ids: Object.keys(d).filter((k) => d[k] === best), pts: best };
  }

  /** كشف الجولة: speed < 1 يسرع التتابع (للجوال) */
  function revealPanel(v, game, speed, tv) {
    const S = (x) => (x * speed).toFixed(2) + 's';
    const box = h('div', { class: 'stack' + (tv ? ' k-tvbox' : ''), style: 'width:100%' });
    const decoyBox = h('div', { class: tv ? 'k-decoys-grid' : 'stack' });
    // 1) بطاقة الإجابة الصحيحة + من اختارها
    box.append(h('div', { class: 'k-truth stage-in', style: `--d:0s` },
      h('div', { class: 'lab' }, J.icon('check-circle'), 'الجواب الصح'),
      h('div', { class: 'ans' }, v.truth.text),
      h('div', { class: 'meta row-sm', style: 'margin-top:8px;font-size:.8em' },
        v.truth.voters.length ? [h('span', { class: 'muted' }, 'عرفوها:'), ...v.truth.voters.map((id) => voterChip(id, '+' + v.truth.pointsEach))] : h('span', { class: 'muted' }, 'محد عرفها'))));
    // 2) المضللات تدريجيا
    box.append(decoyBox);
    v.decoys.forEach((o, i) => {
      const hit = o.voters.length > 0;
      decoyBox.append(h('div', { class: 'k-decoy stage-in' + (hit ? ' hit' : ''), style: `--d:${S(1.5 + i * 0.9)}` },
        h('div', { class: 'txt' }, o.text),
        hit ? h('div', { class: 'pts' }, '+' + o.pointsEach + ' للي كتبها') : h('div', { class: 'muted', style: 'font-size:.8em' }, 'ما خدعت أحد'),
        h('div', { class: 'meta' },
          h('span', { class: 'tag-mis' }, J.icon('feather'), 'كذبة'), ...o.authors.map(authorChip),
          hit ? [h('span', null, 'صدقوها:'), ...o.voters.map((id) => voterChip(id, 'فخ', true))] : null)));
    });
    // 3) نجم الجولة
    const m = mvp(game);
    box.append(h('div', { class: 'k-summary stage-in', style: `--d:${S(1.5 + v.decoys.length * 0.9 + 0.6)}` },
      J.icon('crown'),
      m ? [h('span', { style: 'font-weight:700' }, m.ids.length > 1 ? 'نجوم الجولة' : 'نجم الجولة'), ...m.ids.map(authorChip), h('span', { class: 'badge badge--accent' }, '+' + m.pts + ' نقطة')] : h('span', { style: 'font-weight:700' }, 'جولة بدون نقاط، محد خدع ولا عرف')));
    // 4) مراجعة القبول/الرفض
    if (!tv) box.append(h('details', { class: 'fold stage-in', style: `--d:${S(1.5 + v.decoys.length * 0.9 + 1.1)}` }, h('summary', null, J.icon('info'), 'وش صار بالتفصيل'), J.ui.review(v.review, { max: speed < 1 ? 0 : 5 })));
    return box;
  }

  J.games.kammilha = {
    guide: {
      goal: 'يطلع لكم سؤال ناقص. كل واحد يكتب جواب غلط بس يقنع، وبعدها تدورون الجواب الصح بين الكذبات.',
      steps: [
        { icon: 'pencil', text: 'اكتب جواب غلط يصدقونه. لو كتبت الصح ما ينقبل.' },
        { icon: 'ballot', text: 'تطلع كل الأجوبة ملخبطة، اختار اللي تحسه الصح.' },
        { icon: 'trophy', text: 'نقطة لو عرفت الصح، ونقطة عن كل واحد صدق كذبتك.' },
      ],
      win: 'الفايز اللي يجمع أكثر نقاط بعد 5 جولات.',
    },
    coach(v, role) {
      const me = v.me || {};
      if (v.stage === 'write') {
        if (role === 'player') return me.wrote ? { text: 'وصلت كذبتك، ننتظر الباقين', icon: 'lock' } : { text: 'اكتب جواب غلط بس يقنع', sub: 'لا تكتب الجواب الصح، نبي نخدعهم', icon: 'pencil', mine: true };
        return { text: 'كل واحد يكتب جواب يخدع الباقين', sub: 'اكتبوا من جوالاتكم', icon: 'pencil' };
      }
      if (v.stage === 'vote') {
        if (role === 'player') return me.voted ? { text: 'اخترت، ننتظر الباقين', icon: 'check-circle' } : { text: 'وش الجواب الصح؟ اختاره', sub: 'انتبه، الباقي كذبات من الشلة', icon: 'ballot', mine: true };
        return { text: 'واحد من هذي الأجوبة صح، اختاروه', sub: 'صوتوا من جوالاتكم', icon: 'ballot' };
      }
      return null;
    },
    player(root, ctx) {
      const v = ctx.view; if (!v) return;
      const key = v.stage + (v.stage === 'write' && v.me && v.me.wrote ? ':w' : '') + (v.stage === 'vote' && v.me && v.me.voted ? ':v' : '');
      J.mountKeyed(root, key, () => {
        const q = h('div', { class: 'pl-q scribe card' }); J.blankText(v.prompt, q);
        root.append(q);
        if (v.stage === 'write') {
          if (v.me && v.me.wrote) {
            root.append(h('div', { class: 'card wait-card' }, h('div', { class: 'ic-badge' }, J.icon('lock')), h('div', { class: 'h2' }, 'انرسلت كذبتك'), h('div', { class: 'muted' }, `«${v.me.myText}»، ننتظر الباقين`)));
          } else {
            const inp = h('input', { class: 'input', maxlength: 24, placeholder: 'جواب غلط بس يقنع…' });
            const go = () => { const t = inp.value.trim(); if (t) J.act('write', { text: t }); };
            inp.addEventListener('keydown', (e) => e.key === 'Enter' && go());
            root.append(h('div', { class: 'card stack' }, h('div', { class: 'muted' }, 'كل واحد يصدق جوابك يعطيك نقطة'), inp, h('button', { class: 'btn btn--primary btn--lg btn--block', onclick: go }, J.icon('send'), 'أرسل')));
          }
        } else if (v.stage === 'vote') {
          const list = h('div', { class: 'stack-sm' });
          v.options.forEach((o) => list.append(h('button', {
            class: 'opt' + (o.mine ? ' mine' : '') + (v.me && v.me.voted === o.id ? ' chosen' : ''), disabled: !!(v.me && v.me.voted) || o.mine,
            onclick: () => { J.sfx.play('vote'); J.act('vote', { optionId: o.id }); },
          }, o.text, o.mine ? h('span', { class: 'tag' }, 'جوابك') : null)));
          root.append(list);
        } else {
          root.append(revealPanel(v, ctx.game, 0.55));
        }
        return () => {};
      }, ctx);
    },

    tv(root, ctx) {
      const v = ctx.view; if (!v) return;
      J.mountKeyed(root, v.stage, () => {
        const q = h('div', { class: 'tv-q scribe' }); J.blankText(v.prompt, q, 'blank');
        const dyn = h('div', { style: 'width:100%' });
        root.append(q);
        if (v.stage === 'vote') root.append(h('div', { class: 'tv-opts' }, v.options.map((o, i) => h('div', { class: 'tv-opt', style: `animation-delay:${i * 160}ms` }, o.text))));
        if (v.stage === 'reveal') root.append(h('div', { style: 'width:100%;font-size:.6em;text-align:right' }, revealPanel(v, ctx.game, 1, true)));
        if (v.stage !== 'reveal') root.append(dyn);
        return (c) => { dyn.textContent = ''; if (c.view.stage !== 'reveal') dyn.append(J.statusRow(c.view.progress)); };
      }, ctx);
    },
  };
})();
