/* node games/ihbidha/ihbidha.test.js — يحتاج مجلد test الأصلي */
const assert = require('assert');
const { makeCtx } = require('../../test/harness');
const { normalizeAr } = require('../../server/util');
const mod = require('./ihbidha.game'), R = mod.rules;
const tests = []; const T = (n, f) => tests.push([n, f]);
const mk = (ids = ['a', 'b', 'c', 'd']) => { const h = makeCtx(mod, ids, { pick: (l) => [l[0]] }); h.go(1); h.v = (p) => h.inst.view(p ? 'player' : 'tv', p); h.pick = (p, ok) => h.inst.onAction(p, 'pick', { optionId: (h.v().options || [{ id: 'o1', text: '' }]).find((x) => (x.text === R.items[0].answer) === ok || x.text === '').id }); return h; };

T('البنك: 100 سؤال أو أكثر و3 خيارات مختلفة، وما يتكرر مع قبلك', () => {
  assert.ok(R.items.length >= 100); const other = new Set(require('../qablak/qablak.rules').items.map((x) => normalizeAr(x.q)));
  assert.strictEqual(new Set(R.items.map((x) => x.q)).size, R.items.length);
  for (const x of R.items) { assert.strictEqual(new Set([x.answer, ...x.wrong]).size, 3, x.q); assert.ok(!other.has(normalizeAr(x.q)), x.q); assert.ok(!` ${x.q} `.includes(` ${x.answer} `), x.q); }
});
T('الخيارات ما تطلع قبل ما يكمل السؤال، ومدة العرض على عدد الكلمات', () => {
  const h = mk(), n = R.items[0].q.split(' ').length; assert.strictEqual(h.st.timers[0].ms, n * R.wordMs + R.holdMs);
  assert.ok(!('options' in h.v()) && !('options' in h.v('a')) && !('options' in h.inst.view('host'))); h.pick('a', true); h.fire('last'); assert.strictEqual(h.v().stage, 'pick'); assert.strictEqual(h.v().options.length, 3); assert.strictEqual(h.v('a').me.picked, null); assert.ok(!('right' in h.v('a')));
  assert.strictEqual(h.v().endsAt - h.st.now, 5000);
});
T('اللي يصيب ياخذ، والاختيار مرة وحدة، وينتهي لما الكل يختار', () => {
  const h = mk(); h.fire('last'); h.st.now += 800; h.pick('a', true); h.pick('b', false); h.pick('b', true); h.pick('c', false); assert.strictEqual(h.v().stage, 'pick'); assert.ok(!JSON.stringify(h.v('b')).includes('votes')); h.pick('d', false);
  assert.strictEqual(h.v().stage, 'reveal'); assert.deepStrictEqual(h.st.awards, { a: 100 }); assert.strictEqual(h.st.stats.a.lone.sum, 1); assert.strictEqual(h.st.stats.b.wrong.sum, 1); assert.strictEqual(h.st.stats.a.time.sum, 0.8);
});
T('خلص الوقت: اللي ما اختار ما ينحسب عليه غلط، والوحيد اللي غلط ينكشف', () => {
  const h = mk(); h.fire('last'); h.pick('a', true); h.fire('last'); assert.strictEqual(h.st.stats.b.miss.sum, 1); assert.ok(!h.st.stats.b.wrong); assert.strictEqual(h.v().missed.length, 3);
  const g = mk(); g.fire('last'); ['a', 'b', 'c'].forEach((p) => g.pick(p, true)); g.pick('d', false); assert.strictEqual(g.st.stats.d.onlyWrong.sum, 1);
});
T('السلسلة تنحسب عبر الجولات وتنقطع', () => {
  const h = mk(['a', 'b']); const seq = [true, true, false, true]; seq.forEach((x, i) => { if (i) h.go(i + 1); h.fire('last'); h.pick('a', x); h.pick('b', !x); });
  assert.deepStrictEqual([h.st.stats.a.streak.sum, h.st.stats.a.badStreak.sum], [1 + 2 + 1, 1]);
});

let ok = 0; for (const [n, f] of tests) { try { f(); ok++; console.log('  ✓', n); } catch (e) { console.error('  ✗', n, '\n    ', e.message); process.exitCode = 1; } }
console.log(`${ok === tests.length ? '✅' : '❌'} اهبدها: ${ok}/${tests.length}`);
