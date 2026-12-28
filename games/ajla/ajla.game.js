/**
 * عجلة الحروف — منطق الخادم. مراحل الجولة: ready (الفئة) → turn (دور لاعب) ↔ gap، و appeal (اعتراض) → verdict → reveal.
 * الاعتراض يوقف الوقت. الهوست يقرر، ولو هو يلعب معهم يصوت الباقين. القرار: كلمة صحيحة = يطلع المعترض، غلط = يرجع الحرف ويطلع صاحبها.
 */
const { cleanText } = require('../../server/util');
const rules = require('./ajla.rules');
const { build, forms } = require('./ajla.words');

const dict = build(rules);

module.exports = {
  id: 'ajla',
  name: 'عجلة الحروف',
  icon: 'compass',
  tagline: 'اختار حرف وجيب كلمة من الفئة في 10 ثواني',
  clientScript: 'ajla.client.js',
  rules,

  createInstance(ctx) {
    const R = ctx.rules, P = R.points;
    let S = null;
    const online = (id) => ctx.active().includes(id);
    const timer = (fn, ms) => { ctx.clearTimer(S.timer); S.timer = ctx.setTimer(fn, ms); };
    const approved = () => { ctx.memory.ok = ctx.memory.ok || {}; return (ctx.memory.ok[S.cat.id] = ctx.memory.ok[S.cat.id] || new Set()); };     // كلمات الهوست وافق عليها قبل
    const left = () => S.cat.letters.filter((l) => !S.taken[l]);
    const jury = (a, b) => S.roster.filter((id) => id !== a && id !== b && online(id));
    const canJudge = (a, b) => !ctx.hostPlays || jury(a, b).length > 0;

    /* ───── الأدوار ───── */
    function nextTurn() {
      if (S.phase === 'reveal') return;
      S.turn = null; S.bad = null; S.pick = null;
      if (S.alive.length <= 1 && S.roster.length > 1) return end('last');
      if (!left().length) return end('letters');
      const n = S.order.length;
      for (let i = 1; i <= n; i++) {
        const at = (S.at + i) % n, id = S.order[at];
        if (S.alive.includes(id) && online(id)) { S.at = at; return give(id, R.turnSeconds * 1000, true); }
      }
      end('empty');
    }
    function give(pid, ms, fresh) {
      S.phase = 'turn';
      if (fresh) { S.turnNo++; S.paused = 0; S.flash = null; }
      S.turn = { pid, endsAt: ctx.now() + ms, total: R.turnSeconds * 1000, from: fresh ? ctx.now() : S.turn.from };
      timer(() => timeout(pid), ms + R.graceMs);
      ctx.cue('go', { to: pid });
      if (fresh) ctx.cue('count', { to: 'tv' });
    }
    /** اللي عليه الدور بعد هذا، عشان يتجهز */
    function upNext() {
      const n = S.order.length;
      for (let i = 1; i < n; i++) { const id = S.order[(S.at + i) % n]; if (S.alive.includes(id) && online(id) && !(S.turn && S.turn.pid === id)) return id; }
      return null;
    }
    function gap(sec) { S.phase = 'gap'; S.turn = null; timer(nextTurn, sec * 1000); }
    function timeout(pid) {
      if (S.phase !== 'turn' || S.turn.pid !== pid) return;
      ctx.stat(pid, 'timeout', 1);
      out(pid, 'خلص وقته');
      ctx.cue('timeup', { to: 'all' });
      S.flash = { kind: 'timeout', pid };
      if (S.alive.length <= 1) return end('last');
      gap(R.gapSeconds + 0.6);
    }
    function out(pid, why) {
      if (!S.alive.includes(pid)) return;
      S.alive = S.alive.filter((x) => x !== pid);
      if (!S.out.length) ctx.stat(pid, 'firstOut', 1);
      S.out.push({ pid, why });
    }

    /* ───── الكلمات ───── */
    function accept(pid, letter, word, listed) {
      const pts = P.word + (S.cat.hard.has(letter) ? P.hard : 0), secs = Math.max(0, Math.round((ctx.now() - S.turn.from - S.paused) / 100) / 10);
      S.taken[letter] = { pid, word };
      S.last = { pid, letter, word, pts, listed, open: listed };                       // كلمة الهوست وافق عليها ما عليها اعتراض
      S.flash = { kind: 'ok', pid };
      ctx.award(pid, pts);
      ctx.stat(pid, 'words', 1); ctx.stat(pid, 'answers', 1); ctx.stat(pid, 'time', secs);
      if (S.cat.hard.has(letter)) ctx.stat(pid, 'hard', 1);
      ctx.cue('correct', { to: 'all' });
      gap(left().length ? R.gapSeconds : R.lastGapSeconds);
    }
    function submit(pid, d) {
      const letter = String(d.letter || ''), text = cleanText(d.word, R.maxLength);
      if (!S.cat.letters.includes(letter) || S.taken[letter] || !text) return;
      S.pick = letter;
      const keys = forms(text);
      const r = keys.some((k) => S.banned.has(k)) ? { ok: false, why: 'هذي الكلمة انرفضت، غيرها' } : dict.check(S.cat.id, letter, text, approved());
      if (r.ok) return accept(pid, letter, r.word, true);
      S.bad = { letter, word: text, why: r.why, ask: !!r.ask && canJudge(pid, null), n: (S.bad ? S.bad.n : 0) + 1 };
      ctx.stat(pid, 'wrong', 1); ctx.stat(pid, 'answers', 1);
      ctx.cue('wrong', { to: pid }); ctx.cue('wrong', { to: 'tv' });
    }

    /* ───── الاعتراض ───── */
    function appeal(kind, by, w) {
      const host = !ctx.hostPlays, secs = host ? R.hostSeconds : R.voteSeconds;
      S.hold = S.phase === 'turn' ? { pid: S.turn.pid, left: Math.max(0, S.turn.endsAt - ctx.now()), at: ctx.now() } : null;
      S.phase = 'appeal'; S.flash = null;
      S.appeal = { kind, by, pid: w.pid, word: w.word, letter: w.letter, listed: !!w.listed, judge: host ? 'host' : 'vote', votes: {}, endsAt: ctx.now() + secs * 1000, total: secs * 1000 };
      timer(() => (host ? cancel() : count(true)), secs * 1000);
      ctx.cue('warn', { to: 'all' });
    }
    function count(force) {
      const a = S.appeal, v = Object.values(a.votes);
      if (!force && jury(a.by, a.pid).some((id) => !(id in a.votes))) return;
      const yes = v.filter(Boolean).length, no = v.length - yes;
      if (yes === no) cancel(); else rule(yes > no);
    }
    const cancel = () => rule(null);
    function rule(valid) {
      if (S.phase !== 'appeal') return;
      const a = S.appeal; let gone = null, text;
      const letterBack = () => { delete S.taken[a.letter]; };
      if (valid === null) {
        text = 'ما انحسم الاعتراض، نكمل';
        if (a.kind === 'defend') S.bad.ask = false; else S.last.open = false;
      } else if (a.kind === 'object') {
        ctx.stat(a.by, 'objected', 1);
        if (valid) { gone = a.by; ctx.stat(a.by, 'objBad', 1); out(a.by, 'اعترض على كلمة صحيحة'); text = 'الكلمة صحيحة، يطلع المعترض'; } else {
          gone = a.pid; letterBack(); forms(a.word).forEach((k) => { S.banned.add(k); approved().delete(k); });
          ctx.award(a.pid, -S.last.pts); ctx.stat(a.pid, 'words', -1); ctx.stat(a.pid, 'caught', 1); ctx.stat(a.pid, 'wrong', 1);
          if (S.cat.hard.has(a.letter)) ctx.stat(a.pid, 'hard', -1);
          ctx.award(a.by, P.catch); ctx.stat(a.by, 'objOk', 1);
          out(a.pid, 'كلمته طلعت غلط'); text = 'الكلمة غلط، يطلع صاحبها ويرجع الحرف';
        }
        S.last.open = false;
      } else if (valid) { forms(a.word).forEach((k) => { if (k[0] === a.letter) approved().add(k); }); ctx.stat(a.pid, 'defOk', 1); text = 'الكلمة صحيحة وتنحسب له'; } else {
        gone = a.pid; ctx.stat(a.pid, 'defBad', 1); out(a.pid, 'أصر على كلمة غلط'); text = 'الكلمة غلط، يطلع من الجولة';
      }
      S.phase = 'verdict';
      S.verdict = { valid, text, gone, kind: a.kind, word: a.word, letter: a.letter, pid: a.pid, by: a.by };
      ctx.cue(valid === null ? 'hint' : gone ? 'boom' : 'correct', { to: 'all' });
      timer(resume, R.verdictSeconds * 1000);
    }
    function resume() {
      const { kind, valid } = S.verdict, h = S.hold, a = S.appeal;
      S.appeal = null; S.verdict = null; S.hold = null;
      if (S.alive.length <= 1 && S.roster.length > 1 && !(kind === 'defend' && valid)) return end('last');
      if (h && S.alive.includes(h.pid) && online(h.pid)) {
        S.paused += ctx.now() - h.at;
        if (kind === 'defend' && valid) return accept(h.pid, a.letter, a.word, false);
        return give(h.pid, Math.max(h.left, R.resumeSeconds * 1000), false);
      }
      nextTurn();
    }

    function end(why) {
      if (!S || S.phase === 'reveal') return;
      ctx.clearTimer(S.timer); S.timer = null;
      S.phase = 'reveal'; S.turn = null; S.why = why;
      if (why === 'last' && S.alive.length === 1) { S.winners = [...S.alive]; ctx.award(S.alive[0], P.last); ctx.stat(S.alive[0], 'won', 1); } else if (why === 'letters') { S.winners = [...S.alive]; for (const id of S.alive) { ctx.award(id, P.survive); ctx.stat(id, 'survived', 1); } }
      ctx.finishRound();
    }

    return {
      startRound(n) {
        const c = ctx.takeItems(R.categories, 1, (x) => x.id)[0], roster = ctx.active(), k = roster.length ? (n - 1) % roster.length : 0;
        if (n === 1 || !ctx.memory.seat) ctx.memory.seat = {};
        for (const id of roster) if (!(id in ctx.memory.seat)) ctx.memory.seat[id] = ctx.random();                // ترتيب ثابت طول اللعبة، والبادي يتغير كل جولة
        const seats = [...roster].sort((a, b) => ctx.memory.seat[a] - ctx.memory.seat[b]);
        S = {
          phase: 'ready', cat: dict.cats.get(c.id), roster, order: [...seats.slice(k), ...seats.slice(0, k)], alive: [...roster], out: [], at: -1, turnNo: 0, turn: null, pick: null, bad: null,
          taken: {}, banned: new Set(), last: null, appeal: null, verdict: null, hold: null, paused: 0, flash: null, winners: [], why: null, startAt: ctx.now() + R.readySeconds * 1000, timer: null,
        };
        S.timer = ctx.setTimer(nextTurn, R.readySeconds * 1000);
      },

      onAction(pid, type, d) {
        if (!S || S.phase === 'reveal' || !S.roster.includes(pid)) return;
        const mine = S.phase === 'turn' && S.turn.pid === pid;
        if (type === 'pick' && mine) { if (S.cat.letters.includes(d.letter) && !S.taken[d.letter]) S.pick = d.letter; return; }
        if (type === 'word' && mine) { submit(pid, d); return; }
        if (type === 'defend' && mine && S.bad && S.bad.ask) return appeal('defend', pid, { pid, word: S.bad.word, letter: S.bad.letter });
        if (type === 'object' && (S.phase === 'turn' || S.phase === 'gap') && S.last && S.last.open && S.last.pid !== pid && S.alive.includes(pid) && canJudge(pid, S.last.pid)) return appeal('object', pid, S.last);
        if (type === 'vote' && S.phase === 'appeal' && S.appeal.judge === 'vote' && jury(S.appeal.by, S.appeal.pid).includes(pid)) { S.appeal.votes[pid] = !!d.ok; count(false); }
        return undefined;
      },
      onHostAction(type, d) { if (S && type === 'rule' && S.phase === 'appeal' && S.appeal.judge === 'host') rule(!!d.ok); },

      onPresence() {
        if (!S || S.phase === 'reveal') return;
        const here = new Set(ctx.participants());                          // أحد انطرد من الجلسة
        const lost = S.alive.filter((id) => !here.has(id));
        S.roster = S.roster.filter((id) => here.has(id)); S.alive = S.alive.filter((id) => here.has(id)); S.order.forEach((id, i) => { if (!here.has(id)) S.order[i] = null; });
        if (S.phase === 'appeal') {
          if (lost.includes(S.appeal.by) || lost.includes(S.appeal.pid)) cancel(); else if (S.appeal.judge === 'vote') count(false);
          return;
        }
        if (lost.length && S.phase === 'turn' && !S.alive.includes(S.turn.pid)) nextTurn(); else if (lost.length && S.alive.length <= 1 && S.phase !== 'verdict') end('last');
      },
      /** زر الهوست: الفئة → يبدا الدور، الاعتراض → يتلغى، غيرها → تنتهي الجولة */
      forceEnd() {
        if (!S) return;
        if (S.phase === 'ready') nextTurn(); else if (S.phase === 'appeal') cancel(); else if (S.phase === 'verdict') resume(); else end('host');
      },

      view(role, pid) {
        if (!S) return null;
        const next = S.phase === 'reveal' ? null : upNext(), a = S.appeal;
        const v = {
          stage: S.phase === 'reveal' ? 'reveal' : 'play', phase: S.phase,
          phaseLabel: { ready: 'الفئة: ' + S.cat.name, turn: 'اختيار حرف وكلمة', gap: 'الدور الجاي', appeal: 'اعتراض على كلمة', verdict: 'قرار الاعتراض', reveal: 'النتيجة' }[S.phase],
          category: S.cat.name, icon: S.cat.icon, startAt: S.startAt, turnNo: S.turnNo, pick: S.pick, bad: S.bad, flash: S.flash, next,
          letters: S.cat.letters.map((l) => ({ l, hard: S.cat.hard.has(l), by: S.taken[l] ? S.taken[l].pid : null, word: S.taken[l] ? S.taken[l].word : null })),
          turn: S.turn && S.phase === 'turn' ? { pid: S.turn.pid, endsAt: S.turn.endsAt, total: S.turn.total } : null,
          order: S.order.filter(Boolean), alive: S.alive, out: S.out,
          last: S.last && { pid: S.last.pid, word: S.last.word, letter: S.last.letter, open: S.last.open },
          appeal: a && S.phase === 'appeal' ? { kind: a.kind, by: a.by, pid: a.pid, word: a.word, letter: a.letter, judge: a.judge, endsAt: a.endsAt, total: a.total, voted: Object.keys(a.votes).length, jury: a.judge === 'vote' ? jury(a.by, a.pid).length : 0 } : null,
          verdict: S.verdict, held: S.hold ? Math.ceil(S.hold.left / 1000) : null,
          progress: S.roster.map((id) => ({ id, done: !(S.turn && S.turn.pid === id) })),
        };
        if (role === 'host' && v.appeal) v.appeal.listed = a.listed;
        if (role === 'player' && S.roster.includes(pid)) {
          const alive = S.alive.includes(pid);
          v.me = {
            alive, turn: S.phase === 'turn' && S.turn.pid === pid, next: next === pid,
            object: alive && (S.phase === 'turn' || S.phase === 'gap') && !!S.last && S.last.open && S.last.pid !== pid && canJudge(pid, S.last.pid),
            vote: !!v.appeal && a.judge === 'vote' && jury(a.by, a.pid).includes(pid), voted: v.appeal && pid in a.votes ? a.votes[pid] : null,
          };
        }
        if (S.phase === 'reveal') {
          v.winners = S.winners; v.why = S.why;
          v.missed = left().slice(0, 8).map((l) => { const w = S.cat.own[l]; return { l, word: w[S.turnNo % w.length] }; });
          v.review = S.order.filter(Boolean).map((id) => {
            const words = Object.values(S.taken).filter((t) => t.pid === id).map((t) => t.word), o = S.out.find((x) => x.pid === id);
            return { id, ok: S.winners.includes(id) ? true : o ? false : null, text: words.length ? words.join('، ') : 'ما جاب كلمة', reason: o ? o.why : S.winners.includes(id) ? (S.why === 'last' ? 'آخر واحد بقى' : 'صمد لين خلصت الحروف') : '' };
          });
        }
        return v;
      },

      dispose() { if (S && S.timer) ctx.clearTimer(S.timer); },
    };
  },
};
