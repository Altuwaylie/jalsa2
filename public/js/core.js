/* core.js — مكتبة العميل المشتركة: اتصال WebSocket، مؤثرات صوتية/بصرية، أدوات DOM */
(function () {
  const J = (window.Jalsa = { games: {}, state: null, cfg: null, offset: 0, role: null });
  /* بصمات الأسئلة اللي مرت على هذا الجهاز، عشان ما تتكرر في الجلسات الجاية (server/seen.js) */
  J.seen = {
    all() { try { const o = JSON.parse(localStorage.getItem('jalsa.seen') || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } },
    add(g, h) { try { const o = J.seen.all(), n = String(h).match(/.{3}/g) || [], old = (String(o[g] || '').match(/.{3}/g) || []).filter((x) => !n.includes(x)); o[g] = [...old, ...n].slice(-1200).join(''); localStorage.setItem('jalsa.seen', JSON.stringify(o)); } catch (e) { /* عادي */ } },
  };

  /* ───────── DOM ───────── */
  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (v == null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k === 'vars') for (const [a, b] of Object.entries(v)) el.style.setProperty(a, b);
        else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    }
    return el;
  }
  J.h = h;
  J.$ = (s, r = document) => r.querySelector(s);

  /** يبني الواجهة مرة واحدة لكل مفتاح، ثم يستدعي update(ctx) عند كل حالة */
  J.mountKeyed = function (root, key, build, ctx) {
    if (root.__key !== key) {
      root.__key = key;
      root.textContent = '';
      root.__upd = build(root, ctx) || function () {};
    }
    root.__upd(ctx);
  };

  /* ───────── الوقت والعداد ───────── */
  J.now = () => Date.now() + J.offset;
  setInterval(() => {
    document.querySelectorAll('[data-deadline]').forEach((el) => {
      const dl = Number(el.dataset.deadline);
      const total = Number(el.dataset.total || 0);
      const leftMs = Math.max(0, dl - J.now());
      if (el.classList.contains('pbar')) el.style.setProperty('--p', total ? leftMs / total : 0);
      else {
        const s = Math.ceil(leftMs / 1000);
        if (el.textContent !== String(s)) { el.textContent = s; if (el.dataset.tick && s > 0 && s <= 5 && !el.closest('.live')) J.sfx.play('tick'); }
        el.classList.toggle('low', s <= 5);
      }
    });
  }, 200);

  /* ───────── مساعدات الهوية ───────── */
  J.player = (id) => (J.state ? J.state.room.players.find((p) => p.id === id) : null) || { id, name: '—', avatar: '', teamId: null };
  J.team = (id) => (J.state ? J.state.room.teams.find((t) => t.id === id) : null);
  J.teamColor = (id) => { const t = J.team(id); return t ? t.color : 'var(--team-0)'; };
  /** bare: بدون الوسام على الطرف (للقوائم اللي تعرض الأوسمة جنب الاسم) */
  J.avatar = (p, size, bare) => h('div', { class: 'avatar' + (size ? ' avatar--' + size : '') + (p.online === false ? ' off' : ''), vars: { '--tc': J.teamColor(p.teamId) } }, J.avatarArt(p), !bare && p.career && p.career.length && J.emblem ? J.emblem(p.career[0], 'emblem--pin') : null);
  J.teamIcon = (t, size) => J.icon(t && t.icon ? t.icon : 'users', size);
  J.logo = (small) => h('span', { class: 'logo' }, J.icon('jalsa'), h('span', null, h('span', { class: 'logo-text' }, J.cfg ? J.cfg.brand.name : 'جلسة'), small ? h('small', null, small) : null));

  /* تتبع «أول ظهور» لتحديد ما تبقى من عمر الشارة المؤقتة حتى لو أعيد بناء اللوحة */
  const seenAt = {};
  J.lifeLeft = (key, secs) => { if (!seenAt[key]) seenAt[key] = Date.now(); return { life: secs, elapsed: (Date.now() - seenAt[key]) / 1000 }; };

  /** شارة لقب. temp = {life, elapsed} لشارة تختفي تلقائيا بحركة ناعمة */
  J.titleChip = (id, count, temp) => {
    const t = J.cfg.titles[id];
    if (!t) return null;
    if (temp && temp.elapsed >= temp.life) return null;
    const el = h('span', { class: 'chip-title' + (temp ? ' chip-title--temp' : ''), title: t.desc, vars: Object.assign({ '--tc': t.color }, temp ? { '--life': temp.life + 's', 'animation-delay': '-' + temp.elapsed.toFixed(2) + 's' } : {}) }, J.icon(t.icon), t.label, count > 1 ? h('span', { class: 'n' }, '\u00d7' + count) : null);
    if (temp) { el.style.animationDelay = '-' + temp.elapsed.toFixed(2) + 's'; el.addEventListener('animationend', () => el.remove()); }
    return el;
  };
  /** شارة إنجاز: key = 'gameId:id' */
  J.achChip = (key, count) => {
    const a = (J.cfg.achievements || {})[key];
    if (!a) return null;
    return h('span', { class: 'chip-ach ' + a.tone + (a.tour ? ' cup' : ''), title: `${a.desc} (${a.game})` }, J.icon(a.icon), a.label, count > 1 ? h('span', { class: 'n' }, '\u00d7' + count) : null);
  };
  /** إنجازات اللاعب جنب اسمه: القوية أول، والباقي كرقم */
  J.playerAchievements = (pid, only) => {
    const all = only ? only.map((k) => [k, 1]) : Object.entries((J.state.room.achievements || {})[pid] || {});
    const tone = (k) => ((J.cfg.achievements[k] || {}).tone === 'pro' ? 0 : 1);
    all.sort((a, b) => tone(a[0]) - tone(b[0]) || b[1] - a[1]);
    const max = J.cfg.display.maxAchievementChips || 3;
    const out = all.slice(0, max).map(([k, n]) => J.achChip(k, n));
    if (all.length > max) out.push(h('span', { class: 'chip-ach more', title: all.slice(max).map(([k]) => (J.cfg.achievements[k] || {}).label).join('، ') }, `+${all.length - max} إنجاز`));
    return out;
  };
  /** ألقاب لاعب: التراكمية الحية + شارات الألعاب السابقة */
  J.playerTitles = (pid) => {
    const out = [];
    const live = (J.state.room.board || {})[pid] || [];
    live.forEach((id) => out.push(J.titleChip(id)));
    const badges = (J.state.room.badges || {})[pid] || {};
    Object.entries(badges).forEach(([id, n]) => { if (!live.includes(id)) out.push(J.titleChip(id, n)); });
    return out;
  };

  /* ───────── تنبيهات كبيرة وواضحة على كل الشاشات ───────── */
  const KIND = { info: ['info', 'tap', 4200], ok: ['check-circle', 'join', 4200], warn: ['alert', 'warn', 5600], join: ['door', 'join', 6500], award: ['medal', 'award', 9000], oops: ['gasp', 'oops', 9000] };
  let alertWrap;
  const queue = [];
  /** تنبيه واحد في كل مرة عشان ما يتغطى التوجيه، والباقي ينتظر دوره. اللي انتظر أكثر من 20 ثانية راح وقته */
  const nextAlert = () => {
    while (queue.length && Date.now() - queue[0][2] > 20000) queue.shift();
    if (queue.length && !alertWrap.children.length) { const [m, k] = queue.shift(); show(m, k); }
  };
  J.alert = (msg, kind) => {
    if (J.quiet && kind !== 'join' && kind !== 'warn') return;
    if (!alertWrap) { alertWrap = h('div', { class: 'alerts', role: 'status', 'aria-live': 'polite' }); document.body.append(alertWrap); }
    if (queue.some((q) => q[0] === msg) || [...alertWrap.children].some((x) => x.dataset.msg === msg)) return;
    if (kind === 'warn' || kind === 'join') queue.unshift([msg, kind, Date.now()]); else queue.push([msg, kind, Date.now()]);     // المهم يسبق
    if (queue.length > 6) queue.length = 6;
    nextAlert();
  };
  function show(msg, kind) {
    const [icon, sound, ms] = KIND[kind] || KIND.info;
    const close = () => { if (!t.isConnected) return; t.remove(); nextAlert(); };
    const t = h('div', { class: 'alert alert--' + (KIND[kind] ? kind : 'info'), 'data-msg': msg, vars: { '--ms': ms + 'ms' }, onclick: close }, h('span', { class: 'alert-ic' }, J.icon(icon)), h('span', { class: 'grow' }, msg), h('i'));
    alertWrap.append(t);
    J.sfx.play(sound);
    setTimeout(close, ms);
  }
  /** بدا اللعب: تنبيه اللقب من الجولة اللي راحت ما يغطي السؤال الجديد */
  J.clearAwards = () => {
    for (let i = queue.length - 1; i >= 0; i--) if (queue[i][1] === 'award' || queue[i][1] === 'oops') queue.splice(i, 1);
    if (alertWrap) alertWrap.querySelectorAll('.alert--award,.alert--oops').forEach((x) => x.click());
  };
  J.toast = (msg, kind) => J.alert(msg, kind === 'warn' ? 'warn' : kind === 'ok' ? 'ok' : 'info');

  /** نافذة صغيرة: سؤال نعم/لا، أو إدخال نص لو فيه input. ترجع Promise */
  J.dialog = ({ title, text, ok = 'تمام', cancel = 'رجوع', danger, input }) => new Promise((res) => {
    const inp = input ? h('input', { class: 'input', maxlength: input.max || 20, value: input.value || '', placeholder: input.placeholder || '' }) : null;
    const done = (v) => { box.remove(); document.removeEventListener('keydown', key); res(v); };
    const yes = () => done(inp ? inp.value.trim() : true), no = () => done(inp ? null : false);
    const key = (e) => { if (e.key === 'Escape') no(); if (e.key === 'Enter' && inp) { e.preventDefault(); yes(); } };
    const okBtn = h('button', { class: 'btn grow ' + (danger ? 'btn--danger' : 'btn--primary'), onclick: yes }, ok);
    const box = h('div', { class: 'overlay', role: 'dialog', 'aria-modal': 'true', 'aria-label': title, onclick: (e) => e.target === box && no() },
      h('div', { class: 'card stack dialog' }, h('div', { class: 'h2' }, title), text ? h('div', { class: 'muted' }, text) : null, inp, h('div', { class: 'row' }, okBtn, h('button', { class: 'btn grow', onclick: no }, cancel))));
    document.body.append(box); document.addEventListener('keydown', key);
    (inp || okBtn).focus(); if (inp) inp.select();
  });

  /* ───────── المؤثرات الصوتية (WebAudio — بلا ملفات) ───────── */
  const sfx = (J.sfx = {
    ctx: null,
    muted: localStorage.getItem('jalsa.mute') === '1',
    unlock() {
      try {
        if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (this.ctx.state === 'suspended') this.ctx.resume();
      } catch (e) { /* لا صوت */ }
      return this.ctx && this.ctx.state === 'running';
    },
    tone(freq, dur, type = 'sine', vol = 0.16, delay = 0, slideTo) {
      const c = this.ctx;
      if (!c || this.muted || c.state !== 'running') return;
      const t0 = c.currentTime + delay;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(c.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.03);
    },
    /** ضجيج مفلتر: أساس الطبول والهواء والتشجيع */
    noise(dur, vol, f0, f1, delay = 0, type = 'lowpass', attack = 0.01) {
      const c = this.ctx;
      if (!c || this.muted || c.state !== 'running') return;
      if (!this.buf) { this.buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const t0 = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = this.buf; s.loop = true;
      f.type = type; f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(f).connect(g).connect(c.destination); s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
    },
    play(name) {
      if (J.quiet) return;                                               // الهوست يلعب: الصوت من لوحة اللعب نفسها
      const t = this.tone.bind(this);
      switch (name) {
        case 'tap': t(660, 0.06, 'triangle', 0.1); break;
        case 'join': t(523, 0.1); t(784, 0.16, 'sine', 0.16, 0.1); break;
        case 'start': t(300, 0.35, 'triangle', 0.14, 0, 900); t(1200, 0.12, 'sine', 0.12, 0.34); break;
        case 'correct': [523, 659, 784].forEach((f, i) => t(f, 0.14, 'triangle', 0.16, i * 0.09)); break;
        case 'wrong': t(190, 0.3, 'sawtooth', 0.1, 0, 90); break;
        case 'hint': t(880, 0.14); t(1320, 0.3, 'sine', 0.14, 0.14); break;
        case 'tick': t(1000, 0.04, 'square', 0.04); break;
        case 'warn': t(520, 0.16, 'square', 0.07); t(390, 0.24, 'square', 0.07, 0.17); break;
        case 'coach': t(620, 0.1, 'triangle', 0.13); t(930, 0.18, 'triangle', 0.13, 0.1); break;
        case 'award': [659, 784, 988, 1318].forEach((f, i) => t(f, 0.2, 'triangle', 0.15, i * 0.1)); break;
        case 'oops': t(392, 0.18, 'triangle', 0.14); t(330, 0.18, 'triangle', 0.14, 0.18); t(233, 0.5, 'triangle', 0.14, 0.36, 180); break;
        case 'stick': t(760, 0.07, 'triangle', 0.16); t(1140, 0.16, 'triangle', 0.16, 0.06); break;
        case 'whoosh': this.noise(0.55, 0.3, 300, 3200, 0, 'bandpass', 0.22); break;
        case 'boom': t(150, 0.7, 'sine', 0.55, 0, 38); t(75, 0.9, 'sine', 0.4, 0, 30); this.noise(0.35, 0.35, 900, 90); break;
        case 'pop': t(420, 0.09, 'triangle', 0.18, 0, 900); break;
        case 'reel': t(1400, 0.03, 'square', 0.06); this.noise(0.04, 0.14, 2600, 1800, 0, 'bandpass'); break;
        case 'count': t(440, 0.22, 'triangle', 0.24); t(110, 0.3, 'sine', 0.35, 0, 60); break;
        case 'go': [523, 784, 1046].forEach((f) => t(f, 0.55, 'triangle', 0.14)); break;
        case 'drum': for (let i = 0; i < 34; i++) this.noise(0.07, 0.05 + i * 0.006, 420, 160, i * 0.068); break;
        case 'cheer': this.noise(3.4, 0.2, 900, 1500, 0, 'bandpass', 0.7); this.noise(2.8, 0.1, 2200, 1700, 0.2, 'bandpass', 0.9); for (let i = 0; i < 26; i++) this.noise(0.05, 0.12, 1800, 1100, 0.4 + i * 0.09 + Math.random() * 0.05, 'bandpass'); break;
        case 'timeup': [880, 660, 440].forEach((f, i) => t(f, 0.24, 'square', 0.14, i * 0.22)); t(200, 0.7, 'sawtooth', 0.14, 0.7, 90); break;
        case 'vote': t(440, 0.09, 'triangle'); t(554, 0.12, 'triangle', 0.16, 0.09); break;
        case 'reveal': t(140, 0.5, 'sine', 0.3, 0, 55); [392, 494, 587].forEach((f) => t(f, 0.6, 'triangle', 0.1, 0.18)); break;
        case 'fanfare': [523, 659, 784, 1046].forEach((f, i) => t(f, 0.22, 'triangle', 0.18, i * 0.14)); [523, 659, 784, 1046].forEach((f) => t(f, 0.9, 'sine', 0.09, 0.6)); break;
        default: break;
      }
    },
    toggle() { this.muted = !this.muted; localStorage.setItem('jalsa.mute', this.muted ? '1' : '0'); return this.muted; },
  });
  ['pointerdown', 'keydown', 'touchstart'].forEach((e) => document.addEventListener(e, () => sfx.unlock(), { passive: true }));

  /* ───────── مؤثرات بصرية: قصاصات ───────── */
  J.fx = {
    canvas: null, parts: [], raf: 0,
    confetti(n = 140, power = 1) {
      if (J.quiet) return;
      if (!this.canvas) {
        this.canvas = h('canvas', { id: 'fx' });
        document.body.append(this.canvas);
      }
      const cv = this.canvas;
      cv.width = innerWidth; cv.height = innerHeight;
      const cols = ['--c-primary', '--c-gold', '--c-danger', '--c-accent', '--c-violet', '--c-success'].map((v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim());
      for (let i = 0; i < n; i++) {
        const fromLeft = i % 2 === 0;
        this.parts.push({
          x: fromLeft ? 0 : cv.width, y: cv.height * 0.85,
          vx: (fromLeft ? 1 : -1) * (4 + Math.random() * 11) * power, vy: -(10 + Math.random() * 14) * power,
          w: 6 + Math.random() * 8, hgt: 8 + Math.random() * 10, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
          c: cols[i % cols.length], life: 0,
        });
      }
      if (!this.raf) this.loop();
    },
    loop() {
      const cv = this.canvas, g = cv.getContext('2d');
      g.clearRect(0, 0, cv.width, cv.height);
      this.parts = this.parts.filter((p) => p.y < cv.height + 40 && p.life < 260);
      for (const p of this.parts) {
        p.vy += 0.38; p.vx *= 0.992; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life++;
        g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.globalAlpha = Math.max(0, 1 - p.life / 260);
        g.fillRect(-p.w / 2, -p.hgt / 2, p.w, p.hgt); g.restore();
      }
      this.raf = this.parts.length ? requestAnimationFrame(() => this.loop()) : 0;
      if (!this.parts.length) g.clearRect(0, 0, cv.width, cv.height);
    },
  };

  /* ───────── الاتصال ───────── */
  let ws = null;
  J.send = (o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
  J.act = (type, data) => J.send({ t: 'p:act', type, data: data || {} });
  J.hostAct = (type, data) => J.send({ t: 'h:gameAct', type, data: data || {} });

  function loadGames(list) {
    return Promise.all(list.map((g) => new Promise((res) => {
      if (document.querySelector(`script[data-game="${g.id}"]`)) return res();
      const s = h('script', { src: g.client, 'data-game': g.id });
      s.onload = res; s.onerror = res;
      document.head.append(s);
    })));
  }

  /**
   * opts: { role, hello(): رسالة الانضمام، onWelcome, onState, onCue, onError, onKicked }
   */
  J.connect = function (opts) {
    J.role = opts.role;
    let tries = 0, pingT = 0, moved = false, ready = null, bar = null;
    const url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host;

    function setBar(on) {
      if (on && !bar) { bar = h('div', { class: 'conn-bar' }, J.icon('wifi'), 'انقطع الاتصال… نحاول نرجعك'); document.body.append(bar); }
      if (!on && bar) { bar.remove(); bar = null; }
    }
    function open() {
      ws = new WebSocket(url);
      ws.onopen = () => {
        tries = 0; setBar(false);
        const hello = opts.hello();
        if (hello) J.send(hello);
        clearInterval(pingT);
        pingT = setInterval(() => J.send({ t: 'ping' }), 20000);
      };
      const sock = ws;
      ws.onmessage = async (e) => {
        if (sock !== ws) return;                                         // رسالة متأخرة من اتصال قديم لنفس الصفحة
        let m; try { m = JSON.parse(e.data); } catch (x) { return; }
        if (m.t === 'welcome') {
          J.cfg = m.cfg;
          ready = loadGames(m.cfg.games);
          await ready;
          opts.onWelcome && opts.onWelcome(m);
        } else if (m.t === 'state') {
          if (ready) await ready;
          J.offset = m.now - Date.now();
          if (m.game && m.game.stage === 'play' && !(J.state && J.state.game && J.state.game.stage === 'play')) J.clearAwards();
          J.state = m;
          opts.onState && opts.onState(m);
          if (J.ui.finaleSync) { J.ui.finaleSync(m); J.ui.stageSync(m); J.ui.curtainSync(m); }
        } else if (m.t === 'cue') {
          sfx.play(m.name);
          if (m.name === 'fanfare') J.fx.confetti(180, 1);
          opts.onCue && opts.onCue(m.name);
        } else if (m.t === 'career') J.career && J.career.save(m.c);
        else if (m.t === 'seen') J.seen.add(m.g, m.h);
        else if (m.t === 'toast') J.toast(m.msg, m.kind);
        else if (m.t === 'alert') J.alert(m.msg, m.kind);
        else if (m.t === 'join:pending') opts.onPending && opts.onPending(m);
        else if (m.t === 'join:rejected') opts.onRejected && opts.onRejected(m.msg);
        else if (m.t === 'error') opts.onError && opts.onError(m.msg);
        else if (m.t === 'ended') { moved = true; opts.onEnded && opts.onEnded(); }
        else if (m.t === 'kicked') { opts.onKicked && opts.onKicked(); }
        else if (m.t === 'replaced') { moved = true; J.dialog({ title: 'انفتحت من مكان ثاني', text: 'نفس اللاعب شغال الحين في صفحة أو جهاز ثاني.', ok: 'كمل من هنا', cancel: 'خلاص' }).then((y) => y && location.reload()); }
      };
      ws.onclose = () => {
        clearInterval(pingT);
        if (moved) return;                                               // ما نتهاوش على نفس اللاعب بين صفحتين
        setBar(true);
        setTimeout(open, Math.min(4000, 400 * ++tries));
      };
    }
    open();
  };

  J.copy = async (text) => {
    try { await navigator.clipboard.writeText(text); J.toast('نسخنا الرابط، أرسله للشلة', 'ok'); } catch (e) { J.toast(text); }
  };
  J.joinUrl = (code) => `${J.origin || location.origin}/play?r=${code}`;
  /** رابط الباركود: q=1 يعني الطلب يروح للهوست يقبله */
  J.qrUrl = (code) => J.joinUrl(code) + '&q=1';
  J.origin = null;
  /** لو الشاشة على localhost نستخدم عنوان الجهاز على الشبكة عشان الجوالات تقدر تفتحه */
  J.resolveOrigin = () => (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? fetch('/api/lan').then((r) => r.json()).then((o) => { J.origin = o.origin; }).catch(() => {}) : Promise.resolve());
  J.tvUrl = (code) => `${location.origin}/tv#${code}`;

  /** نص مثل «من جد ____ ومن» مع تلوين الفراغ */
  J.blankText = (text, el, cls = 'blank') => {
    el.textContent = '';
    const parts = String(text).split('____');
    parts.forEach((p, i) => { el.append(document.createTextNode(p)); if (i < parts.length - 1) el.append(h('span', { class: cls }, '\u00a0\u00a0\u00a0')); });
    return el;
  };

  /** حالة اللاعبين (خلص/يفكر) المشتركة بين ألعاب الشاشة الكبيرة */
  J.statusRow = (progress) => h('div', { class: 'statuses' }, progress.map((s) => {
    const p = J.player(s.id);
    return h('div', { class: 'status' + (s.done ? ' done' : '') }, J.avatar(p), h('div', null, p.name), h('div', { class: 'st' }, J.icon(s.done ? 'check-circle' : 'hourglass'), s.done ? 'خلص' : 'يفكر'));
  }));
})();
