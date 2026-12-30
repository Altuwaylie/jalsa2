/**
 * تذكرها — منطق الخادم. مراحل الجولة: ready → show (البطاقات وحدة وحدة) → order (الترتيب) → replay (ترجع وحدة وحدة مع صح وغلط) → reveal.
 * وقت العرض ينرسل جدول البطاقات مع وقت بدايته، عشان تطلع عند الكل بنفس اللحظة حتى لو النت بطيء.
 * بعد العرض ما ينرسل الترتيب الصح لأي جهاز لين تنكشف النتيجة، وكل لاعب بطاقاته ملخبطة بشكل غير عن الثاني.
 */
module.exports = {
  id: 'tadhkar',
  name: 'تذكرها',
  icon: 'eye',
  tagline: '12 بطاقة تمر قدامك، رتبها من ذاكرتك',
  clientScript: 'tadhkar.client.js',
  rules: require('./tadhkar.rules'),

  /** الوقت التقديري للعبة كاملة بالثواني، بدون شاشات النتيجة */
  estimate: (n, R) => R.rounds * (R.readySeconds + (R.cards * (R.cardMs + R.replayMs)) / 1000 + R.orderSeconds * 0.95),

  createInstance(ctx) {
    const R = ctx.rules, N = R.cards;
    let S = null;
    const mix = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(ctx.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    /** ترتيب ملخبط ما يشبه الصح: ولا بطاقة بمكانها */
    const scramble = (seq) => { let a = mix(seq); for (let t = 0; t < 30 && a.some((x, i) => x === seq[i]); t++) a = mix(seq); return a.some((x, i) => x === seq[i]) ? [...seq.slice(1), seq[0]] : a; };
    const timer = (fn, ms) => { ctx.clearTimer(S.timer); S.timer = ctx.setTimer(fn, ms); };

    function show() {
      if (S.stage !== 'ready') return;
      S.stage = 'show'; S.showAt = ctx.now() + 250;
      timer(order, 250 + N * R.cardMs);
    }
    function order() {
      if (S.stage !== 'show') return;
      S.stage = 'order'; S.startAt = ctx.now(); S.endsAt = S.startAt + R.orderSeconds * 1000;
      ctx.cue('go', { to: 'all' });
      timer(replay, R.orderSeconds * 1000 + R.graceMs);
    }
    const allDone = () => { const on = ctx.active().filter((id) => S.hands[id]); return on.length > 0 && on.every((id) => S.done.has(id)); };
    /** الإعادة قبل النتيجة: كل واحد يشوف بطاقاته تنكشف صح أو غلط، والنقاط ما تنحسب إلا بعدها */
    function replay() {
      if (S.stage !== 'order') return;
      if (!R.replayMs) return finish();
      S.stage = 'replay'; S.replayAt = ctx.now() + 900;
      timer(finish, 900 + N * R.replayMs + 900);
    }
    function finish() {
      if (S.stage === 'reveal') return;
      ctx.clearTimer(S.timer); S.timer = null;
      const played = S.stage === 'order' || S.stage === 'replay';
      S.stage = 'reveal';
      if (played) for (const pid of Object.keys(S.hands)) {
        const hand = S.hands[pid], hit = hand.map((x, i) => x === S.seq[i]), right = hit.filter(Boolean).length, blank = hand.filter((x) => !x).length;
        const st = (k, v) => ctx.stat(pid, k, v), miss = hit.indexOf(false), back = [...hit].reverse().indexOf(false);
        S.score[pid] = right;
        if (right) ctx.award(pid, right * R.pointPerCard);
        st('right', right); st('blank', blank); st('head', miss < 0 ? N : miss); st('tail', back < 0 ? N : back);
        st('near', hand.filter((x, i) => x && !hit[i] && Math.abs(S.seq.indexOf(x) - i) === 1).length);
        if (blank < N) { st('answers', N); st('wrong', N - right); st('firstMiss', hit[0] ? 0 : 1); st('few', right <= 2 ? 1 : 0); }
        if (S.done.has(pid)) st('time', Math.round((S.done.get(pid) - S.startAt) / 100) / 10);
      }
      ctx.finishRound();
    }

    return {
      startRound() {
        const seq = ctx.takeItems(R.drawings, N, (x) => x.id).map((x) => x.id);
        S = { stage: 'ready', seq, deck: scramble(seq), hands: {}, decks: {}, done: new Map(), score: {}, readyAt: ctx.now() + R.readySeconds * 1000, showAt: 0, replayAt: 0, startAt: 0, endsAt: 0, timer: null };
        for (const pid of ctx.active()) { S.hands[pid] = Array(N).fill(null); S.decks[pid] = scramble(seq); }
        S.timer = ctx.setTimer(show, R.readySeconds * 1000);
      },

      onAction(pid, type, d) {
        if (!S || S.stage !== 'order' || !S.hands[pid] || S.done.has(pid)) return;
        if (type !== 'order' || !Array.isArray(d.order)) return;
        const seen = new Set();
        S.hands[pid] = Array.from({ length: N }, (_, i) => { const x = d.order[i]; if (!S.seq.includes(x) || seen.has(x)) return null; seen.add(x); return x; });
        if (d.done && seen.size === N) {
          S.done.set(pid, Math.min(ctx.now(), S.endsAt)); ctx.cue('correct', { to: pid });
          if (allDone()) replay();
        }
      },

      onPresence() {
        if (!S || S.stage !== 'order') return;
        const here = new Set(ctx.participants());
        for (const pid of Object.keys(S.hands)) if (!here.has(pid)) { delete S.hands[pid]; S.done.delete(pid); }
        if (S.done.size && allDone()) replay();
      },
      forceEnd() { if (!S) return; if (S.stage === 'ready') show(); else if (S.stage === 'show') order(); else if (S.stage === 'order') replay(); else finish(); },

      view(role, pid) {
        if (!S) return null;
        const reveal = S.stage === 'reveal', ids = Object.keys(S.hands);
        const v = {
          stage: S.stage, phaseLabel: { ready: 'ركزوا', show: 'البطاقات تمر', order: 'رتبوا البطاقات', replay: 'نشوف كم جبتوا', reveal: 'النتيجة' }[S.stage], total: N,
          readyAt: S.readyAt, orderSeconds: R.orderSeconds, endsAt: S.stage === 'order' ? S.endsAt : null, length: R.orderSeconds * 1000, deck: S.stage === 'order' ? S.deck : null,
          placed: ids.map((id) => ({ id, n: S.hands[id].filter(Boolean).length, done: S.done.has(id) })),
          progress: ids.map((id) => ({ id, done: S.done.has(id) })),
        };
        if (S.stage === 'show') v.show = { seq: S.seq, at: S.showAt, step: R.cardMs, gap: R.gapMs };
        if (S.stage === 'replay') {
          v.seq = S.seq; v.replay = { at: S.replayAt, step: R.replayMs };
          v.marks = Object.fromEntries(ids.map((id) => [id, S.hands[id].map((x, i) => (x === S.seq[i] ? 1 : 0))]));
        }
        if (reveal) {
          v.seq = S.seq;
          v.review = ids.filter((id) => id in S.score).map((id) => ({ id, ok: S.score[id] === N ? true : S.score[id] === 0 ? false : null, text: `${S.score[id]} من ${N}`, reason: S.score[id] === N ? 'كلها صح!' : '' })).sort((a, b) => S.score[b.id] - S.score[a.id]);
        }
        if (role === 'player' && S.hands[pid]) v.me = { deck: S.stage === 'order' ? S.decks[pid] : null, hand: ['order', 'replay', 'reveal'].includes(S.stage) ? S.hands[pid] : null, done: S.done.has(pid), score: reveal ? S.score[pid] || 0 : null };
        return v;
      },

      dispose() { if (S && S.timer) ctx.clearTimer(S.timer); },
    };
  },
};
