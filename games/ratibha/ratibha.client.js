/* واجهة «رتبها» — اللاعب والشاشة الكبيرة. تلتزم بأصناف globals.css فقط (بلا ألوان HEX ولا رموز كيبورد). */
(function () {
  const J = window.Jalsa, h = J.h;

  function rankingList(v, tv) {
    const box = h('div', { class: 'stack-sm', style: 'width:100%;max-width:640px' + (tv ? ';font-size:.5em' : '') });
    (v.ranking || []).forEach((r, i) => {
      const p = J.player(r.id);
      box.append(h('div', { class: 'rank-row', style: `animation-delay:${i * 90}ms` }, h('span', { class: 'pl' }, r.place), J.avatar(p, 'sm'), h('b', null, p.name),
        r.tie ? h('span', { class: 'badge badge--wait' }, 'تعادل') : null,
        h('span', { class: 'muted', style: 'margin-inline-start:auto' }, (r.ms / 1000).toFixed(1) + ' ثانية')));
    });
    (v.unfinished || []).forEach((id) => {
      const p = J.player(id);
      box.append(h('div', { class: 'rank-row', style: 'opacity:.7' }, h('span', { class: 'pl' }, J.icon('x')), J.avatar(p, 'sm'), h('b', null, p.name), h('span', { class: 'muted', style: 'margin-inline-start:auto' }, 'ما كمل')));
    });
    return box;
  }

  function wordTiles(word, tv) {
    return h('div', { class: 'tile-row' }, [...word].map((c, i) => h('span', { class: 'tile ok' + (tv ? ' tile--tv' : ''), style: `animation-delay:${i * 90}ms` }, c)));
  }

  /** كل الكلمات التي كانت مقبولة في هذه الجولة */
  function acceptedChips(v) {
    // فيه كلمات لها ترتيبات كثيرة: نقدم كلمة الجولة، ثم اللي كتبها اللاعبين، والباقي كعدد
    const typed = new Set((v.review || []).map((r) => r.accepted && r.accepted.text)), max = 8;
    const all = [...(v.acceptedWords || [])].sort((a, b) => (b.kind === 'target') - (a.kind === 'target') || typed.has(b.text) - typed.has(a.text)), rest = all.length - max;
    if (all.length < 2) return null;
    return h('div', { class: 'stack-sm center' },
      h('div', { class: 'muted', style: 'font-size:.85em' }, 'الكلمات اللي تنقبل من هذي الحروف'),
      h('div', { class: 'row', style: 'justify-content:center' }, all.slice(0, max).map((a) => h('span', { class: 'badge ' + (a.kind === 'target' ? 'badge--ok' : '') }, J.icon('check'), a.text)), rest > 0 ? h('span', { class: 'badge' }, `+${rest}`) : null));
  }

  /** مراجعة القبول/الرفض لكل لاعب */
  function reviewItems(v) {
    const items = [];
    (v.review || []).forEach((r) => {
      if (r.accepted) items.push({ id: r.id, ok: true, text: `«${r.accepted.text}» صح، المركز ${r.place}${r.tie ? ' (تعادل)' : ''}`, reason: `${r.accepted.reason}، ${r.points} نقطة` });
      else items.push({ id: r.id, ok: null, text: 'ما كمل الكلمة', reason: 'ما أخذ نقاط هالجولة' });
      (r.rejected || []).forEach((x) => items.push({ id: r.id, ok: false, text: `«${x.text}» غلط`, reason: x.reason }));
    });
    return items;
  }

  J.games.ratibha = {
    guide: {
      goal: 'تطلع لكم حروف ملخبطة، والشاطر يرتبها كلمة صح قبل غيره.',
      steps: [
        { icon: 'tiles', text: 'اضغط الحروف بالترتيب لين تكمل كلمة. أي كلمة صحيحة من نفس الحروف تنقبل.' },
        { icon: 'refresh', text: 'غلطت؟ اضغط الحرف من فوق يرجع مكانه، وجرب مرة ثانية.' },
        { icon: 'bulb', text: 'بعد 30 ثانية يطلع لغز يساعدك.' },
      ],
      win: 'الأول ياخذ 100 نقطة، والثاني 70، والثالث 50. وآخر واحد ما ياخذ شي.',
    },
    coach(v, role) {
      if (v.stage === 'reveal') return null;
      if (role === 'player') return v.me && v.me.done ? { text: 'خلصت! ارتاح لين يخلصون الباقين', icon: 'check-circle' } : { text: 'رتب الحروف وطلع الكلمة', sub: v.hint ? 'طلع لك تلميح، اقراه' : 'اضغط الحروف بالترتيب، والأسرع ياخذ أكثر', icon: 'tiles', mine: true };
      return { text: 'رتبوا الحروف من جوالاتكم', sub: v.hint ? 'طلع التلميح!' : 'الأسرع ياخذ نقاط أكثر', icon: 'tiles' };
    },
    player(root, ctx) {
      const v = ctx.view; if (!v) return;
      if (v.stage === 'reveal') {
        J.mountKeyed(root, 'reveal', () => {
          root.append(
            h('div', { class: 'card stack center' }, h('div', { class: 'muted' }, 'الكلمة كانت'), wordTiles(v.word, false), acceptedChips(v)),
            h('div', { class: 'card' }, rankingList(v)),
            h('div', { class: 'card' }, h('details', { class: 'fold', open: '' }, h('summary', null, J.icon('info'), 'ليش صح وليش غلط'), J.ui.review(reviewItems(v)))));
          return () => {};
        }, ctx);
        return;
      }
      J.mountKeyed(root, 'play', () => {
        let placed = [], lastSent = '', lastAttempts = 0;
        const hint = h('div', { class: 'tv-hint hidden', style: 'font-size:var(--fs-md);max-width:100%' });
        const ans = h('div', { class: 'tile-row' });
        const pool = h('div', { class: 'tile-row' });
        const timer = h('div', { class: 'pbar' }, h('i'));
        const clear = h('button', { class: 'btn btn--ghost', onclick: () => { placed = []; lastSent = ''; draw(); J.sfx.play('tap'); } }, J.icon('trash'), 'مسح الكل');
        const board = h('div', { class: 'stack' }, hint, h('div', { class: 'card stack' }, ans, pool), clear);
        const done = h('div', { class: 'card wait-card hidden' }, h('div', { class: 'ic-badge' }, J.icon('check-circle')), h('div', { class: 'h2' }, 'كفو! خلصت'), h('div', { class: 'muted' }, 'ننتظر الباقين'));
        root.append(timer, board, done);
        const tiles = v.tiles;
        function draw() {
          ans.textContent = ''; pool.textContent = '';
          for (let s = 0; s < tiles.length; s++) {
            const idx = placed[s];
            ans.append(idx != null
              ? h('span', { class: 'tile filled', onclick: () => { placed.splice(s, 1); J.sfx.play('tap'); draw(); } }, tiles[idx].ch)
              : h('span', { class: 'tile slot' }, ''));
          }
          tiles.forEach((t) => pool.append(h('span', { class: 'tile' + (placed.includes(t.i) ? ' used' : ''), onclick: () => {
            if (placed.includes(t.i) || placed.length >= tiles.length) return;
            placed.push(t.i); J.sfx.play('tap'); draw();
            if (placed.length === tiles.length) {
              const k = placed.join(',');
              if (k !== lastSent) { lastSent = k; J.act('submit', { order: placed.slice() }); }
            }
          } }, t.ch)));
        }
        draw();
        return (c) => {
          const vv = c.view;
          if (!timer.dataset.total) timer.dataset.total = Math.max(1000, vv.limitAt - J.now());
          timer.dataset.deadline = vv.limitAt;
          hint.classList.toggle('hidden', !vv.hint);
          hint.textContent = '';
          if (vv.hint) hint.append(J.icon('bulb'), 'تلميح: ' + vv.hint);
          const isDone = vv.me && vv.me.done;
          board.classList.toggle('hidden', !!isDone); done.classList.toggle('hidden', !isDone);
          if (vv.me && vv.me.attempts > lastAttempts && !isDone) { ans.classList.remove('shake'); void ans.offsetWidth; ans.classList.add('shake'); lastAttempts = vv.me.attempts; }
        };
      }, ctx);
    },

    tv(root, ctx) {
      const v = ctx.view; if (!v) return;
      if (v.stage === 'reveal') {
        J.mountKeyed(root, 'reveal', () => {
          root.append(h('div', { class: 'muted' }, 'الكلمة كانت'), wordTiles(v.word, true), acceptedChips(v) || '', rankingList(v, true));
          return () => {};
        }, ctx);
        return;
      }
      J.mountKeyed(root, 'play', () => {
        const label = h('div', { class: 'tv-hero', style: 'font-size:clamp(28px,3.6vw,60px)' }, 'وش الكلمة؟');
        const row = h('div', { class: 'tile-row' }, v.tiles.map((t, i) => h('span', { class: 'tile tile--tv floaty', style: `--rot:${(i % 2 ? 1 : -1) * (2 + (i % 3))}deg;animation-delay:${i * 180}ms` }, t.ch)));
        const hint = h('div', { class: 'tv-hint hidden' });
        const timer = h('div', { class: 'big-timer', 'data-tick': '1' });
        const stat = h('div');
        root.append(label, row, hint, timer, stat);
        return (c) => {
          const vv = c.view;
          timer.dataset.deadline = vv.limitAt;
          hint.classList.toggle('hidden', !vv.hint);
          hint.textContent = '';
          if (vv.hint) hint.append(J.icon('bulb'), 'تلميح: ' + vv.hint);
          stat.textContent = ''; stat.append(J.statusRow(vv.progress));
        };
      }, ctx);
    },
  };
})();
