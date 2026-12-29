/**
 * جولة الألعاب: مجموعة ألعاب ورا بعض، والنقاط تنحسب لكل شخص لحاله.
 * نقاط الجولة موحدة بالمركز مو بنقاط اللعبة: platform.tour.points (الأول 5، الثاني 3 ...)، والأخير واللي ما سجل شي = 0.
 * في ألعاب الفرق كل أعضاء الفريق لهم نفس المركز ونفس النقاط.
 * المراحل: opener (عرض البداية) ← spin (عرض اللعبة الجاية) ← لعبة ← standing (ترتيب الجولة) ← spin ... ← done (التتويج ثم النتيجة).
 * ألقاب الجولة وشروطها في config/titles.config.js (القسم 4).
 */
const registry = require('./registry');
const career = require('./career');
const { earn } = require('./boast');
const { Ledger } = require('./ledger');
const { evaluate } = require('./achievements');
const TITLES = require('../config/titles.config');

/** ترتيب بالنقاط: المتعادلين لهم نفس المركز. يرجع { pid: مركز } */
function ranks(points) {
  const vals = Object.values(points);
  return Object.fromEntries(Object.entries(points).map(([pid, v]) => [pid, 1 + vals.filter((x) => x > v).length]));
}

class Tour {
  constructor(room, ids) {
    this.room = room;
    this.games = ids;
    this.i = 0;                     // رقم اللعبة الحالية (أو الجاية وقت standing)
    this.stage = 'opener';          // opener | spin | standing | done
    this.until = null;              // متى يخلص العرض الحالي (وقت الخادم)
    this.from = null;
    this.results = [];              // [{ gameId, points: {pid} }] للألعاب اللي خلصت
    this.final = null;
  }
  /** يبدا عرض (opener أو spin) مدته secs ثانية */
  show(stage, secs) { this.stage = stage; this.from = Date.now(); this.until = this.from + secs * 1000; }
  current() { return this.games[this.i] || null; }
  /** نقاط لعبة خلصت. playerPoints = نقاط اللعبة الأصلية، sides = قيمة الفريق لكل لاعب (أو null للألعاب الفردية) */
  collect(gameId, playerPoints, sides) {
    const by = sides || playerPoints, top = Math.max(0, ...Object.values(by));
    if (!top) return;                                                    // محد لعب فعليا
    const scale = this.room.platform.tour.points, place = ranks(by);
    // المركز اللي ينحسب له: في الفرق ترتيب الفريق، وفي الفردي ترتيب اللاعب
    const levels = [...new Set(Object.values(by))].sort((a, b) => b - a), low = levels[levels.length - 1];
    const pts = (pid) => {
      const v = by[pid], at = sides ? levels.indexOf(v) + 1 : place[pid];
      return v <= 0 || (v === low && levels.length > 1) ? 0 : scale[at - 1] || 0;
    };
    const pids = Object.keys(by);
    this.results.push({ gameId, team: !!sides, points: Object.fromEntries(pids.map((id) => [id, pts(id)])), rank: place, blank: pids.filter((id) => !(playerPoints[id] > 0)) });
  }
  totals(upTo = this.results.length) {
    const t = {};
    for (const pid of this.room.players.keys()) t[pid] = 0;
    for (const r of this.results.slice(0, upTo)) for (const [pid, v] of Object.entries(r.points)) if (pid in t) t[pid] += v;
    return t;
  }
  /** بعد اللعبة: نطلع ترتيب الجولة، أو النتيجة النهائية لو ما بقى شي */
  advance() {
    this.i += 1;
    if (this.i >= this.games.length) this.finish(); else this.stage = 'standing';
  }
  finish() {
    if (this.stage === 'done') return;
    this.stage = 'done';
    const totals = this.totals(), rank = ranks(totals), n = this.results.length;
    const pids = Object.keys(totals), sorted = Object.values(totals).sort((a, b) => b - a);
    const history = this.results.map((_, k) => ranks(this.totals(k + 1)));
    const perGame = this.results.map((r) => ({ r: r.rank, p: r.points, blank: r.blank }));
    const L = new Ledger();
    for (const pid of pids) {
      const mine = perGame.filter((g) => pid in g.p), put = (k, v) => L.addStat(pid, k, v);
      const wins = mine.filter((g) => g.r[pid] === 1).length, zeros = mine.filter((g) => g.blank.includes(pid)).length;
      L.addPoints(pid, totals[pid]);
      put('rank', rank[pid]);
      put('fromLast', 1 + Object.values(totals).filter((v) => v < totals[pid]).length);
      put('gameWins', wins); put('winPct', n ? (wins / n) * 100 : 0);
      put('seconds', mine.filter((g) => g.r[pid] === 2).length);
      put('worstGame', mine.length === n && n ? Math.max(...mine.map((g) => g.r[pid])) : 99);
      put('zeroPct', mine.length ? (zeros / mine.length) * 100 : 0);
      put('climb', Math.max(0, ...history.map((h) => h[pid] - rank[pid])));
      put('drop', Math.max(0, ...history.map((h) => rank[pid] - h[pid])));
      put('margin', rank[pid] === 1 && sorted.length > 1 ? sorted[0] - sorted[1] : 9999);
    }
    const defs = sorted[0] > 0 ? TITLES.tour.filter((d) => n >= (d.minGames || 0)) : [], by = {};
    for (const { pid, id } of evaluate(defs, 'game', pids, L)) { (by[id] = by[id] || []).push(pid); this.room.addAchievement(pid, `tour:${id}`); }
    const specials = defs.filter((d) => by[d.id]).sort((a, b) => (a.tone === 'pro') - (b.tone === 'pro')).map((d) => ({ key: `tour:${d.id}`, pids: by[d.id] }));
    for (const x of specials) for (const pid of x.pids) earn(this.room.players.get(pid), [x.key]);
    const fresh = {};
    if (n >= 3 && pids.length >= career.minPlayers() && sorted[0] > 0) {
      for (const pid of pids) {
        if (!perGame.some((g) => pid in g.p)) continue;
        const p = this.room.players.get(pid);
        const got = career.recordTour(p.career, rank[pid] === 1);
        earn(p, got);
        for (const id of got) (fresh[id] = fresh[id] || []).push(pid);
        this.room.sendCareer(p);
      }
    }
    const podium = sorted[0] > 0 ? this.room.platform.tour.podiumSeconds * 1000 : 0;
    this.final = { at: Date.now(), podium, titles: {}, playerPoints: totals, winners: [], specials, career: Object.entries(fresh).map(([id, list]) => ({ id, pids: list })) };
    if (!podium) this.room.cue('fanfare', { to: 'all' });                 // مع المنصة: الأصوات جزء من عرض التتويج
  }
  remove(pid) {
    for (const r of this.results) delete r.points[pid];
    if (this.final) delete this.final.playerPoints[pid];
  }
  publicState() {
    const open = this.stage === 'done' || this.stage === 'spin' || ['game', 'pick'].includes(this.room.phase);
    return {
      // الألعاب الجاية سر: ما تنرسل لأي جهاز إلا وقت ما توقف عليها البكرة أو تبدا
      games: this.games.map((id, k) => (k < this.i || (k === this.i && open) ? id : null)), i: this.i, stage: this.stage, next: open ? this.current() : null, from: this.from, until: this.until, scale: this.room.platform.tour.points,
      played: this.results.length, results: this.results.map(({ gameId, points, team }) => ({ gameId, points, team })), points: this.totals(), final: this.final,
    };
  }
}
/** تعريف ألقاب الجولة للواجهة */
const publicTitles = () => Object.fromEntries(TITLES.tour.map((d) => [`tour:${d.id}`, { id: d.id, label: d.label, desc: d.desc, icon: d.icon, tone: d.tone, game: 'جولة الألعاب', tour: true }]));
const valid = (ids) => [...new Set(Array.isArray(ids) ? ids.map(String) : [])].filter((id) => registry.get(id));

module.exports = { Tour, publicTitles, valid, ranks };
