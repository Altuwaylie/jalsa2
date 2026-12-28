/* واجهة «عجلة الحروف» — العجلة على الشاشة الكبيرة، وعلى الجوال لوحة الحروف والكتابة والاعتراض */
(function () {
  const J = window.Jalsa, h = J.h;

  if (!document.getElementById('ajl-css')) document.head.append(h('style', { id: 'ajl-css' }, `
.ajl-play{display:flex;flex-direction:column;gap:10px}
.ajl-cat{display:inline-flex;align-items:center;gap:.4em;font-weight:700;padding:.2em .9em;border-radius:99px;background:var(--c-gold);color:var(--c-text)}
.ajl-go{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 16px;border-radius:var(--r-lg);background:var(--c-primary);color:var(--c-text-inverse);scroll-margin-top:8px}
.ajl-go b{display:block;font-size:44px;line-height:1.15}
.ajl-go small{font-size:17px;font-weight:700}
.ajl-sec{font-weight:700;font-variant-numeric:tabular-nums;line-height:1}
.ajl-go .ajl-sec{font-size:62px;color:var(--c-gold)}
.ajl-flash{position:fixed;inset:0;z-index:60;display:grid;place-items:center;pointer-events:none;background:var(--c-primary);color:var(--c-text-inverse);font-weight:700;font-size:min(34vw,190px);line-height:1;animation:ajl-flash .8s ease both}
@keyframes ajl-flash{0%{opacity:0;transform:scale(.7)}18%{opacity:1;transform:scale(1.04)}55%{opacity:1;transform:none}100%{opacity:0;transform:scale(1.15)}}
.ajl-row{display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:stretch}
.ajl-slot{width:58px;display:grid;place-items:center;border-radius:var(--r-md);background:var(--c-gold);color:var(--c-text);font-weight:700;font-size:32px;line-height:1}
.ajl-slot.none{background:var(--c-surface);border:2px dashed var(--c-edge);color:var(--c-text-muted)}
.ajl-in{min-width:0;height:58px;padding:0 14px;border-radius:var(--r-md);border:2px solid var(--c-primary);background:var(--c-surface-raised);color:var(--c-text);font:inherit;font-weight:700;font-size:23px}
.ajl-send{min-width:64px;border:0;border-radius:var(--r-md);background:var(--c-primary);color:var(--c-text-inverse);font:inherit;font-weight:700;font-size:19px;box-shadow:0 4px 0 var(--c-primary-edge);cursor:pointer}
.ajl-send:active{transform:translateY(4px);box-shadow:none}
.ajl-bad{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px;padding:4px 12px;border-radius:var(--r-md);font-weight:700;line-height:1.35}
.ajl-bad.on{background:var(--c-danger);color:var(--c-text-inverse);animation:shake .35s}
.ajl-bad button{flex:none;min-height:38px;padding:2px 12px;border-radius:99px;border:0;background:var(--c-surface-raised);color:var(--c-danger);font:inherit;font-weight:700;cursor:pointer}
.ajl-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}
.ajl-l{position:relative;aspect-ratio:1;max-height:62px;width:100%;padding:0;display:grid;place-items:center;border-radius:var(--r-md);border:2px solid var(--c-edge);background:var(--c-surface-raised);color:var(--c-text);font:inherit;font-weight:700;font-size:25px;line-height:1}
.ajl-grid.live .ajl-l:not(.used){cursor:pointer;border-color:var(--c-primary);box-shadow:0 3px 0 var(--c-primary-edge)}
.ajl-grid.live .ajl-l:not(.used):active{transform:translateY(3px);box-shadow:none}
.ajl-l.hard::after,.ajl-w.hard::after{content:"";position:absolute;top:8%;inset-inline-end:8%;width:.32em;height:.32em;border-radius:50%;background:var(--c-danger)}
.ajl-l.on,.ajl-w.on{background:var(--c-gold)!important;border-color:var(--c-gold-edge)!important;color:var(--c-text)!important}
.ajl-l.used,.ajl-w.used{opacity:.32;background:var(--c-bg-soft);border-style:dashed;box-shadow:none}
@media (max-width:350px){.ajl-l{font-size:21px}}
.ajl-grid.mini .ajl-l{aspect-ratio:auto;height:34px;font-size:19px}
.ajl-now{display:flex;align-items:center;gap:12px;padding:12px 16px}
.ajl-now>div:nth-child(2){flex:1;min-width:0;font-weight:700;font-size:20px;line-height:1.35}
.ajl-now .ajl-sec{font-size:40px;color:var(--c-primary)}
.ajl-now small{display:block;font-size:16px;font-weight:400;color:var(--c-text-muted)}
.ajl-word{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px}
.ajl-word b{font-size:26px;line-height:1.25;display:block;overflow-wrap:anywhere}
.ajl-obj{flex:none;min-height:56px;padding:4px 18px;border:0;border-radius:var(--r-md);background:var(--c-danger);color:var(--c-text-inverse);font:inherit;font-weight:700;font-size:20px;line-height:1.25;box-shadow:0 5px 0 var(--c-danger-edge);cursor:pointer}
.ajl-obj:active{transform:translateY(5px);box-shadow:none}
.ajl-obj.sure{background:var(--c-gold);color:var(--c-text);box-shadow:0 5px 0 var(--c-gold-edge);font-size:17px}
.ajl-men{display:flex;flex-wrap:wrap;justify-content:center;gap:.45em}
.ajl-man{display:inline-flex;align-items:center;gap:.4em;padding:.15em .8em .15em .15em;padding-inline:.15em .8em;border-radius:99px;border:2px solid var(--c-edge);background:var(--c-surface);font-weight:700}
.ajl-man.now{background:var(--c-primary);border-color:var(--c-primary);color:var(--c-text-inverse)}
.ajl-man.next{border-color:var(--c-gold-edge);background:var(--c-gold);color:var(--c-text)}
.ajl-man.out{opacity:.45;text-decoration:line-through}
.ajl-case{display:flex;flex-direction:column;gap:12px;text-align:center;border:3px solid var(--c-danger)}
.ajl-case.ok{border-color:var(--c-success)}
.ajl-case .big{font-weight:700;font-size:1.9em;line-height:1.25;overflow-wrap:anywhere}
.ajl-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.ajl-two .btn{min-width:0;padding-inline:8px}
.ajl-tv{width:100%;display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:clamp(12px,2.4vw,48px);align-items:center;font-size:clamp(18px,1.9vw,38px)}
.ajl-wheel{position:relative;width:min(100%,64vh);aspect-ratio:1;margin-inline:auto;container-type:inline-size}
.ajl-ring{position:absolute;inset:0;border-radius:50%;background:var(--c-bg-soft);border:3px solid var(--c-edge)}
.ajl-w{position:absolute;left:calc(50% + var(--x)*44%);top:calc(50% + var(--y)*44%);width:9.2cqw;height:9.2cqw;margin:-4.6cqw;display:grid;place-items:center;border-radius:50%;border:2px solid var(--c-primary);background:var(--c-surface-raised);color:var(--c-text);font-weight:700;font-size:5.4cqw;line-height:1;transition:opacity .3s,transform .3s}
.ajl-w.on{transform:scale(1.35);z-index:2}
.ajl-hub{position:absolute;inset:17%;border-radius:50%;background:var(--c-surface-raised);border:3px solid var(--c-gold-edge);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.4cqw;text-align:center;font-weight:700;font-size:5cqw;line-height:1.25;padding:5cqw}
.ajl-hub .ajl-sec{font-size:19cqw;color:var(--c-primary)}
.ajl-hub .word{font-size:8.5cqw;color:var(--c-success);overflow-wrap:anywhere}
.ajl-hub .word.no{color:var(--c-danger)}
.ajl-side{display:flex;flex-direction:column;gap:.8em;align-items:center;text-align:center;min-width:0}
.ajl-side .ajl-cat{font-size:1.5em}
.ajl-side .ajl-case{width:100%}
.live-in .ajl-tv{font-size:16px}
body[data-device=phone] .live-in .ajl-tv{grid-template-columns:minmax(0,1fr)}
`));

  const name = (id) => J.player(id).name;
  const secs = (v, cls = '') => (v.turn ? h('div', { class: 'ajl-sec ' + cls, 'data-deadline': v.turn.endsAt, 'data-total': v.turn.total, 'data-tick': '1' }, Math.max(0, Math.ceil((v.turn.endsAt - J.now()) / 1000))) : null);
  const catChip = (v) => h('div', { class: 'ajl-cat' }, J.icon(v.icon), v.category);
  const men = (v) => h('div', { class: 'ajl-men' }, v.order.map((id) => { const p = J.player(id); return h('span', { class: 'ajl-man ' + (!v.alive.includes(id) ? 'out' : v.turn && v.turn.pid === id ? 'now' : v.next === id ? 'next' : '') }, J.avatar(p, 'sm'), p.name); }));
  const button = (cls, text, fn) => h('button', { type: 'button', class: cls, onclick: fn }, text);

  /** بطاقة الاعتراض والقرار. actions للي يقرر */
  function caseCard(v, actions) {
    const d = v.verdict, a = v.appeal;
    if (d) return h('div', { class: 'card ajl-case' + (d.valid ? ' ok' : '') }, h('div', { class: 'big' }, `«${d.word}»`), h('div', { class: 'h2' }, d.text), d.gone ? h('div', { class: 'ajl-men' }, h('span', { class: 'ajl-man' }, J.avatar(J.player(d.gone), 'sm'), `${name(d.gone)} طلع`)) : null);
    if (!a) return null;
    return h('div', { class: 'card ajl-case' },
      h('div', { class: 'h2' }, a.kind === 'defend' ? `${name(a.pid)} يقول كلمته صحيحة` : `${name(a.by)} اعترض على ${name(a.pid)}`),
      h('div', { class: 'big' }, `«${a.word}»`), h('div', { class: 'muted' }, `الفئة: ${v.category}، والحرف: ${a.letter}`),
      a.listed !== undefined ? h('div', { class: 'muted' }, a.listed ? 'الكلمة موجودة في قاموس اللعبة' : 'الكلمة مو موجودة في قاموس اللعبة') : null,
      actions, h('div', { class: 'muted' }, a.judge === 'host' ? 'الوقت واقف لين يقرر الهوست' : `التصويت: ${a.voted} من ${a.jury}`), J.ui.timer({ endsAt: a.endsAt, total: a.total }, false));
  }
  const judge = (send) => h('div', { class: 'ajl-two' }, h('button', { type: 'button', class: 'btn btn--primary btn--lg', onclick: () => send(true) }, J.icon('check'), 'صحيحة'), h('button', { type: 'button', class: 'btn btn--danger btn--lg', onclick: () => send(false) }, J.icon('x'), 'غلط'));

  function grid(v, onpick, mini) {
    const els = v.letters.map((x) => h(onpick ? 'button' : 'div', { type: onpick ? 'button' : null, class: 'ajl-l' + (x.hard ? ' hard' : ''), 'data-l': x.l, onclick: onpick ? () => onpick(x.l) : null }, x.l));
    const el = h('div', { class: 'ajl-grid' + (onpick ? ' live' : '') + (mini ? ' mini' : '') }, els);
    el.sync = (vv, pick) => vv.letters.forEach((x, i) => { els[i].classList.toggle('used', !!x.by); els[i].classList.toggle('on', !x.by && pick === x.l); if (onpick) els[i].disabled = !!x.by; });
    return el;
  }

  /** زر الاعتراض بضغطتين، عشان ما يطلع أحد بالغلط */
  function objectBtn() {
    let sure = null;
    const o = button('ajl-obj', 'اعتراض', () => {
      if (sure) { clearTimeout(sure); sure = null; J.act('object'); return; }
      o.classList.add('sure'); o.textContent = 'متأكد؟ لو صحيحة تطلع';
      sure = setTimeout(() => { sure = null; o.classList.remove('sure'); o.textContent = 'اعتراض'; }, 3000);
    });
    return o;
  }
  const lastWord = (v, mine, btn) => h('div', { class: 'card ajl-word' }, h('div', null, h('span', { class: 'muted' }, `${mine ? 'كلمتك' : 'كلمة ' + name(v.last.pid)} بحرف ${v.last.letter}`), h('b', null, v.last.word)), btn);

  /** دورك: الحروف والكتابة */
  function myTurn(root, v0) {
    let letter = null, badN = 0, auto = false, sent = '';
    const slot = h('div', { class: 'ajl-slot none' }, '؟'), bad = h('div', { class: 'ajl-bad' }, 'النقطة الحمراء حرف صعب، وعليه 15 زيادة');
    const input = h('input', { class: 'ajl-in', type: 'text', maxlength: 30, autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', dir: 'rtl', lang: 'ar', enterkeyhint: 'send', placeholder: 'اختار حرف', 'aria-label': 'اكتب الكلمة' });
    const head = h('div', { class: 'ajl-go' }, h('div', null, h('b', null, 'دورك!'), h('small', null, `هات كلمة من: ${v0.category}`)), secs(v0));
    const send = () => {
      const word = input.value.trim(); if (!word) { input.focus(); return; }
      if (!letter) { bad.className = 'ajl-bad on'; bad.textContent = 'اختار الحرف أول'; return; }
      if (letter + word === sent) return; sent = letter + word; J.act('word', { letter, word });
    };
    const g = grid(v0, (l) => {
      letter = l; slot.textContent = l; slot.className = 'ajl-slot'; input.placeholder = `كلمة تبدا بـ ${l}`;
      J.sfx.play('tap'); J.act('pick', { letter: l }); g.sync(J.state.game.view, l);
      input.focus({ preventScroll: true }); setTimeout(() => head.scrollIntoView({ block: 'start', behavior: 'smooth' }), 60);
    });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); send(); } });
    root.append(h('div', { class: 'ajl-play' }, head, h('div', { class: 'ajl-row' }, slot, input, button('ajl-send', 'أرسل', send)), bad, g, v0.me.object ? lastWord(v0, false, objectBtn()) : null));
    if (v0.phase === 'turn') { root.append(h('div', { class: 'ajl-flash', 'aria-hidden': 'true' }, 'دورك!')); if (navigator.vibrate) { try { navigator.vibrate([120, 60, 180]); } catch (e) { /* تجاهل */ } } }
    const tick = setInterval(() => {                                       // خلص الوقت وهو كاتب كلمة؟ نرسلها له
      if (!head.isConnected) { clearInterval(tick); return; }
      const t = J.state && J.state.game && J.state.game.view && J.state.game.view.turn;
      if (t && !auto && letter && input.value.trim() && t.endsAt - J.now() < 120) { auto = true; send(); }
    }, 60);
    return (c) => {
      const v = c.view; g.sync(v, letter);
      if (v.bad && v.bad.n !== badN) {
        badN = v.bad.n; sent = ''; auto = false; bad.className = 'ajl-bad'; void bad.offsetWidth; bad.className = 'ajl-bad on'; bad.textContent = '';
        bad.append(h('span', null, `«${v.bad.word}» ${v.bad.why}`)); if (v.bad.ask) bad.append(button('', 'كلمتي صحيحة', () => J.act('defend')));
        input.select();
      }
    };
  }

  /** مو دورك: من يلعب، وآخر كلمة مع زر الاعتراض */
  function watch(root) {
    const top = h('div', { class: 'ajl-play' }), box = h('div', { class: 'ajl-play' });
    root.append(top); top.append(box);
    let sig = '', g = null;
    return (c) => {
      const v = c.view, m = v.me, k = JSON.stringify([v.phase, v.turn, v.last, v.appeal, v.verdict, v.alive, m, v.next, v.flash]);
      if (!g) { g = grid(v, null, true); top.append(g); }
      g.sync(v, v.pick);
      if (k === sig) return; sig = k; box.textContent = '';
      if (v.phase === 'ready') { box.append(h('div', { class: 'card center stage-in' }, h('div', { class: 'muted' }, 'فئة هذي الجولة'), h('div', { style: 'font-size:34px;margin:8px 0' }, catChip(v)), h('div', { class: 'h2' }, m.next ? 'أنت أول واحد، جهز كلمتك!' : `يبدا ${name(v.next)}`), h('div', { class: 'ajl-sec', style: 'font-size:54px', 'data-deadline': v.startAt }, ''))); return; }
      if (v.appeal || v.verdict) {
        const vote = m.vote ? (m.voted === null ? judge((ok) => J.act('vote', { ok })) : h('div', { class: 'badge badge--auto' }, J.icon('check'), `صوتك: ${m.voted ? 'صحيحة' : 'غلط'}`)) : null;
        box.append(caseCard(v, vote)); return;
      }
      if (m.next && v.turn) box.append(h('div', { class: 'win-banner', style: 'font-size:24px' }, J.icon('alert'), 'أنت الجاي، جهز كلمتك!'));
      if (!m.alive) box.append(h('div', { class: 'card center muted' }, 'طلعت من هذي الجولة، ترجع الجولة الجاية'));
      if (v.turn) box.append(h('div', { class: 'card ajl-now' }, J.avatar(J.player(v.turn.pid)), h('div', null, `الدور على ${name(v.turn.pid)}`, h('small', null, `الفئة: ${v.category}`)), secs(v)));
      else if (v.flash && v.flash.kind === 'timeout') box.append(h('div', { class: 'card ajl-now' }, J.avatar(J.player(v.flash.pid)), h('div', null, `${name(v.flash.pid)} خلص وقته وطلع`)));
      if (v.last && v.last.open) {
        const o = m.object ? objectBtn() : null;
        box.append(lastWord(v, v.last.pid === c.me.id, o));
      }
      box.append(men(v));
    };
  }

  const WHY = { last: 'آخر واحد بقى في العجلة', letters: 'خلصت الحروف وهم صامدين', host: 'الهوست أنهى الجولة', empty: 'ما بقى أحد متصل' };
  function reveal(v, tv) {
    const w = v.winners, got = v.letters.filter((x) => x.by);
    return h('div', { class: 'ajl-play', style: tv ? 'width:100%;gap:.7em' : '' },
      h('div', { class: 'win-banner stage-in', style: tv ? '' : 'font-size:26px' }, J.icon(w.length ? 'trophy' : 'info'), w.length ? w.length > 3 ? `صمد ${w.length} لاعبين` : w.map(name).join(' و') : 'ما فاز أحد'),
      h('div', { class: 'center muted' }, `${WHY[v.why]}. الفئة: ${v.category}`),
      got.length ? h('div', { class: 'card', style: tv ? 'padding:.5em' : '' }, h('div', { class: 'ajl-men', style: tv ? 'font-size:.55em' : '' }, got.map((x) => h('span', { class: 'ajl-man', style: 'padding-inline-start:.8em' }, x.word)))) : null,
      v.missed.length ? h('div', { class: 'card center', style: tv ? 'padding:.5em;font-size:.65em' : '' }, h('div', { class: 'muted' }, 'حروف ما لحقتوا عليها، وكان ممكن:'), h('div', { class: tv ? '' : 'h3', style: 'font-weight:700' }, v.missed.map((x) => x.word).join('، '))) : null);
  }

  J.games.ajla = {
    guide: {
      goal: 'كل جولة لها فئة. لما يجي دورك اختار حرف وجيب كلمة من الفئة تبدا فيه.',
      steps: [
        { icon: 'clock', text: 'عندك 10 ثواني تختار الحرف وتكتب. الحرف اللي ينلعب يبهت وما يتكرر، واللي يخلص وقته يطلع.' },
        { icon: 'check-circle', text: 'الموقع يفحص الكلمة. غلط؟ جرب ثاني في نفس الوقت. وال التعريف ما تنحسب، فالرياض حرفها ر.' },
        { icon: 'hand', text: 'شاك في كلمة غيرك؟ اضغط «اعتراض» ويوقف الوقت لين ينحسم. لو طلعت صحيحة تطلع أنت، ولو غلط يطلع صاحبها.' },
      ],
      win: 'كل كلمة 20 نقطة، والحرف الصعب 15 زيادة، وآخر واحد يبقى 100.',
    },
    coach(v, role) {
      if (v.stage === 'reveal') return null;
      const m = role === 'player' && v.me;
      if (v.appeal) {
        if (role === 'host' && v.appeal.judge === 'host') return { text: 'القرار عندك: صحيحة أو غلط؟', icon: 'ballot', mine: true };
        if (m && m.vote && m.voted === null) return { text: 'صوت: الكلمة صحيحة أو غلط؟', icon: 'ballot', mine: true };
        return { text: 'اعتراض! الوقت واقف', icon: 'hand' };
      }
      if (v.verdict) return { text: v.verdict.text, icon: 'info' };
      if (v.phase === 'ready') return { text: `الفئة: ${v.category}`, icon: 'compass' };
      if (m && m.turn) return { text: 'دورك! اختار حرف واكتب', icon: 'alert', mine: true };
      if (m && m.next) return { text: 'أنت الجاي، خلك جاهز', icon: 'alert' };
      return v.turn ? { text: `الدور على ${name(v.turn.pid)}`, icon: 'hourglass' } : { text: 'الدور الجاي', icon: 'hourglass' };
    },

    player(root, ctx) {
      const v = ctx.view; if (!v || !v.me) return;
      if (v.stage === 'reveal') { J.mountKeyed(root, 'reveal', () => { root.append(reveal(v)); return () => {}; }, ctx); return; }
      if (v.me.turn) J.mountKeyed(root, 'turn' + v.turnNo + ':' + v.turn.endsAt, () => myTurn(root, v), ctx);
      else J.mountKeyed(root, 'watch', () => watch(root), ctx);
    },

    tv(root, ctx) {
      const v = ctx.view; if (!v) return;
      if (v.stage === 'reveal') { J.mountKeyed(root, 'reveal', () => { root.append(reveal(v, true)); return () => {}; }, ctx); return; }
      J.mountKeyed(root, 'play', () => {
        const n = v.letters.length, hub = h('div', { class: 'ajl-hub' }), side = h('div', { class: 'ajl-side' });
        const els = v.letters.map((x, i) => { const a = -Math.PI / 2 - (i / n) * 2 * Math.PI; return h('div', { class: 'ajl-w' + (x.hard ? ' hard' : ''), vars: { '--x': Math.cos(a).toFixed(4), '--y': Math.sin(a).toFixed(4) } }, x.l); });
        root.append(h('div', { class: 'ajl-tv' }, h('div', { class: 'ajl-wheel' }, h('div', { class: 'ajl-ring' }), els, hub), side));
        let sig = '';
        return (c) => {
          const vv = c.view;
          vv.letters.forEach((x, i) => { els[i].classList.toggle('used', !!x.by); els[i].classList.toggle('on', !x.by && vv.pick === x.l); });
          const k = JSON.stringify([vv.phase, vv.turn, vv.last, vv.appeal, vv.verdict, vv.alive, vv.bad, vv.next, vv.flash]);
          if (k === sig) return; sig = k; hub.textContent = ''; side.textContent = '';
          if (vv.phase === 'ready') hub.append(h('div', null, 'نبدا بعد'), h('div', { class: 'ajl-sec', 'data-deadline': vv.startAt }, ''), h('div', null, vv.next ? `أول واحد ${name(vv.next)}` : ''));
          else if (vv.turn) hub.append(J.avatar(J.player(vv.turn.pid)), h('div', null, name(vv.turn.pid)), secs(vv), vv.bad ? h('div', { class: 'word no', style: 'font-size:5cqw' }, `«${vv.bad.word}» غلط`) : '');
          else if (vv.appeal || vv.verdict) hub.append(J.icon('hand', 60), h('div', { class: 'word no' }, vv.appeal ? 'الوقت واقف' : 'القرار'));
          else if (vv.flash) hub.append(J.avatar(J.player(vv.flash.pid)), h('div', null, name(vv.flash.pid)), h('div', { class: 'word' + (vv.flash.kind === 'ok' ? '' : ' no') }, vv.flash.kind === 'ok' ? vv.last.word : 'خلص وقته!'));
          side.append(catChip(vv));
          if (vv.appeal || vv.verdict) side.append(caseCard(vv, null));
          else {
            if (vv.last) side.append(h('div', { class: 'card', style: 'width:100%' }, h('div', { class: 'muted' }, `آخر كلمة، ${name(vv.last.pid)} بحرف ${vv.last.letter}`), h('div', { style: 'font-weight:700;font-size:1.6em;line-height:1.3' }, vv.last.word)));
            if (vv.next && vv.phase !== 'ready') side.append(h('div', { style: 'font-weight:700' }, `الجاي: ${name(vv.next)}`));
          }
          if (!vv.appeal) side.append(h('div', { style: vv.order.length > 7 ? 'font-size:.72em' : '' }, men(vv)));
        };
      }, ctx);
    },

    /** الهوست: ما يطلع له شي إلا وقت الاعتراض */
    host(root, ctx) {
      const v = ctx.view, on = v && v.appeal && v.appeal.judge === 'host';
      J.mountKeyed(root, on ? 'case' + v.appeal.endsAt : 'none', () => { if (on) root.append(caseCard(v, judge((ok) => J.hostAct('rule', { ok })))); return () => {}; }, ctx);
    },
  };
})();
