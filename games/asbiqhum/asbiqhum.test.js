/* node games/asbiqhum/asbiqhum.test.js — يحتاج مجلد test الأصلي */
const assert = require('assert');
const { makeCtx } = require('../../test/harness');
const mod = require('./asbiqhum.game'), M = require('./asbiqhum.client'), rules = mod.rules;
const full = (t, s) => { const r = M.feed(t, 0, s); return !r.wrong && r.pos === t.length; };
const tests = []; const T = (n, f) => tests.push([n, f]);

T('المطابقة: الهمزة والتاء المربوطة والتشكيل والألف المقصورة', () => {
  assert.ok(full('أكلة إخواني مؤدبة', 'اكله اخواني مودبه')); assert.ok(full('اكله', 'أكلة'));
  assert.ok(full('مدرسة', 'م\u064Eد\u0652ر\u064Eس\u064Eة\u064C')); assert.ok(full('علي على شاطئ', 'على علي شاطي'));
  assert.ok(full('هات الماء وتعال', 'هات الما وتعال')); assert.ok(full('الماء', 'الما')); assert.ok(full('ماء', 'ماء'));
  assert.ok(full('لا أحد', '\uFEFB احد')); assert.ok(full('سلام عليكم', 'سلام  عليكم'));
});
T('الحرف الغلط يوقف في مكانه لين ينكتب الصح', () => {
  let p = M.feed('قهوة', 0, 'قه').pos; assert.deepStrictEqual(M.feed('قهوة', p, 'ر'), { pos: 2, wrong: true }); assert.strictEqual(M.feed('قهوة', p, 'و').pos, 3);
  assert.ok(M.feed('قال لي', 3, 'ل').wrong, 'المسافة لازمة'); assert.ok(M.feed('حرف', 0, 'ه').wrong);
});
T('تصحيح الكيبورد واقتراحاته ما تخرب المكان', () => {
  const t = 'المدرسة بعيدة';
  assert.strictEqual(M.insert(t, 7, M.added('المدرسه', 'المدرسة ')).pos, 8);
  assert.strictEqual(M.insert(t, 3, M.added('الم', 'المدرسة ')).pos, 8);
  assert.strictEqual(M.insert('أحمد جا', 4, M.added('احمد', 'أحمد ')).pos, 5);
  assert.strictEqual(M.added('سلام', 'سلا'), ''); assert.strictEqual(M.added('سلم', 'سلام'), 'ا');
});
T('البنك: 100 جملة أو أكثر، حروف ومسافات بس، وكل المستويات كافية', () => {
  const b = rules.items; assert.ok(b.length >= 100); assert.strictEqual(new Set(b.map((x) => x.text)).size, b.length);
  b.forEach((x) => { assert.ok(/^[ء-ي]+( [ء-ي]+)*$/.test(x.text), x.text); assert.ok(full(x.text, x.text)); assert.ok(full(x.text, [...x.text].map(M.fold).join(''))); });
  rules.levels.forEach((l) => assert.ok(b.filter((x) => x.level === l).length >= 20));
});
const mk = () => { const h = makeCtx(mod, ['a', 'b', 'c'], { pick: (l) => [l[0]] }); h.go(1); h.v = (p) => h.inst.view(p ? 'player' : 'tv', p); h.type = (p, s, w) => h.inst.onAction(p, 'typed', { text: s, wrong: w || 0 }); return h; };
T('الجملة ما تنرسل لأحد قبل البداية، والكتابة قبلها ما تنحسب', () => {
  const h = mk(); assert.strictEqual(h.v().stage, 'ready'); assert.ok(!('text' in h.v()) && !('text' in h.v('a')) && !('text' in h.inst.view('host')));
  h.type('a', 'x'); h.fire(); assert.strictEqual(h.v().stage, 'race'); assert.ok(h.v('a').text);
});
T('السباق: الترتيب والنقاط حسب الأسرع، واللي ما كمل ما ياخذ شي', () => {
  const h = mk(); h.fire(); const t = h.v().text; h.st.now += 6000; h.type('b', t, 2); assert.strictEqual(h.v('b').me.place, 1);
  assert.strictEqual(h.v().limitAt - h.st.now, rules.afterFirstSeconds * 1000, 'الوقت يقصر بعد الأول');
  h.st.now += 300; h.type('a', t); h.type('c', t.slice(0, -1)); assert.strictEqual(h.v().stage, 'race'); h.fire('last');
  const v = h.v(); assert.strictEqual(v.stage, 'reveal'); assert.deepStrictEqual(v.ranking.map((r) => [r.id, r.points]), [['b', 100], ['a', 80]]); assert.strictEqual(h.st.awards.c, undefined);
  assert.strictEqual(h.st.stats.b.photo.sum, 1); assert.strictEqual(h.st.stats.b.wrong.sum, 2); assert.strictEqual(h.st.stats.c.almost.sum, 1); assert.strictEqual(h.st.finished, 1);
});
T('تنتهي لما الكل يخلص، والمنقطع ما يعطلهم، والتعادل نفس المركز', () => {
  const h = mk(); h.fire(); const t = h.v().text; h.st.now += 9000; h.off('c'); h.type('a', t); h.type('b', t);
  assert.strictEqual(h.v().stage, 'reveal'); assert.deepStrictEqual(h.v().ranking.map((r) => r.place), [1, 1]);
});
T('اللصق ينكشف، والنص الغلط ما يمشي', () => {
  const h = mk(); h.fire(); const t = h.v().text; h.st.now += 300; h.type('a', t); assert.strictEqual(h.v('a').me.done, false); assert.strictEqual(h.v('a').me.resets, 1);
  h.st.now += 9000; h.type('a', 'ظظظظ'); assert.strictEqual(h.v('a').me.pos, 0); h.inst.onAction('a', 'typed', {}); h.type('a', t); assert.ok(h.v('a').me.done);
});

let bad = 0; for (const [n, f] of tests) { try { f(); console.log('  ✓', n); } catch (e) { bad++; console.log('  ✗', n, '\n', e.stack.split('\n').slice(0, 4).join('\n')); } }
console.log(bad ? '❌ فيه أخطاء' : `✅ اسبقهم: ${tests.length}/${tests.length}`); process.exit(bad ? 1 : 0);
