/* node games/tadhkar/tadhkar.test.js — يحتاج مجلد test الأصلي */
const assert = require('assert'), fs = require('fs'), path = require('path');
const { makeCtx } = require('../../test/harness');
const mod = require('./tadhkar.game'), R = mod.rules;
const tests = []; const T = (n, f) => tests.push([n, f]);
const mk = (ids = ['a', 'b', 'c'], random = Math.random) => {
  const h = makeCtx(mod, ids, { pick: (l, n) => l.slice(0, n), random }); h.go(1);
  h.v = (p) => h.inst.view(p ? 'player' : 'tv', p); h.next = () => h.fire('last'); h.seq = R.drawings.slice(0, 12).map((x) => x.id);
  h.put = (p, order, done) => h.inst.onAction(p, 'order', { order, done }); h.stat = (p, k) => ((h.st.stats[p] || {})[k] || { sum: 0 }).sum; h.toOrder = () => { h.next(); h.next(); }; return h;
};
T('الرسمات: 150 أو أكثر، بدون تكرار، وكل وحدة مرسومة في الواجهة', () => {
  const src = fs.readFileSync(path.join(__dirname, 'tadhkar.client.js'), 'utf8'), art = Object.fromEntries([...src.matchAll(/^ {4}(\w+): '([^']+)',$/gm)].map((m) => [m[1], m[2]]));
  assert.ok(R.drawings.length >= 150); assert.strictEqual(new Set(R.drawings.map((x) => x.id)).size, R.drawings.length); assert.strictEqual(new Set(R.drawings.map((x) => x.name)).size, R.drawings.length);
  assert.deepStrictEqual(R.drawings.map((x) => x.id).sort(), Object.keys(art).sort()); assert.strictEqual(new Set(Object.values(art)).size, R.drawings.length);
  for (const [k, a] of Object.entries(art)) for (const t of a.split('|')) assert.ok(/^[cerplsadn][rgybopwk][-\dM]/.test(t), k + ' ' + t);
});
T('الجولة: تركيز، ثم العرض، ثم الترتيب، والترتيب الصح ما يتسرب وقت الترتيب', () => {
  const h = mk(); assert.strictEqual(h.v().stage, 'ready'); assert.ok(!JSON.stringify(h.v('a')).includes(h.seq[3])); h.next(); assert.deepStrictEqual(h.v('a').show.seq, h.seq); assert.strictEqual(h.v().show.step, 1000);
  h.next(); const v = h.v('a'); assert.strictEqual(v.stage, 'order'); assert.ok(!v.show && !v.seq); assert.strictEqual(v.endsAt - h.st.now, 20000); for (const d of [v.deck, v.me.deck, h.v('b').me.deck]) { assert.deepStrictEqual([...d].sort(), [...h.seq].sort()); assert.ok(d.every((x, i) => x !== h.seq[i]), 'ولا بطاقة بمكانها'); }
});
T('الخلط يشتغل حتى لو العشوائية ثابتة', () => { const h = mk(['a', 'b'], () => 0.999); h.toOrder(); assert.ok(h.v('a').me.deck.every((x, i) => x !== h.seq[i])); });
T('كل بطاقة بمكانها الصح بنقطة', () => {
  const h = mk(); h.toOrder(); h.st.now += 9000; h.put('a', h.seq, true); assert.ok(h.v('a').me.done); assert.strictEqual(h.v('a').me.score, null); h.put('a', [...h.seq].reverse()); assert.deepStrictEqual(h.v('a').me.hand, h.seq, 'بعد خلصت ما يتغير');
  const b = [...h.seq]; [b[0], b[1]] = [b[1], b[0]]; h.put('b', b, true); h.put('c', [null, h.seq[1]]); assert.strictEqual(h.v().stage, 'order'); assert.deepStrictEqual(h.v().placed.map((x) => x.n), [12, 12, 1]); h.next();
  assert.strictEqual(h.v().stage, 'replay'); assert.deepStrictEqual(h.v().marks.c, [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]); assert.deepStrictEqual(h.st.awards, {}, 'النقاط بعد الإعادة'); assert.deepStrictEqual(h.v('b').me.hand, b); h.put('c', h.seq); assert.strictEqual(h.v().marks.c[0], 0); h.next();
  assert.deepStrictEqual(h.st.awards, { a: 12, b: 10, c: 1 }); assert.strictEqual(h.st.finished, 1); assert.strictEqual(h.stat('a', 'time'), 9); assert.strictEqual(h.stat('b', 'near'), 2); assert.strictEqual(h.stat('b', 'tail'), 10); assert.strictEqual(h.stat('b', 'head'), 0); assert.strictEqual(h.stat('c', 'blank'), 11); assert.strictEqual(h.v('b').me.score, 10); assert.deepStrictEqual(h.v().seq, h.seq);
});
T('الكل خلص تطلع النتيجة على طول، والمنقطع ما يوقفهم', () => { const h = mk(); h.toOrder(); h.put('a', h.seq, true); h.put('b', h.seq, true); assert.strictEqual(h.v().stage, 'order'); h.off('c'); assert.strictEqual(h.v().stage, 'replay'); h.next(); assert.strictEqual(h.st.finished, 1); });
T('ما ينقبل تكرار البطاقة ولا بطاقة غريبة ولا «خلصت» ناقصة', () => { const h = mk(); h.toOrder(); h.put('a', [h.seq[0], h.seq[0], 'xx', 5], true); assert.deepStrictEqual(h.v('a').me.hand.filter(Boolean), [h.seq[0]]); assert.ok(!h.v('a').me.done); h.put('a', 'x'); h.inst.onAction('zz', 'order', { order: h.seq }); });
T('زر الهوست يمشي المراحل، والرسمات ما تتكرر في اللعبة كلها', () => {
  const h = mk(); for (const s of ['show', 'order', 'replay', 'reveal']) { h.inst.forceEnd(); assert.strictEqual(h.v().stage, s); } assert.strictEqual(h.st.finished, 1);
  assert.ok(R.drawings.length >= R.rounds * R.cards * 2);
});
let n = 0; for (const [t, f] of tests) { try { f(); n++; console.log('  ✓', t); } catch (e) { console.error('  ✗', t, '\n    ', e.message, (e.stack.split('\n').find((x) => /tadhkar.test/.test(x)) || '')); process.exitCode = 1; } }
console.log(`${n === tests.length ? '✅' : '❌'} تذكرها: ${n}/${tests.length}`);
