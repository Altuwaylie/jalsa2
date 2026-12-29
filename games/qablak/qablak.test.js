/* node games/qablak/qablak.test.js — يحتاج مجلد test الأصلي */
const assert = require('assert');
const { makeCtx } = require('../../test/harness');
const mod = require('./qablak.game'), R = mod.rules;
const tests = []; const T = (n, f) => tests.push([n, f]);
const mk = (ids = ['a', 'b', 'c']) => { const h = makeCtx(mod, ids, { pick: (l) => [l[0]] }); h.go(1); h.v = (p) => h.inst.view(p ? 'player' : 'tv', p); h.book = (p) => h.inst.onAction(p, 'book', {}); h.ans = (p, ok) => { const right = R.items[0].answer, v = h.v(), o = v.options.find((x) => (ok ? x.text === right : x.text !== right && !v.dead.includes(x.id))); h.inst.onAction(p, 'answer', { optionId: o.id }); }; return h; };

T('البنك: 100 سؤال أو أكثر، 5 أجوبة مختلفة، والجواب مو في السؤال', () => {
  assert.ok(R.items.length >= 100); assert.strictEqual(new Set(R.items.map((x) => x.q)).size, R.items.length);
  for (const x of R.items) { assert.strictEqual(new Set([x.answer, ...x.wrong]).size, 5, x.q); assert.ok(!` ${x.q} `.includes(` ${x.answer} `), x.q); }
});
T('سؤالين سهلين ثم واحد صعب', () => {
  const h = makeCtx(mod, ['a', 'b'], { pick: (l) => [l[0]] }), hard = [];
  for (let n = 1; n <= 8; n++) { h.go(n); h.fire('last'); const q = h.inst.view('tv').q; if (R.items.find((x) => x.q === q).level !== 'easy') hard.push(n); }
  assert.deepStrictEqual(hard, [3, 6]); assert.ok(R.items.filter((x) => x.level === 'easy').length >= 100);
});
T('الأجوبة تطلع أول، والسؤال والجواب الصح ما ينرسلون قبل وقتهم', () => {
  const h = mk(); for (const v of [h.v(), h.v('a'), h.inst.view('host')]) { assert.strictEqual(v.stage, 'look'); assert.strictEqual(v.options.length, 5); assert.ok(!('q' in v) && !('right' in v)); }
  h.fire('last'); assert.strictEqual(h.v().stage, 'ask'); assert.ok(h.v().q && !('right' in h.v('a')));
});
T('الدور بترتيب الحجز، وما يجاوب إلا اللي وصله', () => {
  const h = mk(); h.book('b'); h.book('a'); h.book('b'); assert.deepStrictEqual(h.v('b').me.place, 1); assert.strictEqual(h.v('a').me.ahead, 1); assert.strictEqual(h.v().turn, null);
  h.ans('b', true); assert.strictEqual(h.st.finished, 0, 'ما يجاوب قبل السؤال'); h.fire('last'); assert.strictEqual(h.v().turn.pid, 'b'); assert.strictEqual(h.v().turn.endsAt - h.st.now, 3000);
  h.ans('a', true); assert.strictEqual(h.st.awards.a, undefined, 'مو دوره'); h.ans('b', false); assert.strictEqual(h.v().dead.length, 1); assert.strictEqual(h.v().turn, null); h.fire('last'); assert.strictEqual(h.v().turn.pid, 'a');
  h.st.now += 900; h.ans('a', true); assert.strictEqual(h.st.awards.a, R.pointsByTry[1]); assert.strictEqual(h.v().stage, 'reveal'); assert.strictEqual(h.st.finished, 1);
  const s = h.st.stats; assert.strictEqual(s.a.stolen.sum, 1); assert.strictEqual(s.a.blindOk.sum, 1); assert.strictEqual(s.b.wrong.sum, 1); assert.strictEqual(s.b.firstBook.sum, 1); assert.strictEqual(s.a.time.sum, 0.9);
});
T('خلص وقته: يروح الدور للي بعده، والأول من أول محاولة ياخذ الكاملة', () => {
  const h = mk(); h.book('a'); h.fire('last'); h.fire('last'); assert.strictEqual(h.st.stats.a.timeout.sum, 1); assert.strictEqual(h.v().dead.length, 0); h.fire('last'); assert.strictEqual(h.v().turn, null); assert.ok(h.v().waitAt);
  h.book('c'); assert.strictEqual(h.v().turn.pid, 'c', 'محد قبله فيبدا دوره على طول'); h.ans('c', false); h.ans('c', true); assert.strictEqual(h.st.awards.c, -40, 'محاولة وحدة بس');
  const g = mk(); g.fire('last'); g.book('a'); g.ans('a', true); assert.strictEqual(g.st.awards.a, 100); assert.ok(!g.st.stats.a.blind);
});
T('ينتهي السؤال: كلهم غلطوا، أو محد حجز، أو ما بقى إلا جواب واحد', () => {
  const h = mk(['a', 'b']); h.book('a'); h.book('b'); h.fire('last'); h.ans('a', false); h.fire('last'); h.ans('b', false); h.fire('last'); assert.strictEqual(h.v().stage, 'reveal'); assert.strictEqual(h.v().winner, null);
  const g = mk(); g.fire('last'); g.fire('last'); assert.strictEqual(g.v().stage, 'reveal');
  const k = mk(['a', 'b', 'c', 'd', 'e']); ['a', 'b', 'c', 'd', 'e'].forEach(k.book); k.fire('last'); for (const p of ['a', 'b', 'c', 'd']) { k.ans(p, false); k.fire('last'); } assert.strictEqual(k.v().stage, 'reveal', 'الخامس ما ياخذها بالمجان'); assert.strictEqual(k.st.awards.e, undefined);
});
T('الخصم: كامل للي حجز قبل السؤال، والنص للي بعده، وضياع الوقت مثل الغلط', () => {
  const h = mk(['a', 'b', 'c', 'd']); h.book('a'); h.fire('last'); h.book('b'); h.book('c'); h.book('d'); h.ans('a', false); assert.strictEqual(h.st.awards.a, -100); assert.strictEqual(h.v().last.lost, 100); assert.strictEqual(h.v('a').me.lost, 100); h.fire('last');
  h.ans('b', false); assert.strictEqual(h.st.awards.b, -40); h.fire('last'); h.fire('last'); assert.strictEqual(h.st.awards.c, -30, 'خلص وقته'); h.fire('last'); h.ans('d', true); assert.strictEqual(h.st.awards.d, 40); assert.strictEqual(h.st.stats.a.lost.sum, 100);
  const g = mk(); g.book('a'); g.book('b'); g.fire('last'); g.ans('a', true); assert.strictEqual(g.st.awards.b, undefined, 'ما وصله الدور ما يخسر');
});
T('المنقطع يتخطاه الدور', () => { const h = mk(); h.book('a'); h.book('b'); h.st.online.delete('a'); h.fire('last'); assert.strictEqual(h.v().turn.pid, 'b'); });

let ok = 0; for (const [n, f] of tests) { try { f(); ok++; console.log('  ✓', n); } catch (e) { console.error('  ✗', n, '\n    ', e.message); process.exitCode = 1; } }
console.log(`${ok === tests.length ? '✅' : '❌'} قبلك: ${ok}/${tests.length}`);
