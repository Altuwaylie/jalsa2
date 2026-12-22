/**
 * الإنجازات — كل لعبة تعرف إنجازاتها في rules.achievements (اختياري):
 *   { id, label, desc, icon, tone: 'pro' | 'oops', when: 'round' | 'game', minPlayers, need: [شروط] }
 *   شرط: { stat, agg: 'sum'|'count'|'avg'|'min'|'max' (الافتراضي sum), gte | lte | eq }
 * كل الشروط لازم تتحقق. 'points' إحصائية جاهزة. min/max/avg ما تتحقق إلا إذا فيه عينة وحدة على الأقل.
 */
function valueOf(ledger, pid, c) {
  const s = ledger.get(pid, c.stat);
  switch (c.agg || 'sum') {
    case 'count': return s.count;
    case 'avg': return s.count ? s.sum / s.count : null;
    case 'min': return s.count ? s.min : null;
    case 'max': return s.count ? s.max : null;
    default: return s.sum;
  }
}
function meets(ledger, pid, c) {
  const v = valueOf(ledger, pid, c);
  if (v === null || v === undefined) return false;
  if (c.gte !== undefined && !(v >= c.gte)) return false;
  if (c.lte !== undefined && !(v <= c.lte)) return false;
  if (c.eq !== undefined && v !== c.eq) return false;
  return true;
}
/** يرجع [{ pid, id }] لكل لاعب حقق إنجاز في هذا النطاق */
function evaluate(defs, when, pids, ledger) {
  const out = [];
  for (const d of defs || []) {
    if ((d.when || 'game') !== when || pids.length < (d.minPlayers || 0)) continue;
    for (const pid of pids) if (d.need.length && d.need.every((c) => meets(ledger, pid, c))) out.push({ pid, id: d.id });
  }
  return out;
}
/** الجزء العلني فقط (بدون الشروط) */
const publicDefs = (mod) => (mod.rules.achievements || []).map((a) => ({ id: a.id, label: a.label, desc: a.desc, icon: a.icon, tone: a.tone }));

module.exports = { evaluate, publicDefs };
