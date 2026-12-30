/* arena.js — العرض الحماسي على التلفزيون: لكل لعبة مشهد من فكرتها.
 *   اسبقهم: سباق هجن | رتبها: بيبان تنفتح وبعدها نخلة | كملها: قدور وصنارات وبعدها فناجيل | اطرحه: طابور المشتبهين
 *   القطها: صقر بين الخيمتين وبعدها ساريات | جرهم: مجلس الحكومة والسجن | قبلك: طابور على الجرس وبعدها مطرقة القوة
 *   اهبدها: أرضية تنفتح وبعدها مناطيد | مافيا: الحارة | عجلة الحروف: قنبلة تنتقل وبعدها صواريخ | تذكرها: أبراج
 *
 * الصدق: يرسم من نفس البيانات اللي توصل التلفزيون أصلا، وكل حركة وراها شي صار فعلا. ما فيه حركة مزيفة ولا سر.
 * الإطفاء: display.tvArena = false في platform.config.js يرجع التلفزيون مثل قبل بالضبط، أو زر النجوم فوق في شاشة التلفزيون.
 * لعبة جديدة: ياخذ لها مشهد من progress ومن النقاط لحاله. ولو تبي شي خاص، حط tvScene(v, game) في واجهة اللعبة
 *   ويرجع { kind:'cells', skin, items:[{ id, state, p }], say } أو { kind:'majlis'|'race', ... }، و tvRise: 'balloon' لشكل النقاط. */
(function () {
  const J = window.Jalsa, h = J.h, KEY = 'jalsa.arena';
  const store = { get: () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } }, set: (v) => { try { localStorage.setItem(KEY, v); } catch (e) { /* عادي */ } } };
  const NS = 'http://www.w3.org/2000/svg';
  const svg = (box, cls, html) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', box); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true'); s.innerHTML = html; return s; };       // رسمات ثابتة من هذا الملف بس
  const camel = () => svg('0 0 66 50', 'ar-camel', '<g class="leg b"><path d="M25 31l-3 8 1 9"/></g><g class="leg a"><path d="M47 31l3 8-2 9"/></g><path class="nk" d="M19 27Q8 27 8 11"/><path class="bd" d="M13 28q0-9 10-9 3-8 9-8t9 8q13 0 13 9 0 7-9 7H22q-9 0-9-7z"/><ellipse class="bd" cx="6.500" cy="9.500" rx="5.500" ry="3.700"/><path class="ln" d="M53 24q6 2 5 10"/><circle class="ey" cx="6" cy="8.500" r="1"/><path class="sd" d="M24 18q8-5 17 0l2 11H22z"/><path class="fr" d="M22 29h21"/><g class="leg a"><path d="M21 32l-1 8 2 8"/></g><g class="leg b"><path d="M43 32l1 8-2 8"/></g>');
  const GOALS = {
    flag: () => svg('0 0 30 60', 'ar-goal', '<path class="ln" d="M6 2v56"/><path class="r" d="M6 4h20l-5 7 5 7H6z"/>'),
    tent: () => svg('0 0 70 60', 'ar-goal', '<path class="r" d="M35 6L66 56H4z"/><path class="w" d="M35 6l9 50H26z"/><path class="k" d="M35 28l5 28H30z"/>'),
    bell: () => svg('0 0 50 60', 'ar-goal', '<path class="y" d="M5 44q6-6 6-18Q13 8 25 8t14 18q0 12 6 18z"/><path class="ln" d="M25 8V3M5 44h40"/><circle class="o" cx="25" cy="50" r="5"/>'),
  };
  const TOKENS = {
    bomb: () => svg('0 0 60 70', '', '<path class="ln fz" d="M36 24q4-14 14-12"/><path class="o sp" d="M52 2l2 7 6 1-5 5 2 7-6-4-6 3 2-7-4-5 6-1z"/><circle class="k" cx="27" cy="44" r="22"/><path class="w n0" d="M14 36q4-9 12-10-7 5-8 12z"/><path class="k" d="M31 18l10 6-4 7-10-6z"/>'),
    falcon: () => svg('0 0 120 80', '', '<path class="br wl" d="M54 38Q34 4 2 10q10 6 12 14-6 0-8 2 10 4 12 10-4 0-6 3 18 12 42 11z"/><path class="br wr" d="M66 38Q86 4 118 10q-10 6-12 14 6 0 8 2-10 4-12 10 4 0 6 3-18 12-42 11z"/><path class="w" d="M60 18q12 0 13 16 0 22-13 34-13-12-13-34 1-16 13-16z"/><path class="br" d="M60 14q10 0 11 12-11-5-22 0 1-12 11-12z"/><path class="y" d="M57 27h6l-3 7z"/><circle class="k n0" cx="55" cy="24" r="1.800"/><circle class="k n0" cx="65" cy="24" r="1.800"/><path class="br" d="M52 60h16l4 18H48z"/>'),
  };
  const name = (id) => J.player(id).name;
  const vibes = { flag: 'خط النهاية', tent: 'الخيمة', bell: 'الجرس' };

  /* ───────── السباق ───────── */
  function race(root) {
    const roads = [], men = {}; let kind = '';
    return (s) => {
      const two = s.items.length > 8, n = two ? Math.ceil(s.items.length / 2) : s.items.length;            // أكثر من 8: مضمارين جنب بعض بنفس الطول
      while (roads.length < (two ? 2 : 1)) { const goal = h('div', { class: 'ar-end' }), road = h('div', { class: 'ar-road' + (two ? ' half' : '') }, goal); roads.push({ road, goal }); root.append(road); }
      for (const { road } of roads) road.style.setProperty('--n', n);
      for (const { road } of roads) road.style.setProperty('--gap', `${Math.min(4, 16.5 / Math.max(1, n - 1)).toFixed(2)}vh`);
      if (kind !== s.goal) { kind = s.goal; for (const { goal } of roads) { goal.textContent = ''; goal.append(GOALS[kind](), h('i')); } }
      const best = s.crown ? Math.max(...s.items.map((x) => x.x)) : 2;
      s.items.forEach((x, i) => {
        let m = men[x.id];
        if (!m) {
          const p = J.player(x.id), el = h('div', { class: 'ar-run', vars: { '--i': i % n, '--tc': J.teamColor(p.teamId) } }, h('div', { class: 'ar-body' }, camel(), h('div', { class: 'ar-rider' }, J.avatar(p, 'sm', true)), h('span', { class: 'ar-top' })), h('b', null, p.name, h('em')));
          m = men[x.id] = { el, x: null, top: '' }; roads[Math.floor(i / n)].road.append(el);
        }
        const go = m.x !== null && Math.abs(x.x - m.x) > 0.002;
        m.el.style.setProperty('--x', Math.max(0, Math.min(1, x.x)).toFixed(4));
        if (go) { clearTimeout(m.t); m.el.classList.add('go'); m.t = setTimeout(() => m.el.classList.remove('go'), s.slow ? 1700 : 750); }
        m.x = x.x;
        for (const c of ['done', 'out', 'think', 'now']) m.el.classList.toggle(c, x.state === c);
        m.el.querySelector('em').textContent = x.plus || '';
        const top = x.top || (s.crown && best > 0.001 && x.x >= best - 0.0001 && s.items.filter((y) => y.x >= best - 0.0001).length < 3 ? 'crown' : '');
        if (top !== m.top) { m.top = top; const t = m.el.querySelector('.ar-top'); t.textContent = ''; if (top) t.append(J.icon(top)); }
      });
      for (const id of Object.keys(men)) if (!s.items.some((x) => x.id === id)) { men[id].el.remove(); delete men[id]; }
      for (const { road } of roads) road.classList.toggle('slow', !!s.slow);
    };
  }

  /* ───────── المجلس ───────── */
  function majlis(root) {
    const rug = h('div', { class: 'ar-rug' }), prop = h('div', { class: 'ar-prop' }), sky = h('div', { class: 'ar-sky' }); root.append(sky, h('div', { class: 'ar-maj' }, rug, prop));
    const men = {}, groups = {}; let was = '', cnt = null;
    const fly = flyer(prop), tok = h('div', { class: 'ar-tok' }); let tk = '', hit = ''; root.append(tok);
    return (s) => {
      rug.style.setProperty('--n', s.items.length);
      root.dataset.sky = s.sky || '';
      const pk = s.prop ? s.prop.icon : '';
      if (pk !== was) { was = pk; prop.textContent = ''; cnt = null; if (pk) { cnt = h('b'); prop.append(J.icon(pk), cnt); } }
      if (cnt) cnt.textContent = s.prop.text || '';
      s.items.forEach((x) => {
        let m = men[x.id];
        const g = x.group || '';
        if (!groups[g]) { const t = g && J.team(g); groups[g] = h('div', { class: 'ar-camp' + (t ? ' team' : ''), vars: t ? { '--tc': t.color } : {} }, t ? h('span', { class: 'ar-camp-n' }, t.name) : null, h('div', { class: 'ar-seats' })); rug.append(groups[g]); }
        if (!m) {
          const p = J.player(x.id), el = h('div', { class: 'ar-man' }, h('div', { class: 'ar-face' }, J.avatar(p, null, true), h('span', { class: 'ar-badge' }), h('span', { class: 'ar-mood' })), h('b', null, p.name));
          m = men[x.id] = { el, st: null, badge: '' }; groups[g].lastChild.append(el);
        }
        if (m.st !== x.state) {
          if (m.st !== null && x.state === 'voted') fly(m.el);
          m.el.className = 'ar-man ' + (x.state || ''); const md = m.el.querySelector('.ar-mood'); md.textContent = '';
          const ic = { talk: 'quill', think: 'hourglass', sleep: 'moon', voted: 'check', done: 'check', out: 'x', next: 'alert' }[x.state]; if (ic) md.append(J.icon(ic));
          m.st = x.state;
        }
        if (m.badge !== (x.badge || '')) { m.badge = x.badge || ''; const b = m.el.querySelector('.ar-badge'); b.textContent = ''; if (x.badge) b.append(J.icon(x.badge)); }
        m.el.dataset.fuse = x.fuse ? x.fuse.endsAt : ''; m.el.dataset.total = x.fuse ? x.fuse.total : '';
        m.el.classList.toggle('fuse', !!x.fuse);
      });
      for (const g of Object.keys(groups)) groups[g].classList.toggle('on', !!s.on && s.on === g);
      for (const id of Object.keys(men)) if (!s.items.some((x) => x.id === id)) { men[id].el.remove(); delete men[id]; }
      if (s.token) {                                                       // القنبلة والصقر: ينتقلون للي عليه الدور
        if (tk !== s.token.art) { tk = s.token.art; tok.textContent = ''; tok.className = 'ar-tok ' + tk; tok.append(TOKENS[tk]()); }
        const on = men[s.token.at], R = root.getBoundingClientRect(), Z = R.width / root.offsetWidth || 1; tok.classList.toggle('gone', !on);
        if (on) { const b = on.el.querySelector('.ar-face').getBoundingClientRect(); tok.style.left = (b.left + b.width / 2 - R.left) / Z + 'px'; tok.style.top = (b.top - R.top) / Z + 'px'; }
      }
      root.dataset.set = s.set || '';
      if (s.boom && s.boom.key !== hit) { hit = s.boom.key; const m = men[s.boom.at]; if (m) { const b = h('span', { class: 'ar-boom' }, svg('0 0 100 100', '', '<path class="o" d="M50 0l11 27 27-15-15 27 27 11-27 11 15 27-27-15-11 27-11-27-27 15 15-27L0 50l27-11-15-27 27 15z"/><path class="y" d="M50 22l7 17 17-7-7 17 11 7-15 5 4 16-14-9-10 13-3-16-17 2 11-13-12-12 17-1z"/>')); m.el.querySelector('.ar-face').append(b); setTimeout(() => b.remove(), 900); } }
      if (s.shake && s.shake !== root.__shake) { root.__shake = s.shake; const el = groups[s.shakeOn] || rug; el.animate([{ transform: 'none' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-4px)' }, { transform: 'none' }], 380); }
    };
  }

  /* ───────── المشاهد: كل لاعب له خانة فيها رسمة اللعبة (100×140)، وصورته فوقها ───────── */
  const A = (html) => svg('0 0 100 140', 'ar-art', html);
  const THOBE = '<path class="w" d="M50 62q14 0 20 8l12 70H18l12-70q6-8 20-8z"/><path class="ln" d="M50 64v26M50 72h.1M50 80h.1"/>';
  const SKINS = {
    door: { back: '<path class="br" d="M12 140V44Q12 14 50 14t38 30v96z"/><path class="y glow" d="M24 140V50q0-24 26-24t26 24v90z"/>', front: '<g class="leaf"><path class="g" d="M24 140V50q0-24 26-24t26 24v90z"/><path class="yl" d="M30 122l7-10 7 10zM43 122l7-10 7 10zM56 122l7-10 7 10z"/><path class="ln lt" d="M50 28v14M30 130h40M30 106h40"/></g>' },
    pot: { back: '<path class="st s1" d="M36 66q-8-10 0-20t0-20"/><path class="st s2" d="M64 66q8-10 0-20t0-20"/>', front: '<path class="o fl1" d="M28 140q-4-12 6-18 0 8 6 8 0-10 10-16 10 6 10 16 6 0 6-8 10 6 6 18z"/><path class="k" d="M16 80h68l-5 36q-2 10-14 10H35q-12 0-14-10z"/><path class="ln" d="M16 88H7v12h11M84 88h9v12H82"/><g class="bub"><circle class="y" cx="34" cy="80" r="5"/><circle class="y" cx="50" cy="78" r="6"/><circle class="y" cx="66" cy="80" r="5"/></g><g class="lid"><path class="r" d="M14 80q4-14 36-14t36 14z"/><circle class="y" cx="50" cy="63" r="5"/></g>' },
    rod: { back: '<path class="br" d="M20 92h54v8H20zM28 100h6v40h-6zM60 100h6v40h-6z"/><path class="ln bam" d="M58 72L92 34"/><path class="ln idl" d="M92 34q4 10-4 14"/><g class="cast"><path class="ln" d="M92 34v76"/><circle class="r" cx="92" cy="112" r="6"/><path class="w" d="M86 112a6 6 0 0012 0z"/></g>', front: '<path class="sea" d="M-2 122q13-9 26 0t26 0 26 0 26 0v20H-2z"/>' },
    lineup: { back: THOBE, front: '<g class="sgn"><path class="k" d="M20 92h60v32H20z"/><path class="w" d="M24 96h52v24H24z"/><path class="ln q" d="M44 104q0-5 6-5t6 5q0 3-6 5M50 115h.1"/><path class="ln c" d="M41 108l7 7 12-14"/></g>' },
    trap: { back: '<path class="br" d="M8 104h8v36H8zM84 104h8v36h-8z"/><path class="kk" d="M16 112h68v28H16z"/>', front: '<path class="r fa" d="M10 102h40v9H10z"/><path class="r fb" d="M50 102h40v9H50z"/><circle class="lamp" cx="12" cy="124" r="5"/>' },
    house: { back: '<path class="md" d="M6 140V34l8-12 8 12 7-12 7 12 7-12 7 12 7-12 7 12 7-12 7 12 8-12 8 12v106z"/><path class="wn" d="M24 50h52v52H24z"/><path class="g" d="M38 140v-24q0-6 12-6t12 6v24z"/>', front: '<path class="ln fr" d="M24 50h52v52H24z"/><g class="shut"><path class="br" d="M24 50h26v52H24zM50 50h26v52H50z"/><path class="ln" d="M30 60h14M30 70h14M30 80h14M56 60h14M56 70h14M56 80h14"/></g><g class="bar"><path class="br" d="M12 56l72 34-4 9-72-34zM88 56L16 90l4 9 72-34z"/></g>' },
    // أشكال النقاط: الصورة ترتفع على قد النقاط
    tower: { back: '', stack: true, front: '' },
    palm: { back: '<path class="br" d="M44 140q4-60 2-112h8q-2 52 2 112z"/><path class="ln" d="M45 122h11M46 104h9M46 86h8M46 68h8M46 50h8"/><path class="g" d="M50 28Q28 6 6 26q22-8 44 2zM50 28Q72 6 94 26q-22-8-44 2zM50 28Q26 20 12 48q16-18 38-20zM50 28q24-8 38 20-16-18-38-20zM50 28Q44 8 50 2q6 6 0 26z"/><circle class="o" cx="41" cy="36" r="4"/><circle class="o" cx="59" cy="36" r="4"/><circle class="o" cx="50" cy="39" r="4"/>', front: '' },
    cup: { back: '<path class="w" d="M16 22h68l-10 100q-1 14-24 14t-24-14z"/>', fill: true, front: '<path class="ln" d="M16 22h68l-10 100q-1 14-24 14t-24-14z"/><path class="yl n0" d="M14 24h72l-1 7H15z"/>' },
    balloon: { back: '', front: '', who: '<path class="bl" d="M50 4q32 0 32 32 0 22-24 42H42Q18 58 18 36 18 4 50 4z"/><path class="yl n0" d="M42 4.800Q34 40 42 78h16q8-38 0-73.200z"/><path class="ln" d="M42 78l-4 16M58 78l4 16"/>' },
    bell: { back: '<path class="br" d="M42 24h16v116H42z"/><path class="ln" d="M42 44h7M42 62h7M42 80h7M42 98h7M42 116h7"/><path class="y" d="M30 24q5-4 5-12Q36 0 50 0t15 12q0 8 5 12z"/><path class="r" d="M30 134h40v6H30z"/>', front: '' },
    rocket: { back: '', front: '', who: '<path class="o fl1" d="M36 104q4 30 14 34 10-4 14-34z"/><path class="r" d="M26 80L10 108l18-4zM74 80l16 28-18-4z"/><path class="w" d="M50 2q28 28 26 104H24Q22 30 50 2z"/><path class="r" d="M50 2q14 14 20 34H30Q36 16 50 2z"/>' },
    flag: { back: '<path class="ln pole" d="M22 140V6"/><circle class="y" cx="22" cy="6" r="5"/>', front: '', who: '<path class="tc" d="M22 40q20-10 38 0t34-2v44q-18 10-36 0t-36 2z"/>' },
    stand: { back: '', body: true, front: '' },
  };
  const flyer = (prop) => (from) => {                                      // ظرف التصويت يطير للصندوق
    const a = from.getBoundingClientRect(), b = prop.getBoundingClientRect(), e = h('div', { class: 'ar-env', style: `left:${a.left + a.width / 2}px;top:${a.top}px` }, J.icon('ballot'));
    document.body.append(e);
    const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top - a.top;
    e.animate([{ transform: 'translate(-50%,0) scale(.6)' }, { transform: `translate(calc(-50% + ${dx / 2}px),${Math.min(0, dy) - 50}px) scale(1.2) rotate(12deg)`, offset: 0.5 }, { transform: `translate(calc(-50% + ${dx}px),${dy + 14}px) scale(.55)` }], { duration: 750, easing: 'ease-in-out' }).onfinish = () => { e.remove(); prop.animate([{ transform: 'none' }, { transform: 'scale(1.12)' }, { transform: 'none' }], 240); };
  };
  function cells(root) {
    const list = h('div', { class: 'ar-cells' }), prop = h('div', { class: 'ar-prop' }), fly = flyer(prop), men = {}; let pk0 = '', cnt = null;
    root.append(h('div', { class: 'ar-sky' }), h('div', { class: 'ar-maj' }, list, prop), h('div', { class: 'ar-beam' }));
    return (s) => {
      root.dataset.sky = s.sky || ''; root.dataset.skin = s.skin; list.style.setProperty('--n', s.items.length);
      const pk = s.prop ? s.prop.icon : '';
      if (pk !== pk0) { pk0 = pk; prop.textContent = ''; cnt = null; if (pk) { cnt = h('b'); prop.append(J.icon(pk), cnt); } }
      if (cnt) cnt.textContent = s.prop.text || '';
      const K = SKINS[s.skin], best = Math.max(...s.items.map((x) => x.p || 0)), lead = s.items.filter((x) => (x.p || 0) >= best - 0.0001).length;
      s.items.forEach((x, i) => {
        let m = men[x.id];
        if (!m) {
          const p = J.player(x.id), who = h('div', { class: 'ar-who' }, K.who ? A(K.who) : null, J.avatar(p, null, true), h('span', { class: 'ar-badge' }));
          const el = h('div', { class: 'ar-cell', vars: { '--i': i, '--tc': J.teamColor(p.teamId) } }, h('div', { class: 'ar-box' }, K.back ? A(K.back) : null, K.fill || K.stack || K.body ? h('div', { class: 'ar-fill' }) : null, who, K.front ? A(K.front) : null), h('b', null, h('span', null, p.name), h('em')));
          m = men[x.id] = { el, st: null, badge: '', p: null }; list.append(el);
        }
        if (m.st !== x.state) { if (m.st !== null && x.state === 'voted' && pk) fly(m.el); m.el.className = 'ar-cell ' + (x.state || ''); m.st = x.state; }
        if (x.p != null) {
          if (m.p !== null && Math.abs(x.p - m.p) > 0.002) { m.el.classList.add('go'); clearTimeout(m.t); m.t = setTimeout(() => m.el.classList.remove('go'), s.slow ? 1700 : 600); }
          m.p = x.p; m.el.style.setProperty('--p', x.p.toFixed(4));
        }
        m.el.querySelector('em').textContent = x.plus || '';
        const bd = x.badge || (s.crown && best > 0.02 && lead < 3 && x.p >= best - 0.0001 ? 'crown' : '');
        if (m.badge !== bd) { m.badge = bd; const b = m.el.querySelector('.ar-badge'); b.textContent = ''; if (bd) b.append(J.icon(bd)); }
      });
      list.classList.toggle('slow', !!s.slow);
    };
  }

  /* ───────── قبلك: مدرج، وطابور، ومنصة عليها الجرس ───────── */
  function queue(root) {
    const crowd = h('div', { class: 'ar-crowd' }), line = h('div', { class: 'ar-line' }), pod = h('div', { class: 'ar-pod' }), bell = h('div', { class: 'ar-bell' }, GOALS.bell());
    root.append(h('div', { class: 'ar-q' }, crowd, line, h('div', { class: 'ar-podium' }, bell, pod))); const men = {}; let rung = '';
    return (s) => {
      const was = {}; for (const id of Object.keys(men)) was[id] = men[id].getBoundingClientRect();
      for (const x of s.items) {
        const el = men[x.id] || (men[x.id] = ((p) => h('div', { class: 'ar-pers' }, h('div', { class: 'ar-fig' }, A(THOBE), J.avatar(p, null, true)), h('b', null, p.name)))(J.player(x.id)));
        el.className = 'ar-pers ' + (x.state || ''); const to = { crowd, line, pod }[x.at]; if (el.parentNode !== to || x.at === 'line') to.append(el);
      }
      for (const [id, a] of Object.entries(was)) { const b = men[id].getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top; if (Math.abs(dx) + Math.abs(dy) > 4) men[id].animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: `translate(${dx / 2}px,${dy / 2 - 16}px)`, offset: 0.5 }, { transform: 'none' }], { duration: 650, easing: 'ease-in-out' }); }
      if (s.ring && s.ring !== rung) { rung = s.ring; bell.animate([{ transform: 'none' }, { transform: 'rotate(-16deg)' }, { transform: 'rotate(14deg)' }, { transform: 'rotate(-9deg)' }, { transform: 'none' }], { duration: 700 }); }
    };
  }

  /* ───────── وش يطلع في كل لعبة ───────── */
  const left = (list) => list.filter((x) => !x.done).length;
  const wait = (n, one, many) => (n === 0 ? 'الكل خلص!' : n === 1 ? one : `${many} ${n}`);
  /** كل من يخلص يركض لخط النهاية. الترتيب من أول مرة نشوفه خلص */
  let arrived = [], arrivedKey = '';
  function dash(v, g, goal, say) {
    const key = [g.id, g.round, v.stage].join(':'); if (key !== arrivedKey) { arrivedKey = key; arrived = []; }
    v.progress.forEach((x) => { if (x.done && !arrived.includes(x.id)) arrived.push(x.id); });
    return { kind: 'race', goal, items: v.progress.map((x) => ({ id: x.id, x: x.done ? 1 : 0, state: x.done ? 'done' : 'think' })), say: say(left(v.progress), arrived) };
  }
  const RISE = { ratibha: 'palm', kammilha: 'cup', itrahh: 'stand', ilqatha: 'flag', qablak: 'bell', ihbidha: 'balloon', ajla: 'rocket', tadhkar: 'tower' };
  const each = (v, g, skin, say, done = 'done') => { const d = dash(v, g, '', say); return { kind: 'cells', skin, items: d.items.map((x) => ({ id: x.id, state: x.state === 'done' ? done : 'think' })), say: d.say }; };
  const SCENES = {
    asbiqhum(v) {
      if (!v.race || v.stage === 'reveal') return null;
      const top = [...v.race].sort((a, b) => b.pct - a.pct), won = v.race.find((r) => r.place === 1);
      return { kind: 'race', goal: 'flag', crown: true, items: v.race.map((r) => ({ id: r.id, x: r.pct, state: r.place ? 'done' : '', top: r.place === 1 ? 'crown' : r.place ? 'medal' : '' })),
        say: v.stage === 'ready' ? 'الكل على خط البداية' : won ? `${name(won.id)} وصل أول! مين الثاني؟` : top[0].pct > 0.75 ? `${name(top[0].id)} قريب من النهاية!` : top[0].pct > 0 ? `الصدارة: ${name(top[0].id)}` : 'انطلقوا!' };
    },
    ratibha: (v, g) => (v.stage === 'play' ? each(v, g, 'door', (n, a) => (!a.length ? 'مين يفتح بابه أول؟' : a.length === 1 ? `${name(a[0])} فتح الباب أول!` : wait(n, 'باقي باب واحد!', 'بيبان مقفلة:'))) : null),
    kammilha: (v, g) => (v.stage === 'reveal' ? null : v.stage === 'write' ? each(v, g, 'pot', (n, a) => (!a.length ? 'كل واحد يطبخ كذبته' : wait(n, 'باقي طبخة وحدة!', 'للحين يطبخون:'))) : each(v, g, 'rod', (n, a) => (!a.length ? 'مين يصيد الصح؟' : wait(n, 'باقي صنارة وحدة!', 'ما رموا صنارتهم:')))),
    itrahh: (v, g) => (v.stage === 'reveal' ? null : each(v, g, 'lineup', (n, a) => (!a.length ? (v.stage === 'write' ? 'واحد منهم سؤاله غير' : 'على مين الشك؟') : wait(n, 'باقي واحد ما تكلم!', 'ساكتين:')))),
    ihbidha(v, g) {
      if (v.stage === 'reveal') { const ok = v.review.filter((x) => x.ok).length; return { kind: 'cells', skin: 'trap', items: v.review.map((x) => ({ id: x.id, state: x.ok ? 'ok' : 'bad' })), say: ok === v.review.length ? 'محد طاح! وحوش' : !ok ? 'طاحوا كلهم!' : ok === 1 ? `ما بقى إلا ${name(v.review.find((x) => x.ok).id)}!` : `ثبتوا ${ok} وطاح ${v.review.length - ok}` }; }
      return v.stage === 'pick' ? each(v, g, 'trap', (n, a) => (!a.length ? 'اهبدها قبل تنفتح الأرض!' : wait(n, 'باقي واحد!', 'باقي'))) : { kind: 'cells', skin: 'trap', items: v.progress.map((x) => ({ id: x.id, state: '' })), say: 'الغلط يطيح!' };
    },
    qablak(v) {
      if (v.stage === 'reveal') return null;
      const line = v.queue.filter((q) => q.state === 'now' || q.state === 'wait' || q.state === 'won'), now = v.queue.find((q) => q.state === 'now');
      const inq = line.map((q) => ({ id: q.id, at: q.state === 'now' ? 'pod' : 'line', state: q.state === 'now' ? 'now' : '' })), rest = v.progress.filter((p) => !line.some((q) => q.id === p.id)).map((p) => ({ id: p.id, at: 'crowd', state: v.queue.some((q) => q.id === p.id) ? 'out' : '' }));
      return { kind: 'queue', items: [...rest, ...inq], ring: 'r' + v.queue.length + (now ? now.id : ''), say: now ? `${name(now.id)} عند الجرس!` : v.last ? `${name(v.last.pid)} طاح من الطابور` : line.length ? `أول واحد حجز: ${name(line[0].id)}` : 'مين يجازف ويحجز؟' };
    },
    tadhkar(v) {
      const mk = (f, say, x = {}) => ({ kind: 'cells', skin: 'tower', items: v.placed.map((p) => { const o = f(p); return { id: p.id, p: o.x, state: o.state, plus: o.plus }; }), say, ...x });
      if (v.stage === 'order') return mk((p) => ({ x: p.n / v.total, state: p.done ? 'done' : '' }), v.placed.some((p) => p.done) ? wait(left(v.placed), 'باقي واحد!', 'باقي') : 'كل واحد يبني برجه');
      if (v.stage === 'replay') {                                          // كل بطاقة صح خطوة
        const k = Math.max(0, Math.min(v.total, Math.floor((J.now() - v.replay.at) / v.replay.step + 0.6))), sum = (id) => (v.marks[id] || []).slice(0, k).reduce((a, b) => a + b, 0);
        const best = Math.max(0, ...v.placed.map((p) => sum(p.id))), tops = v.placed.filter((p) => sum(p.id) === best);
        return mk((p) => ({ x: sum(p.id) / v.total, plus: String(sum(p.id)) }), best && tops.length < 3 ? `الصدارة: ${tops.map((p) => name(p.id)).join(' و')} بـ ${best}` : 'كل بطاقة صح ترفع البرج', { crown: true, live: k < v.total });
      }
      return null;
    },
    ajla(v) {
      if (v.stage === 'reveal') return null;
      const t = v.turn, a = v.appeal, d = v.verdict;
      return { kind: 'majlis', hide: 'ajl', items: v.order.map((id) => ({ id, state: !v.alive.includes(id) ? 'out' : t && t.pid === id ? 'now' : a && (a.pid === id || a.by === id) ? 'talk' : v.next === id ? 'next' : '', fuse: t && t.pid === id ? t : null })),
        prop: { icon: 'users', text: `باقي ${v.alive.length}` }, token: { art: 'bomb', at: t ? t.pid : a ? '' : v.flash && v.flash.kind === 'timeout' ? '' : v.next }, boom: v.flash && v.flash.kind === 'timeout' ? { at: v.flash.pid, key: 'b' + v.turnNo } : null, say: a ? 'اعتراض! الوقت واقف' : d ? d.text : t ? `القنبلة عند ${name(t.pid)}!` : v.flash && v.flash.kind === 'timeout' ? `${name(v.flash.pid)} انفجرت فيه!` : v.phase === 'ready' ? 'مين يبقى للأخير؟' : 'نجا منها!', shake: v.flash && v.flash.kind === 'timeout' ? 't' + v.turnNo : '' };
    },
    ilqatha(v) {
      if (v.stage === 'reveal' || !v.teamId) return null;
      const teams = J.state.room.teams, gs = v.guesserIds || [], wr = v.wrongGuesses || [];
      const st = (p) => (p.id === v.giverId ? (v.phase === 'clue' ? 'talk' : 'done') : gs.includes(p.id) && v.phase === 'guess' ? 'think' : '');
      const team = J.team(v.teamId) || { name: '' };
      return { kind: 'majlis', items: teams.flatMap((t) => J.state.room.players.filter((p) => p.teamId === t.id).map((p) => ({ id: p.id, group: t.id, state: st(p), badge: p.id === v.giverId ? 'bulb' : '' }))), on: v.teamId, token: { art: 'falcon', at: v.phase === 'clue' ? v.giverId : gs[Math.floor(gs.length / 2)] || v.giverId }, shake: wr.length ? 'w' + wr.length : '', shakeOn: wr.length ? (J.player(wr[wr.length - 1].id) || {}).teamId : '',
        say: v.phase === 'clue' ? `${name(v.giverId)} يفكر بتلميح` : v.phase === 'review' ? 'التلميح عند الهوست' : `الصقر فوق ${team.name}: يلقطونها؟` };
    },
    jurhum(v) {
      if (v.stage === 'reveal') return null;
      const done = new Set(v.progress.filter((x) => x.done).map((x) => x.id)), busy = new Set(v.progress.filter((x) => !x.done).map((x) => x.id)), vote = v.stage === 'vote' || v.stage === 'expel_vote';
      return { kind: 'majlis', set: 'court', hide: v.revealedCards.length ? '' : 'jur', items: v.roster.map((id) => ({ id, state: v.dead.includes(id) ? 'out' : vote ? (done.has(id) ? 'voted' : busy.has(id) ? 'think' : '') : busy.has(id) ? 'now' : '', badge: id === v.presidentId ? 'crown' : id === v.assistantId ? 'key' : v.expelTarget === id ? 'target' : '' })),
        prop: vote ? { icon: 'ballot', text: `${done.size} من ${v.progress.length}` } : null, say: vote ? (busy.size ? wait(busy.size, 'باقي صوت واحد!', 'باقي أصوات:') : 'الأصوات اكتملت') : v.phaseLabel };
    },
    mafia(v) {
      if (['setup', 'reveal'].includes(v.stage) || !v.roster) return null;
      const dead = new Set(v.dead.map((d) => d.id)), vote = v.stage === 'vote', done = new Set(v.progress.filter((x) => x.done).map((x) => x.id)), night = v.stage === 'night';
      // بالليل الكل نايم بنفس الشكل: ما نبين مين تحرك، لأن هذا يفضح أصحاب القدرات
      return { kind: 'cells', skin: 'house', sky: night ? 'night' : v.stage === 'dawn' ? 'dawn' : 'day', hide: v.dead.some((d) => d.role) ? '' : 'maf', items: v.roster.map((id) => ({ id, state: dead.has(id) ? 'out' : night ? 'sleep' : vote ? (done.has(id) ? 'voted' : id === v.muted ? '' : 'think') : v.stage === 'deal' && done.has(id) ? 'done' : '', badge: id === v.mayor ? 'crown' : id === v.muted ? 'volume-off' : '' })),
        prop: vote ? { icon: 'ballot', text: `${done.size} من ${v.progress.length}` } : { icon: night ? 'moon' : 'sun', text: '' }, say: { deal: 'كل واحد يحفظ سره', night: 'الحارة نايمة، والمافيا لا', dawn: 'مين ما صحى؟', day: 'مين يكذب عليكم؟', vote: 'الصندوق ما يرحم', revenge: 'ياخذ واحد معه!' }[v.stage] };
    },
  };

  /** بعد كل جولة: كل متسابق يتقدم على قد نقاطه. خط النهاية هو آخر اللعبة، والمتصدر يقطع مسافة على قد الجولات اللي خلصت */
  function scores(g, moved) {
    const s = g.score; if (!s) return null;
    const ids = Object.keys(s.now); if (ids.length < 2) return null;
    const set = moved ? s.now : s.was, part = (moved ? g.round : g.round - 1) / g.totalRounds, vals = Object.values(set), hi = Math.max(0, ...vals), lo = Math.min(0, ...vals);
    const place = (from) => [...ids].sort((a, b) => from[b] - from[a]), top = Math.max(...ids.map((i) => s.now[i])), lead = ids.filter((i) => s.now[i] === top && top > 0);
    const old = place(s.was), now = place(s.now), jump = now.map((id, i) => ({ id, up: old.indexOf(id) - i, real: s.now[id] > s.was[id] })).filter((x) => x.up > 0 && x.real).sort((a, b) => b.up - a.up)[0];
    const say = !moved ? 'مين يتقدم؟' : !lead.length ? 'محد تحرك للحين' : lead.length > 2 ? 'الصدارة مزدحمة!' : lead.length === 2 ? `تعادل على الصدارة: ${lead.map(name).join(' و')}` : g.round > 1 && s.was[lead[0]] < Math.max(...ids.map((i) => s.was[i])) ? `${name(lead[0])} خطف الصدارة!` : jump && jump.id !== lead[0] ? `${name(jump.id)} تقدم ${jump.up === 1 ? 'مركز' : jump.up === 2 ? 'مركزين' : jump.up + ' مراكز'}!` : `الصدارة: ${name(lead[0])}`;
    return { kind: g.id === 'asbiqhum' ? 'race' : 'cells', skin: (J.games[g.id] || {}).tvRise || RISE[g.id] || 'balloon', goal: 'flag', crown: true, slow: true, pts: true, items: ids.map((id) => ({ id, x: hi > lo ? ((set[id] - lo) / (hi - lo)) * part : 0, p: hi > lo ? ((set[id] - lo) / (hi - lo)) * (0.4 + 0.6 * part) : 0, plus: `${s.now[id] - s.was[id] < 0 ? '' : '+'}${s.now[id] - s.was[id]}` })), say };
  }

  /* ───────── التشغيل ───────── */
  const box = h('div', { class: 'arena hidden', 'aria-hidden': 'true' }), stage = h('div', { class: 'ar-stage' }), say = h('div', { class: 'ar-say' }, J.icon('megaphone'), h('b'));
  box.append(say, stage);
  let key = '', upd = null, last = '', movedAt = '', seen = '', openAt = 0, moveAt = 0, shown = '', state = null;
  const allowed = () => !!(J.cfg && J.cfg.display && J.cfg.display.tvArena), on = () => allowed() && store.get() !== 'off';
  function scene(g) {
    if (!g || !g.view || !['play', 'reveal'].includes(g.stage)) return null;
    if (g.stage === 'reveal') {                                            // أول شي نتيجة الجولة كاملة مثل العادة، وبعدها سباق النقاط
      const id = g.id + ':' + g.round, now = Date.now();
      if (seen !== id) { seen = id; openAt = now + Math.min(6500, g.auto && g.auto.endsAt ? Math.max(1500, (g.auto.endsAt - J.now()) * 0.45) : 6500); moveAt = openAt + 1200; }
      if (now < openAt) { const f = g.id === 'ihbidha' && SCENES.ihbidha; return f ? f(g.view, g) : null; }
      return scores(g, now >= moveAt);
    }
    const mod = J.games[g.id] || {}, f = mod.tvScene || SCENES[g.id];
    if (f) return f(g.view, g);
    return g.view.progress && g.view.progress.length > 1 ? each(g.view, g, 'trap', (n, a) => (a.length ? wait(n, 'ننتظر واحد بس!', 'ننتظر') : 'مين يخلص أول؟')) : null;
  }
  function paint() {
    const g = state && state.game; let s = null;
    try { s = on() ? scene(g) : null; } catch (e) { console.warn('[العرض]', e); }     // أي خلل هنا ما يوقف اللعبة
    box.classList.toggle('hidden', !s); document.body.classList.toggle('arena-on', !!s);
    for (const c of ['ajl', 'jur', 'maf']) document.body.classList.toggle('arena-' + c, !!s && s.hide === c);
    document.body.classList.toggle('arena-pts', !!s && !!s.pts && state.room.teams.length < 2);
    const lay = !s ? '' : [s.kind, g.stage, s.hide].join(); if (lay !== shown) { shown = lay; setTimeout(() => J.arena.onLayout && J.arena.onLayout(), 0); }
    if (!s) { key = ''; stage.textContent = ''; upd = null; return; }
    const k = [g.id, s.kind, s.pts ? 'r' + g.round : s.skin || (s.kind === 'race' && g.view.stage), s.items.map((x) => x.id + (x.group || '')).join()].join('|');
    if (k !== key) { key = k; stage.textContent = ''; stage.className = 'ar-stage ' + s.kind; stage.dataset.sky = stage.dataset.skin = stage.dataset.set = ''; upd = ({ race, cells, queue, majlis }[s.kind])(stage); last = ''; }
    upd(s);
    if (s.say !== last) { last = s.say; const b = say.querySelector('b'); b.textContent = s.say; b.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], 220); }
    if (g.stage === 'reveal' && movedAt !== seen && Date.now() >= moveAt) { movedAt = seen; J.sfx.play('whoosh'); }
  }
  /* الفتيل، وخطوات الإعادة في تذكرها */
  setInterval(() => {
    const g = state && state.game, s0 = document.body.classList.contains('arena-pts') || (upd && Date.now() >= openAt && key.includes('|r')), r = g && g.stage === 'reveal' && g.score && on();
    if (r && ((s0 ? movedAt !== seen && Date.now() >= moveAt : Date.now() >= openAt))) paint();
    if (box.classList.contains('hidden')) return;
    stage.querySelectorAll('.ar-man.fuse').forEach((el) => el.style.setProperty('--f', Math.max(0, Math.min(1, (Number(el.dataset.fuse) - J.now()) / Number(el.dataset.total))).toFixed(3)));
    if (g && g.stage === 'play' && g.view && g.view.replay) paint();
  }, 100);

  J.arena = {
    el: box, sync(st) { state = st; paint(); }, allowed, on,
    toggle() { store.set(on() ? 'off' : 'on'); paint(); return on(); },
  };
})();
