/* واجهة «قبلك» — زر الحجز، والدور، والعد 3 ثواني */
(function () {
  const J = window.Jalsa, h = J.h;

  if (!document.getElementById('qbl-css')) document.head.append(h('style', { id: 'qbl-css' }, `
.qbl-q{font-weight:700;text-align:center;font-size:23px;line-height:1.35;min-height:84px;display:grid;place-items:center;padding:8px 12px}
.qbl-q.hid{color:var(--c-text-muted);border-style:dashed}
.qbl-q.in>*{animation:pop .3s var(--m-spring) both}
.qbl-soon{display:flex;align-items:center;justify-content:center;gap:.4em}
.qbl-soon b{font-size:1.6em;color:var(--c-primary);min-width:1em}
.qbl-pad .qbl-opts{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.qbl-pad .qbl-o:last-child{grid-column:1/-1}
.qbl-play{display:flex;flex-direction:column;gap:10px}
.qbl-o{display:flex;align-items:center;justify-content:center;min-height:54px;padding:4px 8px;border-radius:var(--r-md);border:2px solid var(--c-edge);background:var(--c-surface);color:var(--c-text);font-weight:700;font-size:18px;line-height:1.3;text-align:center;unicode-bidi:plaintext}
.qbl-o:disabled{opacity:1}
.qbl-pad.turn .qbl-o:not(.dead){border-color:var(--c-primary);background:var(--c-surface-raised);box-shadow:0 5px 0 var(--c-primary-edge);cursor:pointer}
.qbl-pad.turn .qbl-o:not(.dead):active{transform:translateY(5px);box-shadow:none}
.qbl-o.dead{opacity:.45;text-decoration:line-through;border-style:dashed;color:var(--c-danger)}
.qbl-o.just{opacity:1;background:var(--c-danger);border-color:var(--c-danger);color:var(--c-text-inverse);animation:shake .4s}
.qbl-o.right{background:var(--c-success);border-color:var(--c-success);color:var(--c-text-inverse)}
.qbl-act{height:88px;display:grid}
.qbl-buzz{width:100%;height:80px;border-radius:var(--r-lg);border:0;background:var(--c-danger);color:var(--c-text-inverse);font-weight:700;font-size:34px;line-height:1.2;box-shadow:0 8px 0 var(--c-danger-edge);display:flex;align-items:center;justify-content:center;gap:14px;cursor:pointer;touch-action:manipulation}
.qbl-buzz .ic{width:1.1em;height:1.1em}
.qbl-buzz:active{transform:translateY(7px);box-shadow:0 1px 0 var(--c-danger-edge)}
.qbl-msg{width:100%;height:88px;padding:6px 14px;border-radius:var(--r-lg);display:flex;align-items:center;justify-content:center;gap:12px;text-align:start;background:var(--c-surface);border:2px solid var(--c-edge);line-height:1.4}
.qbl-msg b{font-size:24px;display:block}
.qbl-msg.ok{background:var(--c-gold);border-color:var(--c-gold-edge)}
.qbl-msg.now{background:var(--c-primary);border-color:var(--c-primary);color:var(--c-text-inverse)}
.qbl-num{font-size:70px;line-height:1;font-weight:700;font-variant-numeric:tabular-nums;color:var(--c-gold)}
.qbl-pad.turn{outline:4px solid var(--c-primary);outline-offset:4px;border-radius:var(--r-md)}
.qbl-tv{width:100%;display:flex;flex-direction:column;gap:clamp(10px,1.8vh,24px)}
.qbl-tv .qbl-q{font-size:clamp(30px,3.7vw,72px);min-height:1.9em;padding:.2em .5em}
.qbl-tv .qbl-opts{display:flex;flex-wrap:wrap;justify-content:center;gap:clamp(8px,1vw,18px)}
.qbl-tv .qbl-turn{min-height:3.4em}
.qbl-tv .qbl-o{flex:1 1 30%;font-size:clamp(22px,2.3vw,46px);min-height:2em}
.qbl-line{display:flex;flex-wrap:wrap;justify-content:center;gap:.6em;min-height:3.2em;align-items:center}
.qbl-man{display:inline-flex;align-items:center;gap:.45em;padding:.2em .9em .2em .3em;padding-inline:.3em .9em;border-radius:99px;background:var(--c-surface);border:2px solid var(--c-edge);font-weight:700;animation:pop .3s ease both}
.qbl-man i{font-style:normal;color:var(--c-text-muted)}
.qbl-man.out{opacity:.5;text-decoration:line-through}
.qbl-man.now{background:var(--c-primary);border-color:var(--c-primary);color:var(--c-text-inverse);transform:scale(1.15)}
.qbl-man.now i{color:var(--c-gold)}
.qbl-lost{direction:ltr;unicode-bidi:isolate;color:var(--c-danger);font-size:1.5em;animation:pop .3s ease both}
.qbl-msg .qbl-lost{font-size:38px;font-weight:700}
.qbl-man.won{background:var(--c-success);border-color:var(--c-success);color:var(--c-text-inverse)}
.qbl-turn{display:flex;align-items:center;justify-content:center;gap:.7em;font-weight:700;font-size:1.25em;min-height:3.4em}
.qbl-turn .qbl-num{font-size:3em;color:var(--c-danger);min-width:1em}
`));

  const optEls = (v, onpick) => v.options.map((o) => h(onpick ? 'button' : 'div', { class: 'qbl-o', type: onpick ? 'button' : null, 'data-id': o.id, disabled: !!onpick, onclick: onpick ? () => onpick(o.id) : null }, o.text));
  const paintOpts = (els, v) => els.forEach((el) => {
    const id = el.dataset.id;
    el.classList.toggle('dead', v.dead.includes(id));
    el.classList.toggle('just', !!v.last && v.last.optionId === id);
    el.classList.toggle('right', v.right === id);
    if ('disabled' in el) el.disabled = !(v.me && v.me.turn) || v.dead.includes(id);
  });
  /** السؤال: قبل وقته عد تنازلي، وبعده النص */
  function question(tv) {
    const el = h('div', { class: 'qbl-q hid card' });
    let shown = null;
    el.sync = (v) => {
      const k = v.q || 'soon';
      if (k === shown) return;
      shown = k; el.textContent = '';
      el.classList.toggle('hid', !v.q); el.classList.toggle('in', !!v.q);
      el.append(v.q ? h('span', null, v.q) : h('span', { class: 'qbl-soon' }, 'السؤال يطلع بعد', h('b', { 'data-deadline': v.askAt, 'data-tick': tv ? '1' : '' })));
    };
    return el;
  }
  const line = (v) => h('div', { class: 'qbl-line' }, v.queue.map((x, i) => { const p = J.player(x.id); return h('span', { class: 'qbl-man ' + x.state }, J.avatar(p, 'sm'), h('i', null, i + 1), p.name); }));

  function reveal(v, tv) {
    const w = v.winner, right = v.options.find((o) => o.id === v.right);
    return [
      h('div', { class: tv ? 'tv-q' : 'pl-q card' }, v.q),
      h('div', { class: 'win-banner stage-in', style: tv ? '' : 'font-size:28px' }, J.icon('check-circle'), h('span', { dir: 'auto' }, right.text)),
      h('div', { class: 'card center stage-in', style: '--d:.4s' + (tv ? ';font-size:.8em' : '') }, w ? [h('div', { class: 'h2' }, `${J.player(w.pid).name} خطفها!`), h('div', { class: 'muted' }, `${w.tries ? `بعد ${w.tries === 1 ? 'غلطة' : w.tries === 2 ? 'غلطتين' : w.tries + ' غلطات'}` : 'من أول محاولة'}، +${w.points} ${w.points === 2 ? 'نقطتين' : w.points === 1 ? 'نقطة' : 'نقاط'}`)] : h('div', { class: 'h2' }, v.queue.length ? 'محد عرفها' : 'محد تجرأ يحجز')),
      v.queue.length ? h('div', { class: tv ? '' : 'card' }, line(v)) : null,
    ];
  }

  J.games.qablak = {
    guide: {
      goal: 'تطلع لك 5 أجوبة بدون سؤال. احجز دورك قبلهم، وبعد 3 ثواني يطلع السؤال.',
      steps: [
        { icon: 'bell', text: 'اضغط «احجز» في أي وقت. اللي يحجز أول يجاوب أول، حتى لو حجز قبل يشوف السؤال.' },
        { icon: 'clock', text: 'لما يجي دورك عندك 3 ثواني بس تختار فيها الجواب.' },
        { icon: 'x-circle', text: 'غلطت أو خلص وقتك؟ ينخصم منك. حجزت قبل السؤال تخسر نقطتين، وبعده نقطة وحدة.' },
      ],
      win: 'من أول محاولة 3 نقاط، وبعد غلطة نقطتين، وبعدها نقطة. واللي ما وصله الدور ما يخسر شي.',
    },
    coach(v, role) {
      if (v.stage === 'reveal') return null;
      const m = v.me, name = v.turn && J.player(v.turn.pid).name;
      if (role === 'player' && m) {
        if (m.turn) return { text: 'دورك الآن! اختار الجواب', icon: 'alert', mine: true };
        if (m.out) return { text: 'راح دورك، شوف مين يخطفها', icon: 'eye' };
        if (m.booked) return { text: 'حجزت لك دور', sub: m.ahead ? `قدامك ${m.ahead}` : 'أنت الجاي، خلك جاهز', icon: 'check-circle' };
        return v.stage === 'look' ? { text: 'تحس تعرفها؟ احجز قبل السؤال!', sub: 'بس لو غلطت ينقصك نقطتين', icon: 'bell' } : { text: 'احجز دورك قبلهم!', sub: 'الغلط ينقصك نقطة', icon: 'bell' };
      }
      return v.stage === 'look' ? { text: 'شوفوا الأجوبة، والسؤال جاي', icon: 'bell' } : name ? { text: `الدور على ${name}`, icon: 'clock' } : { text: 'مين يحجز ويجاوب؟', icon: 'bell' };
    },

    player(root, ctx) {
      const v = ctx.view; if (!v || !v.me) return;
      if (v.stage === 'reveal') { J.mountKeyed(root, 'reveal', () => { root.append(...reveal(v).filter(Boolean)); return () => {}; }, ctx); return; }
      J.mountKeyed(root, 'play', () => {
        let sent = false, last = '';
        const q = question(), els = optEls(v, (id) => { if (sent) return; sent = true; J.sfx.play('tap'); J.act('answer', { optionId: id }); });
        const pad = h('div', { class: 'qbl-pad' }, h('div', { class: 'qbl-opts' }, els)), act = h('div', { class: 'qbl-act' });
        root.append(h('div', { class: 'qbl-play' }, q, act, pad));
        return (c) => {
          const vv = c.view, m = vv.me;
          q.sync(vv); paintOpts(els, vv);
          pad.classList.toggle('turn', m.turn);
          if (!m.turn) sent = false;
          const k = m.turn ? 'turn' + vv.turn.endsAt : m.out ? 'out' : m.booked ? 'b' + m.place + ':' + m.ahead : 'buzz';
          if (k === last) return;
          const was = last; last = k; act.textContent = '';
          if (m.turn) act.append(h('div', { class: 'qbl-msg now' }, h('b', null, 'دورك الآن!'), h('div', { class: 'qbl-num', 'data-deadline': vv.turn.endsAt, 'data-total': vv.turn.total }, Math.ceil(vv.turn.total / 1000))));
          else if (m.out) act.append(h('div', { class: 'qbl-msg' }, J.icon('x-circle', 40), h('div', null, h('b', null, 'راح دورك'), h('span', { class: 'muted' }, 'تتعوض السؤال الجاي')), m.lost ? h('span', { class: 'qbl-lost' }, '-' + m.lost) : null));
          else if (m.booked) { act.append(h('div', { class: 'qbl-msg ok' }, J.icon('check-circle', 40), h('div', null, h('b', null, 'حجزت لك دور'), h('span', null, `ترتيبك ${m.place}${m.ahead ? `، وقدامك ${m.ahead}` : '، وأنت الجاي'}`)))); if (was === 'buzz') J.sfx.play('join'); }
          else act.append(h('button', { type: 'button', class: 'qbl-buzz', onpointerdown: (e) => { if (e.button) return; J.act('book'); J.sfx.play('vote'); if (navigator.vibrate) { try { navigator.vibrate(40); } catch (x) { /* تجاهل */ } } }, onclick: () => J.act('book') }, J.icon('bell'), 'احجز'));
        };
      }, ctx);
    },

    tv(root, ctx) {
      const v = ctx.view; if (!v) return;
      if (v.stage === 'reveal') { J.mountKeyed(root, 'reveal', () => { root.append(...reveal(v, true).filter(Boolean)); return () => {}; }, ctx); return; }
      J.mountKeyed(root, 'play', () => {
        const q = question(true), els = optEls(v), turn = h('div', { class: 'qbl-turn' }), box = h('div');
        root.append(h('div', { class: 'qbl-tv' }, q, h('div', { class: 'qbl-opts' }, els), turn, box));
        let last = '', sig = '';
        return (c) => {
          const vv = c.view, k = vv.turn ? 't' + vv.turn.endsAt : vv.last ? 'x' + vv.last.pid : vv.waitAt ? 'w' + vv.waitAt : '';
          q.sync(vv); paintOpts(els, vv);
          if (k !== last) {
            last = k; turn.textContent = '';
            if (vv.turn) turn.append(J.avatar(J.player(vv.turn.pid)), `الدور على ${J.player(vv.turn.pid).name}`, h('span', { class: 'qbl-num', 'data-deadline': vv.turn.endsAt, 'data-tick': '1' }, 3));
            else if (vv.last) turn.append(J.icon(vv.last.optionId ? 'x-circle' : 'hourglass'), `${J.player(vv.last.pid).name} ${vv.last.optionId ? 'غلط!' : 'خلص وقته!'}`, vv.last.lost ? h('span', { class: 'qbl-lost' }, '-' + vv.last.lost) : '');
            else if (vv.waitAt) turn.append(J.icon('bell'), 'مين يحجز؟', h('span', { class: 'qbl-num', 'data-deadline': vv.waitAt }));
          }
          const s = JSON.stringify(vv.queue);
          if (s !== sig) { sig = s; box.textContent = ''; box.append(line(vv)); }
        };
      }, ctx);
    },
  };
})();
