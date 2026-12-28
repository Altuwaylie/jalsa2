/* واجهة «اهبدها» — السؤال كلمة كلمة ثم 3 خيارات و5 ثواني */
(function () {
  const J = window.Jalsa, h = J.h;

  if (!document.getElementById('hbd-css')) document.head.append(h('style', { id: 'hbd-css' }, `
.hbd-q{font-weight:700;text-align:center;font-size:24px;line-height:1.45;min-height:3em;display:flex;flex-wrap:wrap;align-content:center;justify-content:center;gap:0 .3em}
.hbd-q span{animation:hbdIn .32s cubic-bezier(.2,1.3,.4,1) both;unicode-bidi:plaintext}
.hbd-q.still span{animation:none}
.hbd-cat{justify-self:center;font-weight:700;color:var(--c-text-muted);text-align:center}
.hbd-opts{display:grid;gap:12px}
.hbd-card{padding:10px 14px}
.hbd-play{display:flex;flex-direction:column;gap:12px}
.hbd-hold{width:100%;min-height:calc(clamp(26px,2.9vw,58px)*3.2 + 5em)}
.hbd-o{min-height:60px;padding:6px 14px;border-radius:var(--r-lg);border:0;color:var(--c-text-inverse);font-weight:700;font-size:22px;line-height:1.3;box-shadow:0 6px 0 color-mix(in srgb,var(--f) 62%,var(--c-text));background:var(--f);animation:pop .28s var(--m-spring) both;touch-action:manipulation;cursor:pointer;unicode-bidi:plaintext;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px}
.hbd-o:nth-child(1){--f:var(--c-danger)}.hbd-o:nth-child(2){--f:var(--c-accent)}.hbd-o:nth-child(3){--f:var(--c-violet)}
.hbd-o:active{transform:translateY(6px);box-shadow:none}
.hbd-o:disabled{cursor:default}
.hbd-opts.picked .hbd-o:not(.on){opacity:.35}
.hbd-o.on{outline:5px solid var(--c-gold);outline-offset:3px}
.hbd-opts.done .hbd-o{opacity:.45;box-shadow:none;animation:none}
.hbd-opts.done .hbd-o.right{opacity:1;--f:var(--c-success);outline:5px solid var(--c-gold);outline-offset:3px}
.hbd-who{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}
.hbd-who span{display:inline-flex;align-items:center;gap:5px;padding:2px 10px 2px 4px;padding-inline:4px 10px;border-radius:99px;background:var(--c-surface);color:var(--c-text);font-size:.62em}
.hbd-who .avatar{--sz:1.7em}
.hbd-res{display:flex;align-items:center;justify-content:center;gap:12px;padding:14px;border-radius:var(--r-lg);font-weight:700;font-size:26px;color:var(--c-text-inverse);background:var(--c-danger)}
.hbd-res.ok{background:var(--c-success)}
.hbd-tv{width:100%;display:flex;flex-direction:column;align-items:center;gap:clamp(12px,2.4vh,34px)}
.hbd-tv .hbd-q{font-size:clamp(34px,4.6vw,92px);min-height:3.2em}
.hbd-tv .hbd-opts{grid-template-columns:repeat(3,1fr);width:100%;gap:clamp(12px,1.6vw,30px)}
.hbd-tv .hbd-o{font-size:clamp(26px,2.9vw,58px);min-height:3.2em}
.hbd-tv .pbar{width:100%;height:1em}
@keyframes hbdIn{from{opacity:0;transform:translateY(.5em) scale(.6)}}
`));

  /** السؤال كلمة كلمة، محسوب من وقت الخادم فالكل يقرا نفس الكلمة في نفس اللحظة */
  const question = (v, still) => {
    const gone = J.now() - v.from;
    return h('div', { class: 'hbd-q' + (still ? ' still' : ''), 'aria-label': v.q }, v.q.split(' ').map((w, i) => h('span', { style: still ? '' : `animation-delay:${Math.round(i * v.wordMs - gone)}ms` }, w)));
  };
  const bar = (v) => h('div', { class: 'pbar', 'data-deadline': v.endsAt, 'data-total': v.total }, h('i'));
  const who = (ids) => h('div', { class: 'hbd-who' }, ids.map((id) => h('span', null, J.avatar(J.player(id), 'sm'), J.player(id).name)));
  const result = (v) => h('div', { class: 'hbd-opts done' }, v.options.map((o) => h('div', { class: 'hbd-o' + (o.id === v.right ? ' right' : '') }, o.text, v.votes[o.id].length ? who(v.votes[o.id]) : null)));

  J.games.ihbidha = {
    guide: {
      goal: 'أسئلة صعبة مرة. يطلع السؤال كلمة كلمة، وبعده 3 خيارات قريبة من بعض.',
      steps: [
        { icon: 'eye', text: 'اقرا السؤال وهو يطلع، الخيارات ما تجي إلا بعد ما يكمل.' },
        { icon: 'clock', text: 'عندك 5 ثواني تختار فيها، وما تقدر تغير بعد ما تضغط.' },
        { icon: 'dice', text: 'ما تعرف الجواب؟ اهبدها، ما تخسر شي.' },
      ],
      win: 'كل واحد يصيب ياخذ 100 نقطة، واللي يغلط ما ياخذ شي.',
    },
    coach(v, role) {
      if (v.stage === 'reveal') return null;
      if (v.stage === 'read') return { text: 'اقروا السؤال، الخيارات جاية', icon: 'eye' };
      if (role === 'player' && v.me) return v.me.picked ? { text: 'تم، ننتظر الباقين', icon: 'lock' } : { text: 'اختار بسرعة!', icon: 'dice', mine: true };
      return { text: '5 ثواني، اهبدوها!', icon: 'dice' };
    },

    player(root, ctx) {
      const v = ctx.view; if (!v) return;
      if (v.stage === 'reveal') {
        J.mountKeyed(root, 'reveal', () => {
          const p = v.me && v.me.picked, ok = p === v.right;
          root.append(h('div', { class: 'hbd-res' + (ok ? ' ok' : '') }, J.icon(ok ? 'check-circle' : p ? 'x-circle' : 'hourglass'), ok ? 'صابت! +100' : p ? 'هبدة ما صابت' : 'خلص الوقت'), h('div', { class: 'pl-q card' }, v.q), result(v));
          return () => {};
        }, ctx);
        return;
      }
      J.mountKeyed(root, 'play', () => {
        const box = h('div', { class: 'hbd-play' });
        root.append(h('div', { class: 'card hbd-card' }, h('div', { class: 'hbd-cat' }, v.category), question(v, v.stage === 'pick')), box);
        let opts = null;
        return (c) => {
          const vv = c.view;
          if (vv.options && !opts) {
            opts = h('div', { class: 'hbd-opts' }, vv.options.map((o) => h('button', { type: 'button', class: 'hbd-o', 'data-id': o.id, onclick: (e) => {
              if (opts.classList.contains('picked')) return;
              opts.classList.add('picked'); e.currentTarget.classList.add('on'); J.sfx.play('vote'); J.act('pick', { optionId: o.id });
            } }, o.text)));
            box.append(bar(vv), opts);
          }
          if (opts && vv.me && vv.me.picked) { opts.classList.add('picked'); [...opts.children].forEach((b) => { b.classList.toggle('on', b.dataset.id === vv.me.picked); b.disabled = true; }); }
        };
      }, ctx);
    },

    tv(root, ctx) {
      const v = ctx.view; if (!v) return;
      if (v.stage === 'reveal') {
        J.mountKeyed(root, 'reveal', () => { root.append(h('div', { class: 'hbd-tv', style: 'font-size:.8em' }, h('div', { class: 'tv-q' }, v.q), result(v), v.missed.length ? h('div', { class: 'muted' }, 'ما لحقوا: ' + v.missed.map((id) => J.player(id).name).join('، ')) : null)); return () => {}; }, ctx);
        return;
      }
      J.mountKeyed(root, 'play', () => {
        const box = h('div', { class: 'hbd-tv' }), stat = h('div'), hold = h('div', { class: 'hbd-hold hbd-tv' });
        box.append(h('div', { class: 'hbd-cat' }, v.category), question(v, v.stage === 'pick'), hold);
        root.append(box);
        let on = false;
        return (c) => {
          const vv = c.view;
          if (vv.options && !on) { on = true; hold.append(bar(vv), h('div', { class: 'hbd-opts' }, vv.options.map((o) => h('div', { class: 'hbd-o' }, o.text))), stat); }
          if (on) stat.textContent = `اختار ${vv.progress.filter((x) => x.done).length} من ${vv.progress.length}`;
        };
      }, ctx);
    },
  };
})();
