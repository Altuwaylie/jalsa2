/** عدّة اختبار: تشغّل وحدة لعبة بدون شبكة، مع ساعة قابلة للتحكم ولاعبين متصلين/منقطعين */
const platform = require('../config/platform.config');

function makeCtx(mod, ids, opts = {}) {
  const st = {
    now: 1000000, online: new Set(ids), awards: {}, stats: {}, cues: [], notes: [], timers: [], finished: 0,
    pick: opts.pick || ((list) => list[0]),
  };
  const names = Object.fromEntries(ids.map((id, i) => [id, 'لاعب' + (i + 1)]));
  const ctx = {
    rules: mod.rules, platform, round: 1, totalRounds: mod.rules.rounds,
    participants: () => [...ids],
    active: () => ids.filter((i) => st.online.has(i)),
    player: (id) => ({ id, name: names[id], avatar: 'bolt', teamId: ((opts.teams || []).find((t) => t.members.includes(id)) || { id: 't1' }).id }),
    now: () => st.now,
    random: opts.random || (() => 0),
    teams: () => opts.teams || [{ id: 't1', members: [...ids] }],
    setTotalRounds: (n) => { st.totalRounds = n; },
    award: (pid, n) => { st.awards[pid] = (st.awards[pid] || 0) + n; },
    stat: (pid, k, v = 1) => { const s = (st.stats[pid] = st.stats[pid] || {}); const x = (s[k] = s[k] || { sum: 0, count: 0 }); x.sum += v; x.count++; },
    setTimer: (fn, ms) => { st.timers.push({ fn, ms }); return st.timers.length; },
    clearTimer: (h) => { const t = st.timers[h - 1]; if (t) t.dead = true; },
    update: () => {},
    cue: (n, o) => st.cues.push([n, o && o.to]),
    notify: (pid, m) => st.notes.push([pid, m]),
    finishRound: () => { st.finished++; },
    takeItems: (list, n) => st.pick(list, n),
    memory: {},
  };
  const inst = mod.createInstance(ctx);
  return { st, ctx, inst, go: (n = 1) => { st.timers.forEach((t) => { t.dead = true; }); inst.startRound(n); },   // كالمحرّك: بدء جولة جديدة يُلغي مؤقتات الجولة السابقة
     fire: (kind) => { const t = st.timers.filter((x) => !x.dead && !x.fired); const x = kind === 'last' ? t[t.length - 1] : t[0]; if (x) { x.fired = true; x.fn(); } }, off: (id) => { st.online.delete(id); inst.onPresence && inst.onPresence(); }, on: (id) => { st.online.add(id); inst.onPresence && inst.onPresence(); } };
}
module.exports = { makeCtx };
