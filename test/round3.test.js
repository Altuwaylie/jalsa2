/* اطرحه: أزواج يمكن كشف المختلف فيها. جرهم: عقوبات بدون تكرار، وإعلان قبل الجولة */
const assert = require('assert');
const { makeCtx } = require('./harness');
const { GameSession } = require('../server/session');
const platform = require('../config/platform.config');
const jur = require('../games/jurhum/jurhum.game');
const pairs = require('../games/itrahh/itrahh.rules').pairs;
const tests = []; const T = (n, f) => tests.push([n, f]);

T('اطرحه: 100 زوج أو أكثر، وكل سؤال يطلع مرة وحدة في البنك كله', () => {
  assert.ok(pairs.length >= 100); const all = pairs.flatMap((p) => [p.main, p.odd]); assert.strictEqual(new Set(all).size, all.length);
});
T('اطرحه: السؤالين من نفس النوع (رقم مع رقم، وشي مع شي)', () => {
  for (const p of pairs) { const n = (q) => q.startsWith('كم '); assert.strictEqual(n(p.main), p.type === 'number', p.main); assert.strictEqual(n(p.odd), p.type === 'number', p.odd); }
});
T('اطرحه: أجوبة الأرقام ما تتداخل ولا تبعد مرة', () => {
  for (const p of pairs.filter((x) => x.type === 'number')) {
    const [a, b] = p.mainRange, [c, d] = p.oddRange; assert.ok(a <= b && c <= d && (b < c || d < a), 'متداخلة: ' + p.main);
    const r = (a + b) / (c + d); assert.ok(Math.max(r, 1 / r) <= 8, 'بعيدة: ' + p.main);
  }
});
T('اطرحه: ما فيه أسئلة ذوق (تحب/تكره) تخلي الأجوبة نفس الشي', () => pairs.forEach((p) => assert.ok(!/تحب|تكره|المفضل/.test(p.main + p.odd), p.main)));

const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
/** يلعب 5 كروت مجرمين ويرجع العقوبات بالترتيب مع إعلاناتها */
function play(seed, memory) {
  const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const g = makeCtx(jur, ids, { random: rng }); g.ctx.memory = memory;
  const inst = g.inst, v = () => inst.view('host'), out = [];
  g.go(1);
  for (let r = 1; r <= 9; r++) {
    for (let i = 0; i < 40 && v().stage !== 'reveal'; i++) {
      if (v().stage === 'pen_kill') { const crim = ids.filter((x) => inst.view('player', x).me.role === 'criminal'); inst.onAction(v().presidentId, 'kill', { id: v().alive.find((x) => x !== v().presidentId && !crim.includes(x)) }); } else inst.forceEnd();
    }
    if (v().result.over) break;
    const n = inst.notice(r + 1); assert.strictEqual(!!n, v().pendingPenalty);
    g.go(r + 1);
    if (n) { out.push({ n, type: v().penalty.type, pres: v().presidentId, skipped: v().penalty.skipped }); }
  }
  return out;
}
T('جرهم: العقوبات عشوائية وما تتكرر في نفس اللعبة، والإعلان يطابق اللي يصير', () => {
  const deck = jur.rules.deck; jur.rules.deck = { citizen: 0, criminal: 40 };
  const orders = new Set(), TITLE = { peek: 'كشف كرت', kill: 'واحد يطلع من اللعبة', expel: 'تصويت طرد', skip: 'راح دور الرئيس' }, name = (id) => 'لاعب' + (ids.indexOf(id) + 1);
  try {
    let full = 0;
    for (let s = 1; s <= 80; s++) {
      const mem = {}; const p = play(s * 7919, mem), types = p.map((x) => x.type);
      assert.strictEqual(new Set(types).size, types.length, 'تكرار: ' + types); if (types.length === 4) { full++; orders.add(types.join()); }
      for (const x of p) { assert.strictEqual(x.n.title, TITLE[x.type]); assert.ok(x.n.text.includes(name(x.pres)) && (!x.skipped || x.n.text.includes(name(x.skipped)))); }
      const last = mem.lastPenalty, p2 = play(s * 104729, mem); if (p2.length) assert.notStrictEqual(p2[0].type, last, 'أول عقوبة نفس آخر عقوبة');
    }
    assert.ok(full > 20 && orders.size > 10, `ترتيبات: ${orders.size}`);
  } finally { jur.rules.deck = deck; }
});
T('المنصة: الإعلان يوصل لكل الشاشات قبل الجولة، ومدته أطول، والجولة ما تبدا إلا بعده', () => {
  let started = 0;
  const mod = { id: 'x', name: 'x', icon: 'x', rules: { rounds: 3, minPlayers: 1, titles: { round: [], game: [] } }, createInstance: () => ({ startRound() { started++; }, view: () => ({}), notice: (n) => (n === 2 ? { icon: 'eye', kicker: 'k', title: 't', text: 'x' } : null) }) };
  const room = { players: new Map([['a', { id: 'a', online: true }]]), teams: [], cue() {}, broadcast() {}, teamMembers: () => [] };
  const s = Object.create(GameSession.prototype);
  Object.assign(s, { mod, rules: mod.rules, room, platform, participants: new Set(['a']), waiting: new Set(), ready: new Set(), timers: new Set(), totalRounds: 3, instance: mod.createInstance() });
  s._beginRound(1); assert.ok(!s.envelope('tv').notice);
  s._beginRound(2);
  for (const r of ['tv', 'host', 'player']) assert.strictEqual(s.envelope(r, 'a').notice.title, 't');
  assert.ok(Math.abs(s.deadline - Date.now() - platform.flow.roundIntroSeconds * platform.flow.noticeFactor * 1000) < 100); assert.strictEqual(started, 0);
  s.skipIntro(); assert.strictEqual(started, 1); assert.ok(!s.envelope('tv').notice);
  s._beginRound(3); assert.ok(!s.envelope('tv').notice); s._clearTimers();
});

let pass = 0, failed = 0;
for (const [n, f] of tests) { try { f(); pass++; console.log('  ✓', n); } catch (e) { failed++; console.log('  ✗', n, '\n     ', e.stack.split('\n').slice(0, 4).join(' | ')); } }
console.log(`\n${failed ? '❌' : '✅'} اختبارات اطرحه والعقوبات: ${pass}/${tests.length}`);
process.exit(failed ? 1 : 0);
