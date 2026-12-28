/**
 * الألقاب الثابتة: تتجمع مع اللاعب من كل الجلسات وتنحفظ في جهازه (ما فيه قاعدة بيانات).
 * الجهاز يرسل سجله وقت الدخول، والخادم يزيد عليه بعد كل لعبة ويرجعه له.
 * السجل: { s: { stat: رقم }, e: { titleId: رقم اليوم اللي أخذه فيه }, cur: سلسلة الفوز الحالية, day: آخر يوم لعب }
 * التعاريف في config/titles.config.js: القسم 2 (career) و career داخل كل لعبة.
 */
const TITLES = require('../config/titles.config');
const registry = require('./registry');

const GLOBAL = ['games', 'wins', 'streak', 'days', 'pro', 'oops', 'tours', 'tourWins'];
const MAX = 1000000;
const today = () => Math.floor((Date.now() + 3 * 3600000) / 86400000);      // اليوم بتوقيت السعودية
const blank = () => ({ s: {}, e: {}, cur: 0, day: 0 });

let cache = null, cacheKey = '';
/** كل الألقاب الثابتة بالترتيب: العامة أول، وبعدها لقب كل لعبة. id لقب اللعبة = 'gameId.id' وإحصائياتها 'gameId.stat' */
function defs() {
  const games = registry.list();
  const key = games.map((g) => g.id).join();
  if (cache && key === cacheKey) return cache;
  const C = TITLES.career, out = C.general.map((d) => ({ ...d }));
  for (const g of games) {
    const conf = TITLES.games[g.id], own = (conf && conf.career) || registry.get(g.id).rules.career;
    const fill = (t) => t.replace('{game}', g.name);
    const list = own && own.length ? own : [{ id: 'expert', label: fill(C.newGame.label), desc: fill(C.newGame.desc), icon: g.icon, tier: C.newGame.tier, need: [{ stat: 'wins', gte: C.newGame.wins }] }];
    for (const d of list) out.push({ ...d, id: `${g.id}.${d.id}`, game: g.name, need: d.need.map((n) => ({ ...n, stat: `${g.id}.${n.stat}` })) });
  }
  cacheKey = key;
  cache = out.filter((d) => {
    const ok = d.label && d.desc && Array.isArray(d.need) && d.need.length && d.need.every((n) => n.stat && n.gte > 0);
    if (!ok) console.warn(`[الألقاب الثابتة] تجاهلنا «${d.label || d.id}» لأنه ناقص`);
    return ok;
  });
  return cache;
}
/** أسماء الأرقام المسموح حفظها */
function allowed() {
  const a = new Set(GLOBAL);
  for (const g of registry.list()) { a.add(`${g.id}.games`); a.add(`${g.id}.wins`); }
  for (const d of defs()) for (const n of d.need) if (n.stat !== 'eachWin') a.add(n.stat);
  return a;
}

const int = (v) => (Number.isFinite(v) && v > 0 ? Math.min(MAX, Math.floor(v)) : 0);
/** ينظف السجل الجاي من الجهاز: أي شي غريب ينشال */
function clean(raw) {
  const c = blank();
  if (!raw || typeof raw !== 'object') return c;
  const ok = allowed(), ids = new Set(defs().map((d) => d.id));
  for (const [k, v] of Object.entries(raw.s || {})) if (ok.has(k) && int(v)) c.s[k] = int(v);
  for (const [k, v] of Object.entries(raw.e || {})) if (ids.has(k) && int(v)) c.e[k] = int(v);
  c.cur = Math.min(int(raw.cur), c.s.streak || 0); c.day = Math.min(int(raw.day), today());
  return c;
}
/** يدمج سجلين لنفس اللاعب بدون ما ينحسب شي مرتين: الأكبر يفوز */
function merge(a, b) {
  const [x, y] = [a || blank(), b || blank()], out = blank();
  for (const k of new Set([...Object.keys(x.s), ...Object.keys(y.s)])) out.s[k] = Math.max(x.s[k] || 0, y.s[k] || 0);
  out.e = { ...y.e, ...x.e };
  out.cur = ((y.s.games || 0) > (x.s.games || 0) ? y : x).cur; out.day = Math.max(x.day, y.day);
  return out;
}
const value = (c, stat) => (stat === 'eachWin' ? Math.min(...registry.list().map((g) => c.s[`${g.id}.wins`] || 0)) : c.s[stat] || 0);

/** يضيف الألقاب اللي وصلها، ويرجع الجديد منها */
function award(c) {
  const fresh = defs().filter((d) => !c.e[d.id] && d.need.every((n) => value(c, n.stat) >= n.gte)).map((d) => d.id);
  for (const id of fresh) c.e[id] = today();
  return fresh;
}
/** بعد نهاية لعبة كاملة: g = { gameId, won, pro, oops, stat(key) → مجموع الإحصائية في هذي اللعبة } */
function record(c, g) {
  const add = (k, n) => { const v = int(n); if (v) c.s[k] = Math.min(MAX, (c.s[k] || 0) + v); };
  add('games', 1); add(`${g.gameId}.games`, 1); add('pro', g.pro); add('oops', g.oops);
  if (g.won) { add('wins', 1); add(`${g.gameId}.wins`, 1); }
  c.cur = g.won ? c.cur + 1 : 0;
  if (c.cur > (c.s.streak || 0)) c.s.streak = c.cur;
  if (c.day !== today()) { c.day = today(); add('days', 1); }
  const pre = g.gameId + '.', mine = new Set(defs().flatMap((d) => d.need.map((n) => n.stat)).filter((k) => k.startsWith(pre)));
  for (const k of mine) if (k !== pre + 'games' && k !== pre + 'wins') add(k, g.stat(k.slice(pre.length)));
  return award(c);
}
/** بعد جولة ألعاب كاملة */
function recordTour(c, won) {
  c.s.tours = Math.min(MAX, (c.s.tours || 0) + 1);
  if (won) c.s.tourWins = Math.min(MAX, (c.s.tourWins || 0) + 1);
  return award(c);
}
/** ألقاب اللاعب مرتبة من الأقوى */
const earned = (c) => (c ? defs().filter((d) => c.e[d.id]).map((d) => d.id) : []);
/** للواجهة: التعاريف كلها مع الأهداف (اللاعب يشوف كم باقي له) */
const publicDefs = () => defs().map((d) => ({ id: d.id, label: d.label, desc: d.desc, icon: d.icon, tier: d.tier === 'legend' ? 'legend' : 'gold', game: d.game || null, need: d.need.map((n) => ({ stat: n.stat, gte: n.gte })) }));

module.exports = { defs, clean, merge, record, recordTour, award, earned, publicDefs, value, blank, minPlayers: () => TITLES.career.minPlayers || 3 };
