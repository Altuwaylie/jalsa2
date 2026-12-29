/**
 * قبلك — منطق الخادم. مراحل الجولة: look (الأجوبة بس، والحجز مفتوح) → ask (السؤال وأدوار الحاجزين) → reveal.
 * الحجز بترتيب وصوله للخادم، وما يجاوب إلا اللي وصله الدور. السؤال ما ينرسل قبل وقته، والجواب الصح ما ينرسل إلا في الكشف.
 */
const rules = require('./qablak.rules');

module.exports = {
  id: 'qablak',
  name: 'قبلك',
  icon: 'bell',
  tagline: 'احجز دورك قبلهم، وجاوب في 3 ثواني',
  clientScript: 'qablak.client.js',
  rules,

  createInstance(ctx) {
    const R = ctx.rules;
    let S = null;
    const shuffled = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(ctx.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const online = (id) => ctx.active().includes(id);
    const timer = (fn, ms) => { ctx.clearTimer(S.timer); S.timer = ctx.setTimer(fn, ms); };

    function ask() {
      if (S.stage !== 'look') return;
      S.stage = 'ask';
      S.askedAt = ctx.now();
      ctx.cue('hint', { to: 'all' });
      if (R.readSeconds) timer(nextTurn, R.readSeconds * 1000); else nextTurn();
      ctx.update();
    }
    /** الدور على اللي بعده. لو محد حاجز ننتظر، ولو ما بقى إلا جواب واحد يخلص السؤال */
    function nextTurn() {
      if (S.stage !== 'ask') return;
      S.turn = null; S.gap = false;
      if (S.dead.size >= S.options.length - 1) return end();
      while (S.next < S.queue.length && !online(S.queue[S.next])) S.next++;
      if (S.next < S.queue.length) {
        const pid = S.queue[S.next++];
        S.turn = { pid, at: ctx.now(), endsAt: ctx.now() + R.answerSeconds * 1000, total: R.answerSeconds * 1000 };
        S.waitAt = null;
        timer(() => miss(pid, null), R.answerSeconds * 1000 + R.graceMs);
        ctx.cue('go', { to: pid });
        ctx.cue('count', { to: 'tv' });
      } else {
        if (checkIdle()) return undefined;
        S.waitAt = ctx.now() + R.bookSeconds * 1000;
        timer(end, R.bookSeconds * 1000);
      }
      return undefined;
    }
    /** كل الموجودين جربوا حظهم؟ خلاص نكشف الجواب */
    function checkIdle() {
      if (S.stage !== 'ask' || S.turn || S.gap || S.next < S.queue.length) return false;
      const left = ctx.active().filter((id) => S.roster.includes(id) && !S.queue.includes(id));
      if (left.length) return false;
      end();
      return true;
    }
    /** نقاط المحاولة الجاية: تنقص مع كل غلطة قبلها */
    const worth = () => R.pointsByTry[Math.min(S.tries.length, R.pointsByTry.length - 1)];
    function miss(pid, optionId) {
      if (S.stage !== 'ask' || !S.turn || S.turn.pid !== pid) return;
      const lost = Math.round(worth() * (S.blind.has(pid) ? R.penalty.blind : R.penalty.after));
      S.tries.push({ pid, optionId, lost });
      if (lost) { ctx.award(pid, -lost); ctx.stat(pid, 'lost', lost); }
      ctx.stat(pid, optionId ? 'wrong' : 'timeout', 1);
      if (optionId) S.dead.add(optionId);
      S.turn = null; S.gap = true;
      ctx.cue('wrong', { to: 'all' });
      timer(nextTurn, R.gapSeconds * 1000);
    }
    function end() {
      if (!S || S.stage === 'reveal') return;
      ctx.clearTimer(S.timer); S.timer = null;
      S.stage = 'reveal'; S.turn = null; S.gap = false;
      ctx.finishRound();
    }

    return {
      startRound(n = 1) {
        // سؤالين سهلين ثم واحد صعب. نختار من النوع، والباقي يبقى لجولات ثانية
        const hard = n % R.hardEvery === 0, pool = R.items.filter((x) => (x.level !== 'easy') === hard);
        const item = ctx.takeItems(pool.length ? pool : R.items, 1, (x) => x.q)[0];
        const options = shuffled([item.answer, ...item.wrong]).map((text, i) => ({ id: 'o' + (i + 1), text }));
        S = {
          stage: 'look', q: item.q, category: item.category, options, right: options.find((o) => o.text === item.answer).id,
          roster: ctx.active(), queue: [], blind: new Set(), next: 0, turn: null, gap: false, waitAt: null, dead: new Set(), tries: [], winner: null,
          askAt: ctx.now() + R.lookSeconds * 1000, timer: null,
        };
        S.timer = ctx.setTimer(ask, R.lookSeconds * 1000);
      },

      onAction(pid, type, d) {
        if (!S || S.stage === 'reveal' || !S.roster.includes(pid)) return;
        if (type === 'book') {
          if (S.queue.includes(pid)) return;
          S.queue.push(pid);
          ctx.stat(pid, 'booked', 1);
          if (S.queue.length === 1) ctx.stat(pid, 'firstBook', 1);
          if (S.stage === 'look') { S.blind.add(pid); ctx.stat(pid, 'blind', 1); }
          ctx.cue('vote', { to: 'tv' });
          if (S.stage === 'ask' && !S.turn && !S.gap && S.waitAt) nextTurn();
          return;
        }
        if (type !== 'answer' || !S.turn || S.turn.pid !== pid) return;                    // ما يجاوب إلا اللي وصله الدور
        const o = S.options.find((x) => x.id === d.optionId);
        if (!o || S.dead.has(o.id)) return;
        ctx.stat(pid, 'answers', 1);
        if (o.id !== S.right) return miss(pid, o.id);
        const points = worth();
        S.winner = { pid, points, ms: ctx.now() - S.turn.at, tries: S.tries.length };
        ctx.award(pid, points);
        ctx.stat(pid, 'correct', 1);
        ctx.stat(pid, 'time', S.winner.ms / 1000);
        if (S.tries.length) ctx.stat(pid, 'stolen', 1);
        if (S.blind.has(pid)) ctx.stat(pid, 'blindOk', 1);
        ctx.cue('correct', { to: 'all' });
        end();
      },

      onPresence() { if (S) checkIdle(); },
      forceEnd() { if (!S) return; if (S.stage === 'look') { ctx.clearTimer(S.timer); ask(); } else end(); },

      view(role, pid) {
        if (!S) return null;
        const v = {
          stage: S.stage, phaseLabel: { look: 'السؤال جاي', ask: 'جاوبوا بالدور', reveal: 'الجواب' }[S.stage],
          options: S.options, dead: [...S.dead], askAt: S.askAt, lookMs: R.lookSeconds * 1000, waitAt: S.waitAt, waitMs: R.bookSeconds * 1000,
          queue: S.queue.map((id) => { const t = S.tries.find((x) => x.pid === id); return { id, state: S.turn && S.turn.pid === id ? 'now' : t ? 'out' : S.winner && S.winner.pid === id ? 'won' : 'wait' }; }),
          turn: S.turn && { pid: S.turn.pid, endsAt: S.turn.endsAt, total: S.turn.total },
          last: S.gap && S.tries.length ? S.tries[S.tries.length - 1] : null,
          progress: S.roster.map((id) => ({ id, done: S.queue.includes(id) })),
        };
        if (S.stage !== 'look') { v.q = S.q; v.category = S.category; }                    // السؤال ما ينرسل لأحد قبل وقته
        if (role === 'player' && S.roster.includes(pid)) {
          const at = S.queue.indexOf(pid);
          v.me = { booked: at >= 0, blind: S.blind.has(pid), lost: (S.tries.find((t) => t.pid === pid) || {}).lost || 0, place: at + 1, turn: !!S.turn && S.turn.pid === pid, out: S.tries.some((t) => t.pid === pid), ahead: at < 0 ? 0 : S.queue.slice(0, at).filter((id) => !S.tries.some((t) => t.pid === id)).length };
        }
        if (S.stage === 'reveal') {
          v.right = S.right; v.winner = S.winner;
          const text = (id) => S.options.find((o) => o.id === id).text;
          v.review = S.queue.map((id) => {
            const t = S.tries.find((x) => x.pid === id), w = S.winner && S.winner.pid === id;
            return { id, ok: w ? true : t ? false : null, text: w ? text(S.right) : t && t.optionId ? text(t.optionId) : t ? 'ما لحق يجاوب' : 'ما وصله الدور', reason: w ? `جاوب في ${(S.winner.ms / 1000).toFixed(1)} ثانية، +${S.winner.points} نقطة` : t ? (t.lost ? `انخصم منه ${t.lost} نقطة` : 'راح دوره') : 'سبقوه' };
          });
        }
        return v;
      },

      dispose() { if (S && S.timer) ctx.clearTimer(S.timer); },
    };
  },
};
