/**
 * Ledger — دفتر النقاط والإحصائيات (يستخدم على 3 مستويات: الجولة، اللعبة، الغرفة التراكمي).
 * كل إحصائية: { sum, count } لتمكين المجموع والمتوسط.
 */
class Ledger {
  constructor() { this.m = new Map(); }
  _e(pid) {
    let e = this.m.get(pid);
    if (!e) { e = { points: 0, stats: {} }; this.m.set(pid, e); }
    return e;
  }
  addPoints(pid, n) { this._e(pid).points += n; }
  addStat(pid, key, v = 1) {
    const s = this._e(pid).stats;
    const x = s[key] || (s[key] = { sum: 0, count: 0, min: v, max: v });
    x.sum += v; x.count += 1; x.min = Math.min(x.min, v); x.max = Math.max(x.max, v);
  }
  points(pid) { return this.m.has(pid) ? this.m.get(pid).points : 0; }
  get(pid, key) {
    if (key === 'points') return { sum: this.points(pid), count: 1 };
    const e = this.m.get(pid);
    return (e && e.stats[key]) || { sum: 0, count: 0 };
  }
  remove(pid) { this.m.delete(pid); }
}

/** يرجع معرفات اللاعبين الحاملين للقب وفق المعيار (داخل مجموعة members = فريق) */
function holdersOf(crit, members, ledger) {
  if (!crit || !members.length) return [];
  const mode = crit.mode;
  const val = (pid) => {
    const s = ledger.get(pid, crit.stat);
    if (mode.endsWith('Avg')) return s.count ? s.sum / s.count : null;
    return s.sum;
  };
  if (mode === 'zero') {
    return members.filter((pid) => {
      if (ledger.get(pid, crit.stat).sum !== 0) return false;
      if (crit.requires) return ledger.get(pid, crit.requires.stat).sum >= (crit.requires.minSum || 0);
      return true;
    });
  }
  if (members.length < 2) return [];
  const cands = members.filter((pid) => ledger.get(pid, crit.stat).count >= (crit.minCount || 0) && val(pid) !== null);
  if (!cands.length) return [];
  const vals = cands.map(val);
  const best = mode.startsWith('max') ? Math.max(...vals) : Math.min(...vals);
  if (vals.every((v) => v === vals[0]) && cands.length === members.length) return []; // تساوي كامل = لا تمييز
  if (crit.excludeZero && best === 0) return [];
  return cands.filter((pid) => val(pid) === best);
}

/**
 * defs: [{ id, criterion }]، teams: [{id, members:[pid]}]
 * يرجع { [teamId]: [{ titleId, playerIds }] }
 */
function computeTitles(defs, teams, ledger) {
  const out = {};
  for (const t of teams) {
    const list = [];
    for (const d of defs) {
      const ids = holdersOf(d.criterion, t.members, ledger);
      if (ids.length) list.push({ titleId: d.id, playerIds: ids });
    }
    out[t.id] = list;
  }
  return out;
}

module.exports = { Ledger, holdersOf, computeTitles };
