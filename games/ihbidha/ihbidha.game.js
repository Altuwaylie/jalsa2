/**
 * اهبدها — منطق الخادم. مراحل الجولة: read (السؤال كلمة كلمة) → pick (3 خيارات و5 ثواني) → reveal.
 * الخيارات ما تنرسل قبل وقتها، والاختيار مرة وحدة وما ينشاف إلا في الكشف.
 */
const rules = require('./ihbidha.rules');

module.exports = {
  id: 'ihbidha',
  name: 'اهبدها',
  icon: 'dice',
  tagline: 'سؤال صعب و3 خيارات و5 ثواني، اهبدها',
  clientScript: 'ihbidha.client.js',
  rules,

  createInstance(ctx) {
    const R = ctx.rules, run = new Map();                                                  // سلسلة كل لاعب: موجب = صح ورا بعض، سالب = غلط
    let S = null;
    const shuffled = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(ctx.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const allIn = () => { const a = ctx.active().filter((id) => S.roster.includes(id)); return a.length > 0 && a.every((id) => S.picks.has(id)); };

    function open() {
      if (S.stage !== 'read') return;
      ctx.clearTimer(S.timer);
      S.stage = 'pick';
      S.at = ctx.now(); S.endsAt = S.at + R.answerSeconds * 1000;
      S.timer = ctx.setTimer(end, R.answerSeconds * 1000 + R.graceMs);
      ctx.cue('go', { to: 'all' });
      ctx.update();
    }
    function end() {
      if (!S || S.stage !== 'pick') return;
      ctx.clearTimer(S.timer); S.timer = null;
      S.stage = 'reveal';
      const ok = [], bad = [];
      for (const id of S.roster) {
        const p = S.picks.get(id), r = run.get(id) || 0;
        if (!p) { ctx.stat(id, 'miss', 1); run.set(id, 0); continue; }
        ctx.stat(id, 'answers', 1);
        if (p.optionId === S.right) {
          ok.push(id); run.set(id, Math.max(0, r) + 1);
          ctx.award(id, R.pointsCorrect); ctx.stat(id, 'correct', 1); ctx.stat(id, 'time', p.ms / 1000); ctx.stat(id, 'streak', run.get(id));
        } else { bad.push(id); run.set(id, Math.min(0, r) - 1); ctx.stat(id, 'wrong', 1); ctx.stat(id, 'badStreak', -run.get(id)); }
      }
      if (ok.length === 1 && S.roster.length >= 4) ctx.stat(ok[0], 'lone', 1);
      if (bad.length === 1 && ok.length === S.roster.length - 1 && S.roster.length >= 4) ctx.stat(bad[0], 'onlyWrong', 1);
      ctx.finishRound();
    }

    return {
      startRound() {
        const item = ctx.takeItems(R.items, 1, (x) => x.q)[0];
        const options = shuffled([item.answer, ...item.wrong]).map((text, i) => ({ id: 'o' + (i + 1), text }));
        const words = item.q.split(' ').length;
        S = { stage: 'read', q: item.q, category: item.category, options, right: options.find((o) => o.text === item.answer).id, roster: ctx.active(), picks: new Map(), from: ctx.now(), at: null, endsAt: null, timer: null };
        S.timer = ctx.setTimer(open, words * R.wordMs + R.holdMs);
      },

      onAction(pid, type, d) {
        if (!S || S.stage !== 'pick' || type !== 'pick' || !S.roster.includes(pid) || S.picks.has(pid)) return;
        if (!S.options.some((o) => o.id === d.optionId)) return;
        S.picks.set(pid, { optionId: d.optionId, ms: ctx.now() - S.at });
        ctx.cue('tick', { to: 'tv' });
        if (allIn()) end();
      },

      onPresence() { if (S && S.stage === 'pick' && allIn()) end(); },
      forceEnd() { if (!S) return; if (S.stage === 'read') open(); else end(); },

      view(role, pid) {
        if (!S) return null;
        const v = {
          stage: S.stage, phaseLabel: { read: 'اقروا السؤال', pick: 'اختاروا بسرعة', reveal: 'الجواب' }[S.stage],
          q: S.q, category: S.category, from: S.from, wordMs: R.wordMs, endsAt: S.endsAt, total: R.answerSeconds * 1000,
          progress: S.roster.map((id) => ({ id, done: S.picks.has(id) })),
        };
        if (S.stage !== 'read') v.options = S.options;
        if (role === 'player' && S.roster.includes(pid)) v.me = { picked: S.picks.has(pid) ? S.picks.get(pid).optionId : null };
        if (S.stage === 'reveal') {
          v.right = S.right;
          v.votes = Object.fromEntries(S.options.map((o) => [o.id, S.roster.filter((id) => S.picks.has(id) && S.picks.get(id).optionId === o.id)]));
          v.missed = S.roster.filter((id) => !S.picks.has(id));
          v.review = S.roster.map((id) => { const p = S.picks.get(id), ok = p && p.optionId === S.right; return { id, ok: p ? ok : null, text: p ? S.options.find((o) => o.id === p.optionId).text : 'ما اختار شي', reason: ok ? `+${R.pointsCorrect} نقطة` : p ? 'هبدة ما صابت' : 'خلص الوقت' }; });
        }
        return v;
      },

      dispose() { if (S && S.timer) ctx.clearTimer(S.timer); },
    };
  },
};
