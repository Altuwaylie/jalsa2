/**
 * اسبقهم — منطق الخادم. مراحل الجولة: ready (تجهيز الكيبورد) → race (كتابة) → reveal.
 * اللاعب يرسل النص اللي كتبه صح، والخادم يطابقه بنفسه (نفس المطابقة المستخدمة في الواجهة) ويحسب الوقت من عنده.
 */
const rules = require('./asbiqhum.rules');
const match = require('./asbiqhum.client');

module.exports = {
  id: 'asbiqhum',
  name: 'اسبقهم',
  icon: 'rocket',
  tagline: 'اكتب الجملة قبل الكل وبدون غلط',
  clientScript: 'asbiqhum.client.js',
  rules,
  helpers: { match },

  createInstance(ctx) {
    const R = ctx.rules;
    let S = null;

    const activeRoster = () => ctx.active().filter((id) => S.roster.includes(id));
    function checkEnd() {
      if (!S || S.stage !== 'race') return;
      const a = activeRoster();
      if (a.length && a.every((id) => S.p.get(id).ms != null)) end();
    }
    function setLimit(ms) {
      ctx.clearTimer(S.timer);
      S.limitAt = ctx.now() + ms; S.total = ms;
      S.timer = ctx.setTimer(end, ms);
    }
    function startRace() {
      if (S.stage !== 'ready') return;
      ctx.clearTimer(S.timer);
      S.stage = 'race';
      S.startedAt = ctx.now();
      setLimit(R.timeLimitSeconds * 1000);
      ctx.cue('start', { to: 'all' });
      ctx.update();
    }
    function end() {
      if (S.stage !== 'race') return;
      ctx.clearTimer(S.timer); S.timer = null;
      S.stage = 'reveal';
      const len = S.text.length;
      const done = S.roster.filter((id) => S.p.get(id).ms != null).sort((a, b) => S.p.get(a).ms - S.p.get(b).ms);
      let place = 0;
      S.ranking = done.map((id, i) => {
        const p = S.p.get(id);
        if (!i || p.ms !== S.p.get(done[i - 1]).ms) place = i + 1;
        const points = R.pointsByRank[place - 1] != null ? R.pointsByRank[place - 1] : R.pointsAfterList;
        const sec = Math.max(0.001, p.ms / 1000);
        ctx.award(id, points);
        ctx.stat(id, 'place', place);
        ctx.stat(id, 'time', sec);
        ctx.stat(id, 'answers', 1);
        ctx.stat(id, 'cps', len / sec);
        if (place === 1) ctx.stat(id, 'first', 1);
        return { id, place, ms: p.ms, points, wrong: p.wrong, wpm: Math.round(S.text.split(' ').length / sec * 60) };
      });
      const [a, b] = S.ranking;
      if (a && b && b.ms > a.ms && b.ms - a.ms < 500) ctx.stat(a.id, 'photo', 1);
      S.unfinished = S.roster.filter((id) => !done.includes(id)).map((id) => {
        const p = S.p.get(id);
        ctx.stat(id, 'place', S.roster.length);
        ctx.stat(id, 'unfinished', 1);
        if (p.pos >= len * 0.85) ctx.stat(id, 'almost', 1);
        return { id, pct: Math.floor((p.pos / len) * 100), wrong: p.wrong };
      });
      S.roster.forEach((id) => { const w = S.p.get(id).wrong; if (w) ctx.stat(id, 'wrong', w); });
      ctx.finishRound();
    }

    return {
      startRound(n) {
        const level = R.levels[(n - 1) % R.levels.length];
        const item = ctx.takeItems(R.items.filter((x) => x.level === level), 1, (x) => x.text)[0];
        const roster = ctx.active();
        S = {
          stage: 'ready', text: item.text, roster, p: new Map(roster.map((id) => [id, { pos: 0, wrong: 0, ms: null, resets: 0 }])),
          startedAt: null, readyAt: ctx.now() + R.readySeconds * 1000, limitAt: null, total: 0, timer: null, ranking: [], unfinished: [],
        };
        S.timer = ctx.setTimer(startRace, R.readySeconds * 1000);
      },

      onAction(pid, type, d) {
        if (!S || S.stage !== 'race' || type !== 'typed' || !S.p.has(pid)) return;
        const p = S.p.get(pid);
        if (p.ms != null || typeof d.text !== 'string') return;
        const w = Math.floor(Number(d.wrong));
        if (w > p.wrong) p.wrong = Math.min(500, w);
        const pos = match.feed(S.text, 0, d.text.slice(0, 400)).pos;
        if (pos <= p.pos) return;
        const ms = ctx.now() - S.startedAt;
        if (pos > 8 && pos > (ms / 1000) * R.maxCharsPerSecond) {            // لصق أو تعبئة تلقائية
          p.pos = 0; p.resets++;
          ctx.notify(pid, 'النسخ واللصق ما يمشي هنا، اكتبها بيدك', 'warn');
          return;
        }
        p.pos = pos;
        if (pos < S.text.length) return;
        p.ms = ms;
        const first = S.roster.filter((id) => S.p.get(id).ms != null).length === 1;
        ctx.cue('correct', { to: pid });
        ctx.cue('tick', { to: 'tv' });
        if (first && S.limitAt - ctx.now() > R.afterFirstSeconds * 1000) setLimit(R.afterFirstSeconds * 1000);
        checkEnd();
      },

      onPresence() { checkEnd(); },
      forceEnd() { if (!S) return; if (S.stage === 'ready') startRace(); else end(); },

      view(role, pid) {
        if (!S) return null;
        const doneIds = S.roster.filter((id) => S.p.get(id).ms != null).sort((a, b) => S.p.get(a).ms - S.p.get(b).ms);
        const v = {
          stage: S.stage, phaseLabel: { ready: 'جهزوا الكيبورد', race: 'اكتبوا الجملة', reveal: 'نتيجة السباق' }[S.stage],
          readyAt: S.readyAt, limitAt: S.limitAt, total: S.total,
          progress: S.roster.map((id) => ({ id, done: S.p.get(id).ms != null })),
          race: S.roster.map((id) => ({ id, pct: S.p.get(id).pos / S.text.length, place: doneIds.indexOf(id) + 1 })),
        };
        if (S.stage !== 'ready') v.text = S.text;                              // الجملة ما تنرسل لأحد قبل البداية
        if (role === 'player' && S.p.has(pid)) { const p = S.p.get(pid); v.me = { pos: p.pos, done: p.ms != null, wrong: p.wrong, resets: p.resets, place: doneIds.indexOf(pid) + 1 }; }
        if (S.stage === 'reveal') {
          v.ranking = S.ranking; v.unfinished = S.unfinished;
          v.review = [
            ...S.ranking.map((r) => ({ id: r.id, ok: true, text: `المركز ${r.place} في ${(r.ms / 1000).toFixed(1)} ثانية`, reason: `${r.wrong ? `غلط ${r.wrong} حرف` : 'بدون ولا غلطة'}، +${r.points} نقطة` })),
            ...S.unfinished.map((r) => ({ id: r.id, ok: null, text: `وصل ${r.pct}% من الجملة`, reason: 'خلص الوقت قبل يكمل' })),
          ];
        }
        return v;
      },

      dispose() { if (S && S.timer) ctx.clearTimer(S.timer); },
    };
  },
};
