/* واجهة «اطرحه» — اللاعب والشاشة الكبيرة */
(function () {
  const J = window.Jalsa, h = J.h;

  function answerCard(a, extra) {
    const p = J.player(a.id);
    return h('div', { class: 'tv-opt' + (extra && extra.odd ? ' odd' : ''), style: 'display:flex;gap:14px;align-items:center;flex-wrap:wrap' },
      J.avatar(p), h('div', { class: 'grow' }, h('div', { style: 'font-size:.55em;color:var(--c-text-muted)' }, p.name), h('div', null, a.text || 'ما جاوب')));
  }
  const votersOf = (v, id) => v.votes.filter((x) => x.target === id).map((x) => x.voter);

  function revealBody(v, tv) {
    const odd = J.player(v.oddId);
    const box = h('div', { class: 'stack', style: 'width:100%' });
    box.append(h('div', { class: 'win-banner stage-in', style: tv ? '--d:0s' : '--d:0s;font-size:var(--fs-xl)' }, J.icon('search'), 'المختلف: ' + odd.name));
    box.append(h('div', { class: 'card stack-sm stage-in', style: '--d:.5s' },
      h('div', { class: 'muted' }, 'سؤال الأغلبية'), h('div', { class: 'h3' }, v.mainQuestion),
      h('div', { class: 'muted' }, 'سؤال المختلف'), h('div', { class: 'h3', style: 'color:var(--c-pink)' }, v.oddQuestion)));
    const list = h('div', { class: tv ? 'tv-opts' : 'stack-sm' });
    v.answers.forEach((a, i) => {
      const vs = votersOf(v, a.id);
      const el = answerCard(a, { odd: a.id === v.oddId });
      if (vs.length) el.append(h('div', { class: 'who', style: 'flex-basis:100%' }, h('span', null, 'صوتوا عليه:'), ...vs.map((id) => { const p = J.player(id); return h('span', { class: 'k-voter' }, J.avatar(p, 'sm'), p.name); })));
      el.style.animationDelay = i * 120 + 'ms';
      list.append(el);
    });
    box.append(list);
    box.append(h('details', { class: 'fold', open: tv ? null : '' }, h('summary', null, J.icon('info'), 'مين صوت على مين'), J.ui.review(v.review, { max: tv ? 5 : 0 })));
    return box;
  }

  J.games.itrahh = {
    guide: {
      goal: 'كلكم يجيكم نفس السؤال، إلا واحد سؤاله غير. مهمتكم تكشفونه، ومهمته ما ينكشف.',
      steps: [
        { icon: 'lock', text: 'السؤال على جوالك، جاوب عليه ولا توريه أحد.' },
        { icon: 'eye', text: 'تطلع كل الأجوبة، ودوروا الجواب اللي ما يركب.' },
        { icon: 'ballot', text: 'صوت على اللي تشك فيه. ما تقدر تصوت لنفسك.' },
      ],
      win: 'تكشفه تاخذ نقطة. ولو أنت المختلف تاخذ نقطة عن كل واحد ما كشفك.',
    },
    coach(v, role) {
      const me = v.me || {};
      if (v.stage === 'write') {
        if (role === 'player') return me.wrote ? { text: 'وصل جوابك، ننتظر الباقين', icon: 'lock' } : { text: 'جاوب على سؤالك بالسر', sub: 'لا تقول سؤالك لأحد، يمكن يكون غير عنهم', icon: 'pencil', mine: true };
        return { text: 'كل واحد يجاوب من جواله بالسر', sub: 'واحد منكم سؤاله غير', icon: 'lock' };
      }
      if (v.stage === 'vote') {
        if (role === 'player') return me.voted ? { text: 'وصل صوتك، ننتظر الباقين', icon: 'check-circle' } : { text: 'مين سؤاله غير؟ صوت عليه', sub: 'دور الجواب اللي ما يركب على السؤال', icon: 'search', mine: true };
        return { text: 'مين صاحب السؤال المختلف؟', sub: 'تناقشوا وصوتوا من جوالاتكم', icon: 'search' };
      }
      return null;
    },
    player(root, ctx) {
      const v = ctx.view; if (!v) return;
      const key = v.stage + (v.me && v.me.wrote ? ':w' : '') + (v.me && v.me.voted ? ':v' : '');
      J.mountKeyed(root, key, () => {
        if (v.stage === 'write') {
          if (v.me && v.me.wrote) {
            root.append(h('div', { class: 'card wait-card' }, h('div', { class: 'ic-badge' }, J.icon('lock')), h('div', { class: 'h2' }, 'وصل جوابك'), h('div', { class: 'muted' }, 'ننتظر الباقين')));
          } else {
            const inp = h('input', { class: 'input', maxlength: 60, placeholder: 'جوابك…' });
            const go = () => { const t = inp.value.trim(); if (t) J.act('write', { text: t }); };
            inp.addEventListener('keydown', (e) => e.key === 'Enter' && go());
            root.append(h('div', { class: 'pl-q card' }, v.question), h('div', { class: 'card stack' }, inp, h('button', { class: 'btn btn--primary btn--lg btn--block', onclick: go }, J.icon('send'), 'أرسل')));
          }
        } else if (v.stage === 'vote') {
          const list = h('div', { class: 'stack-sm' });
          v.answers.forEach((a) => {
            const p = J.player(a.id), self = a.id === ctx.me.id;
            list.append(h('button', { class: 'opt' + (self ? ' mine' : '') + (v.me && v.me.voted === a.id ? ' chosen' : ''), disabled: self || !!(v.me && v.me.voted), onclick: () => { J.sfx.play('vote'); J.act('vote', { playerId: a.id }); } },
              J.avatar(p, 'sm'), h('div', { style: 'text-align:right' }, h('div', { style: 'font-size:var(--fs-sm);color:var(--c-text-muted)' }, p.name), h('div', null, a.text || 'ما جاوب')), self ? h('span', { class: 'tag' }, 'أنت') : null));
          });
          root.append(h('div', { class: 'card stack-sm' }, h('div', { class: 'muted' }, 'السؤال اللي جا الأغلبية'), h('div', { class: 'h3' }, v.mainQuestion)),
            list);
        } else {
          root.append(revealBody(v, false));
        }
        return () => {};
      }, ctx);
    },

    tv(root, ctx) {
      const v = ctx.view; if (!v) return;
      J.mountKeyed(root, v.stage, () => {
        const dyn = h('div', { style: 'width:100%' });
        if (v.stage === 'write') root.append(h('div', { class: 'ic-badge', style: '--icon-xl:clamp(80px,8vw,140px)' }, J.icon('lock')), h('div', { class: 'tv-hero' }, 'السؤال على جوالك'));
        if (v.stage === 'vote') {
          root.append(h('div', { class: 'tv-q', style: 'font-size:clamp(28px,3.8vw,64px)' }, v.mainQuestion),
            h('div', { class: 'tv-opts' }, v.answers.map((a, i) => { const el = answerCard(a); el.style.animationDelay = i * 140 + 'ms'; return el; })));
        }
        if (v.stage === 'reveal') root.append(h('div', { style: 'width:100%;font-size:.62em' }, revealBody(v, true)));
        if (v.stage !== 'reveal') root.append(dyn);
        return (c) => { dyn.textContent = ''; if (c.view.stage !== 'reveal') dyn.append(J.statusRow(c.view.progress)); };
      }, ctx);
    },
  };
})();
