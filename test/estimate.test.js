/** الوقت التقديري للألعاب والجولة */
const assert = require('assert');
const registry = require('../server/registry'), platform = require('../config/platform.config'); registry.load();
const E = require('../server/estimate');
let n = 0, total = 0; const test = (t, f) => { total++; try { f(); n++; console.log('  ✓', t); } catch (e) { console.error('  ✗', t, e.message); process.exitCode = 1; } };
test('كل لعبة لها وقت معقول لكل عدد لاعبين', () => { for (const g of registry.list()) { const t = E.table(g.id); assert.strictEqual(t.length, platform.server.maxPlayersPerRoom + 1); t.forEach((s, k) => (E.talky(g.id) || k < g.minPlayers ? assert.strictEqual(s, 0) : assert.ok(s >= 90 && s <= 3000, `${g.id} ${k} ${s}`))); } });
test('لعبة جديدة بدون تقدير تاخذ التقدير العام، ومع estimate تاخذ تقديرها', () => {
  const get = registry.get, fake = { rules: { rounds: 4, minPlayers: 2 } }; registry.get = (id) => (id === 'new' ? fake : get(id));
  const base = E.seconds('new', 4); fake.estimate = () => 1000; assert.strictEqual(E.seconds('new', 4) - base, 760); fake.estimate = () => { throw new Error('x'); }; assert.strictEqual(E.seconds('new', 4), base); registry.get = get;
});
test('ألعاب النقاش بدون وقت، وعجلة الحروف تطول مع العدد', () => { assert.deepStrictEqual(registry.list().map((g) => g.id).filter(E.talky).sort(), ['itrahh', 'jurhum', 'mafia']); assert.ok(E.seconds('ajla', 12) > E.seconds('ajla', 5)); });
console.log(`${n === total ? '✅' : '❌'} الوقت التقديري: ${n}/${total}`);
