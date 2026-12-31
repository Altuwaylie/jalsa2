/**
 * الأسئلة ما تتكرر على نفس الشلة، حتى لو فتحوا جلسة جديدة أو الموقع اشتغل من جديد (ما فيه قاعدة بيانات).
 * جهاز كل لاعب يحفظ بصمات الأسئلة اللي مرت عليه (3 حروف للسؤال، بدون نصه)، ويرسلها أول ما يدخل.
 * الاختيار: عشوائي من الأسئلة اللي ما شافها أحد من الموجودين. لو خلصت، ناخذ اللي شافها أقل عدد ومن زمان.
 * البصمة توصل الجهاز بعد كشف الجواب بس، فما أحد يعرف السؤال منها قبل وقته.
 */
const { shuffle } = require('./util');
const registry = require('./registry');
const CAP = 1200;

/** بصمة ثابتة من 3 حروف */
function print(key) {
  let x = 2166136261;
  for (const c of String(key)) { x ^= c.codePointAt(0); x = Math.imul(x, 16777619) >>> 0; }
  return (x % 46656).toString(36).padStart(3, '0');
}
const listOf = (p, g) => { p.seen = p.seen || {}; return p.seen[g] || (p.seen[g] = []); };
/** يضيف بصمات في الآخر، والمكرر ينتقل للآخر لأنه الأحدث */
function add(p, g, prints) { const s = new Set(prints); p.seen = p.seen || {}; p.seen[g] = [...listOf(p, g).filter((x) => !s.has(x)), ...s].slice(-CAP); }
/** السجل الجاي من الجهاز: أقدم من اللي عندنا، وأي شي غريب ينشال */
function merge(p, g, raw) {
  if (!registry.get(String(g)) || typeof raw !== 'string' || !/^([0-9a-z]{3})*$/.test(raw)) return;
  const mine = listOf(p, g), has = new Set(mine);
  p.seen[g] = [...new Set((raw.match(/.{3}/g) || []).filter((x) => !has.has(x))), ...mine].slice(-CAP);
}
function choose(list, n, keyFn, g, players) {
  const maps = players.filter((p) => p.seen && p.seen[g] && p.seen[g].length).map((p) => new Map(p.seen[g].map((x, i, a) => [x, a.length - i])));
  if (!maps.length) return shuffle(list).slice(0, n);
  const fresh = [], rest = [];
  for (const x of list) {
    const k = print(keyFn(x)); let cnt = 0, age = Infinity;
    for (const m of maps) if (m.has(k)) { cnt += 1; age = Math.min(age, m.get(k)); }
    if (cnt) rest.push({ x, cnt, age }); else fresh.push(x);
  }
  if (fresh.length >= n) return shuffle(fresh).slice(0, n);
  rest.sort((a, b) => a.cnt - b.cnt || b.age - a.age);
  const need = n - fresh.length, old = shuffle(rest.slice(0, Math.max(need, Math.ceil(list.length * 0.12))).map((r) => r.x)).slice(0, need);
  return shuffle([...fresh, ...old]);
}
module.exports = { print, add, merge, choose };
