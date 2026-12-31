/** الأسئلة ما تتكرر على نفس الشلة بين الجلسات، والبصمة ما توصل قبل الكشف */
const assert = require('assert');
const registry = require('../server/registry'); registry.load();
const platform = require('../config/platform.config'), { Room } = require('../server/room'), seen = require('../server/seen');
let n = 0, total = 0; const test = (name, fn) => { total += 1; try { fn(); n += 1; console.log('  ✓', name); } catch (e) { console.error('  ✗', name, '\n     ', e.message); process.exitCode = 1; } };
const reveal = (s) => { for (let i = 0; i < 60 && s.stage === 'play'; i++) s.instance.forceEnd(); };
/** جلسة جديدة بالكامل، والأجهزة ترسل اللي عندها مثل الواقع */
const phones = () => [{}, {}, {}];
function night(id, dev, rounds) {
  const r = new Room(String(Math.random()), platform), got = [], early = [];
  const ps = dev.map((d, i) => { const p = r.addPlayer('ل' + i); p.online = true; p.conn = { send: (m) => { const x = JSON.parse(m); if (x.t === 'seen') { early.push(r.session ? r.session.stage : 'end'); d[x.g] = (d[x.g] || '') + x.h; } }, on() {}, close() {} }; for (const g of Object.keys(d)) seen.merge(p, g, d[g]); return p; });
  r.setTeamCount(1); r.startGame(id); const s = r.session;
  for (let k = 1; k <= rounds; k++) { if (k > 1) s._beginRound(k); s._startPlay(); got.push(...s.shown); reveal(s); }
  s.dispose(); void ps; return { got, early };
}
test('5 جلسات جديدة ورا بعض: ولا سؤال تكرر', () => { for (const g of ['ihbidha', 'qablak', 'kammilha', 'itrahh', 'ratibha']) { const dev = phones(), all = []; for (let i = 0; i < 5; i++) all.push(...night(g, dev, registry.get(g).rules.rounds).got); assert.strictEqual(new Set(all).size, all.length, g); } });
test('لاعب واحد قديم يكفي عشان ما يتكرر عليه', () => { const old = {}, a = night('ihbidha', [old, {}], 10).got, b = night('ihbidha', [{}, old, {}], 10).got; assert.ok(!b.some((x) => a.includes(x))); });
test('البصمة ترسل بعد الكشف بس', () => { const { early } = night('qablak', phones(), 3); assert.ok(early.length && early.every((s) => s !== 'play' && s !== 'intro'), early.join()); });
test('خلصت الأسئلة: يرجع القديم أول، وبترتيب عشوائي', () => {
  const list = Array.from({ length: 50 }, (_, i) => 'س' + i), p = { seen: { ihbidha: list.map(seen.print) } }, first = new Set();
  for (let i = 0; i < 60; i++) { const [x] = seen.choose(list, 1, (y) => y, 'ihbidha', [p]); assert.ok(list.indexOf(x) < 6, x); first.add(x); } assert.ok(first.size > 1);
});
test('كلام غريب من الجهاز ينشال', () => { const p = {}; seen.merge(p, 'ihbidha', '<x>'); seen.merge(p, 'zzz', 'abc'); seen.merge(p, '__proto__', 'abc'); seen.merge(p, 'ihbidha', { a: 1 }); assert.ok(!p.seen || !Object.keys(p.seen).length); seen.merge(p, 'ihbidha', 'abcdef'); assert.deepStrictEqual(p.seen.ihbidha, ['abc', 'def']); });
test('كل البنوك: البصمات تكفي رسالة وحدة، والتشابه نادر', () => { for (const [g, k, f] of [['ihbidha', 'items', 'q'], ['qablak', 'items', 'q'], ['ratibha', 'words', 'word'], ['kammilha', 'items', 'text'], ['itrahh', 'pairs', 'main']]) { const l = registry.get(g).rules[k], s = new Set(l.map((x) => seen.print(x[f]))); assert.ok(l.length * 3 < 3900, g); assert.ok(l.length - s.size <= 4, `${g} ${l.length - s.size}`); } });
console.log(`${process.exitCode ? '❌' : '✅'} عدم التكرار: ${n}/${total}`); process.exit();
