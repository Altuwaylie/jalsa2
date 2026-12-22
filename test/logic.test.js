/**
 * اختبارات الوحدة للمنطق: التطبيع العربي، التحقق بالحروف/المرادفات، التعادل، الانقطاع، منع التصويت للنفس، الألقاب.
 * التشغيل: node test/logic.test.js
 */
const assert = require('assert');
const { makeCtx } = require('./harness');
const { normalizeAr, sameAnswer } = require('../server/util');
const { Ledger, holdersOf, computeTitles } = require('../server/ledger');
const ratibha = require('../games/ratibha/ratibha.game');
const kammilha = require('../games/kammilha/kammilha.game');
const itrahh = require('../games/itrahh/itrahh.game');

let pass = 0;
const tests = [];
const test = (name, fn) => tests.push([name, fn]);

/* ───────── التطبيع ───────── */
test('تطبيع: التشكيل والهمزات والتاء المربوطة والياء والمسافات', () => {
  assert.strictEqual(normalizeAr('الفَرَج'), 'الفرج');
  assert.strictEqual(normalizeAr('أحمد إبراهيم آدم'), 'احمد ابراهيم ادم');
  assert.strictEqual(normalizeAr('مرآة'), normalizeAr('مراه'));
  assert.strictEqual(normalizeAr('قهوة'), normalizeAr('قهوه'));
  assert.strictEqual(normalizeAr('على'), normalizeAr('علي'));
  assert.strictEqual(normalizeAr('  كـــلام  '), 'كلام');
  assert.ok(sameAnswer('الفرج', 'فَرَج'));
  assert.ok(!sameAnswer('الفرج', 'فرجة'));
});

/* ───────── رتّبها ───────── */
const R = ratibha.rules;
const item = (word, extra = {}) => ({ word, hint: 'ت', ...extra });
const submit = (g, pid, word) => {
  const view = g.inst.view('player', pid);
  const used = new Set();
  const order = [...word].map((ch) => { const t = view.tiles.find((x) => x.ch === ch && !used.has(x.i)); if (!t) throw new Error('حرف غير موجود: ' + ch); used.add(t.i); return t.i; });
  g.inst.onAction(pid, 'submit', { order });
};

test('رتّبها: تُقبل الكلمة المستهدفة والمرادفات (anagram) ويُرفض غيرها مع ذكر السبب', () => {
  const g = makeCtx(ratibha, ['a', 'b', 'c'], { pick: () => [item('صقر')] });
  g.go();
  // كلمة غير صالحة من نفس الحروف: «صرق»
  submit(g, 'a', 'صرق');
  assert.strictEqual(g.inst.view('player', 'a').me.done, false);
  assert.strictEqual(g.st.stats.a.wrong.sum, 1);
  submit(g, 'a', 'رقص');            // قاموس: مقبولة
  submit(g, 'b', 'قصر');            // قاموس: مقبولة
  assert.strictEqual(g.st.finished, 1, 'تنتهي حين يُنهي الجميع عدا الأخير');
  const v = g.inst.view('tv');
  assert.deepStrictEqual(v.acceptedWords.map((x) => x.text).sort(), ['رقص', 'صقر', 'قصر'].sort());
  const ra = v.review.find((r) => r.id === 'a');
  assert.strictEqual(ra.accepted.kind, 'anagram');
  assert.ok(/نفس الحروف/.test(ra.accepted.reason));
  assert.strictEqual(ra.rejected.length, 1);
  assert.strictEqual(ra.rejected[0].text.length, 3);
  assert.ok(/ليست كلمة مقبولة/.test(ra.rejected[0].reason));
  assert.ok(v.review.find((r) => r.id === 'c').unfinished);
});

test('رتّبها: acceptedAnswers وصيغ إملائية (ة/ه، ألف المد) تُقبل بنفس حروف الجولة', () => {
  const g = makeCtx(ratibha, ['a', 'b'], { pick: () => [item('مرآة', { acceptedAnswers: ['مراة', 'مرأة'] })] });
  g.go();
  const tiles = g.inst.view('player', 'a').tiles.map((t) => t.ch).join('');
  assert.ok(tiles.length === 4);
  const { buildAccepted, judge } = ratibha.helpers;
  const acc = buildAccepted(item('مرآة', { acceptedAnswers: ['مراة', 'مرأة'] }), R);
  assert.ok(judge(acc, 'مراة').ok);
  assert.ok(judge(acc, 'ماره').ok, 'مارة (قاموس) بعد التطبيع');
  assert.ok(!judge(acc, 'رمام').ok);
});

test('رتّبها: القاموس لا يقبل كلمة بحروف مختلفة، ويمكن تعطيله', () => {
  const { buildAccepted, judge } = ratibha.helpers;
  const acc = buildAccepted(item('صقر', { acceptedAnswers: ['قهوة'] }), R);   // acceptedAnswers بحروف مختلفة تُتجاهل
  assert.ok(!judge(acc, 'قهوة').ok);
  const noDict = buildAccepted(item('صقر'), { ...R, validation: { useDictionaryAnagrams: false } });
  assert.ok(judge(noDict, 'صقر').ok && !judge(noDict, 'رقص').ok);
});

test('رتّبها: تعادل الزمن يمنح نفس المركز والنقاط، والأخير 0', () => {
  const g = makeCtx(ratibha, ['a', 'b', 'c', 'd'], { pick: () => [item('صقر')] });
  g.go();
  g.st.now += 5000;
  submit(g, 'a', 'صقر'); submit(g, 'b', 'رقص');   // نفس اللحظة تماماً
  g.st.now += 1000;
  submit(g, 'c', 'قصر');                           // ثالث → الرابع لم ينهِ
  assert.strictEqual(g.st.finished, 1);
  assert.strictEqual(g.st.awards.a, 100);
  assert.strictEqual(g.st.awards.b, 100, 'التعادل يتشارك نقاط المركز الأول');
  assert.strictEqual(g.st.awards.c, 50, 'المركز الثالث (لا الثاني) بعد تعادلين');
  assert.strictEqual(g.st.awards.d, undefined, 'غير المنتهي بلا نقاط');
  const v = g.inst.view('tv');
  assert.ok(v.ranking[0].tie && v.ranking[1].tie && !v.ranking[2].tie);
  assert.strictEqual(g.st.stats.d.place.sum, 4);
});

test('رتّبها: انقطاع لاعب لا يعطّل الجولة وعودته لا تفسدها', () => {
  const g = makeCtx(ratibha, ['a', 'b', 'c'], { pick: () => [item('قمر')] });
  g.go();
  submit(g, 'a', 'قمر');
  assert.strictEqual(g.st.finished, 0);
  g.off('c');                       // المتصل: a (منتهٍ) و b فقط → يكفي إنهاء الجميع عدا واحد
  assert.strictEqual(g.st.finished, 1, 'تنتهي لأن واحداً فقط (b) لم ينهِ من المتصلين');
  assert.strictEqual(g.st.awards.a, 100);
  g.on('c');
  submit(g, 'c', 'قمر');            // بعد النهاية: يُتجاهل
  assert.strictEqual(g.st.finished, 1);
  assert.strictEqual(g.st.awards.c, undefined);
});

test('رتّبها: الجولة بلاعبين اثنين تنتهي بإنهاء الأول، والثاني 0', () => {
  const g = makeCtx(ratibha, ['a', 'b'], { pick: () => [item('بحر')] });
  g.go(); submit(g, 'b', 'حبر');
  assert.strictEqual(g.st.finished, 1);
  assert.strictEqual(g.st.awards.b, 100);
});

/* ───────── كمّلها ───────── */
const kitem = { text: 'الصبر مفتاح ____', answer: 'الفرج' };
const kview = (g, pid) => g.inst.view(pid ? 'player' : 'tv', pid);
const startK = (ids) => { const g = makeCtx(kammilha, ids, { pick: () => [kitem] }); g.go(); return g; };
const optId = (g, text) => kview(g, 'a').options.find((o) => o.text === text).id;

test('كمّلها: إجابة مطابقة للصحيحة بعد التطبيع تُرفض وتُسجَّل في المراجعة', () => {
  const g = startK(['a', 'b', 'c']);
  g.inst.onAction('a', 'write', { text: 'فَرَج' });
  g.inst.onAction('b', 'write', { text: 'الفرج' });
  assert.strictEqual(kview(g, 'a').me.wrote, false);
  assert.strictEqual(g.st.notes.length, 2);
  g.inst.onAction('a', 'write', { text: 'سعادة' });
  g.inst.onAction('b', 'write', { text: 'نهاية' });
  g.inst.onAction('c', 'write', { text: 'راحة' });
  assert.strictEqual(kview(g).stage, 'vote');
});

test('كمّلها: منع اختيار إجابتك، والدمج يشارك الفخ، والتعادل في النقاط', () => {
  const g = startK(['a', 'b', 'c', 'd']);
  g.inst.onAction('a', 'write', { text: 'سعادة' });
  g.inst.onAction('b', 'write', { text: 'السعادة' });   // تُدمج مع a (بعد التطبيع)
  g.inst.onAction('c', 'write', { text: 'راحة' });
  g.inst.onAction('d', 'write', { text: 'نهاية' });
  const opts = kview(g, 'a').options;
  assert.strictEqual(opts.length, 4, 'صحيحة + (سعادة مدموجة) + راحة + نهاية');
  const merged = opts.find((o) => o.mine);
  g.inst.onAction('a', 'vote', { optionId: merged.id });      // مرفوض
  g.inst.onAction('b', 'vote', { optionId: merged.id });      // مرفوض (مدموجة معه)
  assert.strictEqual(kview(g, 'a').me.voted, null);
  assert.strictEqual(kview(g, 'b').me.voted, null);
  g.inst.onAction('c', 'vote', { optionId: merged.id });      // c يقع في فخ a و b
  g.inst.onAction('d', 'vote', { optionId: optId(g, 'الفرج') });
  g.inst.onAction('a', 'vote', { optionId: optId(g, 'راحة') });  // يقع في فخ c
  g.inst.onAction('b', 'vote', { optionId: optId(g, 'الفرج') });
  assert.strictEqual(g.st.finished, 1);
  assert.strictEqual(g.st.awards.a, 1, 'فخ واحد (c)');
  assert.strictEqual(g.st.awards.b, 1 + 1, 'فخ c + إجابة صحيحة');
  assert.strictEqual(g.st.awards.c, 1, 'فخ a');
  assert.strictEqual(g.st.awards.d, 1);
  const v = kview(g);
  assert.strictEqual(v.truth.voters.length, 2);
  assert.ok(v.review.some((r) => /دُمجتا/.test(r.reason)));
  assert.ok(v.review.some((r) => /إجابتك الخاصة/.test(r.reason)), 'محاولة الاختيار الذاتي مسجّلة للمراجعة');
});

test('كمّلها: انقطاع لاعب أثناء الكتابة والتصويت لا يعطّل، وتصويت المنقطع بعد أن صوّت يُحتسب', () => {
  const g = startK(['a', 'b', 'c']);
  g.inst.onAction('a', 'write', { text: 'سعادة' });
  g.inst.onAction('b', 'write', { text: 'راحة' });
  g.off('c');                                           // c لم يكتب
  assert.strictEqual(kview(g).stage, 'vote');
  g.on('c');                                            // عاد قبل انتهاء التصويت: يصوّت دون تضليل
  g.inst.onAction('c', 'vote', { optionId: optId(g, 'سعادة') });   // فخ a
  g.inst.onAction('a', 'vote', { optionId: optId(g, 'الفرج') });
  g.off('a');                                           // a انقطع بعد تصويته: صوته محتسب
  g.off('b');                                           // b لم يصوّت وانقطع → لا يمنع النهاية
  assert.strictEqual(g.st.finished, 1);
  assert.strictEqual(g.st.awards.a, 1 + 1);
  assert.strictEqual(g.st.awards.b, undefined);
  const rv = kview(g).review;
  assert.ok(rv.some((r) => r.id === 'b' && r.ok === null && /لم يصوّت/.test(r.text)));
  assert.ok(rv.some((r) => r.id === 'c' && /لم يكتب/.test(r.text)));
});

test('كمّلها: لا أحد يكتب تضليلاً → خيار واحد فقط ولا انهيار', () => {
  const g = startK(['a', 'b']);
  g.inst.forceEnd();                                    // الهوست ينهي مرحلة الكتابة
  assert.strictEqual(kview(g).stage, 'vote');
  assert.strictEqual(kview(g, 'a').options.length, 1);
  g.inst.onAction('a', 'vote', { optionId: kview(g, 'a').options[0].id });
  g.inst.forceEnd();
  assert.strictEqual(g.st.finished, 1);
  assert.strictEqual(g.st.awards.a, 1);
});

/* ───────── اطرحه ───────── */
const pair = { main: 'س؟', odd: 'ص؟' };
const startI = (ids) => { const g = makeCtx(itrahh, ids, { pick: () => [pair] }); g.go(); return g; };
const oddOf = (g, ids) => ids.find((i) => g.inst.view('player', i).question === pair.odd);

test('اطرحه: سؤال مختلف لواحد فقط، ويُمنع التصويت للنفس', () => {
  const ids = ['a', 'b', 'c', 'd'];
  const g = startI(ids);
  const odd = oddOf(g, ids);
  assert.ok(odd);
  assert.strictEqual(ids.filter((i) => g.inst.view('player', i).question === pair.main).length, 3);
  assert.strictEqual(g.inst.view('tv').question, undefined);
  ids.forEach((i) => g.inst.onAction(i, 'write', { text: 'ج' + i }));
  g.inst.onAction('a', 'vote', { playerId: 'a' });
  assert.strictEqual(g.inst.view('player', 'a').me.voted, null);
  ids.filter((i) => i !== odd).forEach((i) => g.inst.onAction(i, 'vote', { playerId: odd }));
  g.inst.onAction(odd, 'vote', { playerId: ids.find((i) => i !== odd) });
  assert.strictEqual(g.st.finished, 1);
  const normals = ids.filter((i) => i !== odd);
  normals.forEach((i) => assert.strictEqual(g.st.awards[i], 1));
  assert.strictEqual(g.st.awards[odd], undefined, 'لم يضلّل أحداً');
  const rv = g.inst.view('tv').review;
  assert.ok(rv.some((r) => /لا يجوز التصويت لنفسك/.test(r.reason)), 'محاولة الاقتراع الذاتي في المراجعة');
});

test('اطرحه: تعادل الأصوات وتضليل جزئي، ومنقطع لم يصوّت لا يُحتسب لصالح المختلف', () => {
  const ids = ['a', 'b', 'c', 'd', 'e'];
  const g = startI(ids);
  const odd = oddOf(g, ids);
  const normals = ids.filter((i) => i !== odd);
  ids.forEach((i) => g.inst.onAction(i, 'write', { text: 'ج' + i }));
  const other = (me) => normals.find((n) => n !== me);
  g.inst.onAction(normals[0], 'vote', { playerId: odd });                // صح
  g.inst.onAction(normals[1], 'vote', { playerId: other(normals[1]) });  // خطأ → نقطة للمختلف
  g.inst.onAction(normals[2], 'vote', { playerId: other(normals[2]) });  // خطأ → نقطة للمختلف
  g.off(normals[3]);                                                     // منقطع لم يصوّت
  g.inst.onAction(odd, 'vote', { playerId: normals[0] });
  assert.strictEqual(g.st.finished, 1);
  assert.strictEqual(g.st.awards[normals[0]], 1);
  assert.strictEqual(g.st.awards[odd], 2, 'نقطتان فقط (من صوّت خطأً)');
  assert.strictEqual(g.st.awards[normals[3]], undefined);
  const rv = g.inst.view('tv').review;
  assert.ok(rv.some((r) => r.id === normals[3] && r.ok === null));
  assert.ok(rv.some((r) => r.id === odd && /نال 2 نقطة/.test(r.reason)));
});

test('اطرحه: تدوير عادل للمختلف على مدى الجولات', () => {
  const ids = ['a', 'b', 'c', 'd'];
  const g = makeCtx(itrahh, ids, { pick: () => [pair] });
  const seen = new Set();
  for (let r = 0; r < 4; r++) { g.inst.startRound(r + 1); seen.add(oddOf(g, ids)); }
  assert.strictEqual(seen.size, 4, 'كل لاعب يكون مختلفاً مرة قبل أن يتكرر أحد');
});

/* ───────── الألقاب والتعادل ───────── */
test('الألقاب: التعادل على القمة يمنح اللقب للجميع، والتساوي الكامل لا يمنحه', () => {
  const L = new Ledger();
  L.addPoints('a', 3); L.addPoints('b', 3); L.addPoints('c', 1);
  const members = ['a', 'b', 'c'];
  assert.deepStrictEqual(holdersOf({ stat: 'points', mode: 'max', excludeZero: true }, members, L).sort(), ['a', 'b']);
  assert.deepStrictEqual(holdersOf({ stat: 'points', mode: 'min' }, members, L), ['c']);
  const eq = new Ledger(); members.forEach((m) => eq.addPoints(m, 2));
  assert.deepStrictEqual(holdersOf({ stat: 'points', mode: 'max' }, members, eq), []);
  const z = new Ledger();
  assert.deepStrictEqual(holdersOf({ stat: 'points', mode: 'max', excludeZero: true }, members, z), []);
});

test('الألقاب: المحزم (صفر أخطاء بحد أدنى إجابات) والفشقة (متوسط أسرع)', () => {
  const L = new Ledger();
  for (let i = 0; i < 3; i++) { L.addStat('a', 'answers'); L.addStat('b', 'answers'); }
  L.addStat('b', 'wrong');
  L.addStat('c', 'answers');                                    // أقل من الحد
  const mh = { stat: 'wrong', mode: 'zero', requires: { stat: 'answers', minSum: 3 } };
  assert.deepStrictEqual(holdersOf(mh, ['a', 'b', 'c'], L), ['a']);
  const T = new Ledger();
  [2, 4].forEach((t) => T.addStat('a', 'time', t)); [1, 1.5].forEach((t) => T.addStat('b', 'time', t)); T.addStat('c', 'time', 0.1);
  assert.deepStrictEqual(holdersOf({ stat: 'time', mode: 'minAvg', minCount: 2 }, ['a', 'b', 'c'], T), ['b']);
});

test('الألقاب داخل كل فريق على حدة', () => {
  const L = new Ledger();
  L.addPoints('a1', 5); L.addPoints('a2', 1); L.addPoints('b1', 2); L.addPoints('b2', 9);
  const res = computeTitles([{ id: 'theeb', criterion: { stat: 'points', mode: 'max' } }], [{ id: 't1', members: ['a1', 'a2'] }, { id: 't2', members: ['b1', 'b2'] }], L);
  assert.deepStrictEqual(res.t1[0].playerIds, ['a1']);
  assert.deepStrictEqual(res.t2[0].playerIds, ['b2']);
});

/* ───────── تشغيل ───────── */
let failed = 0;
for (const [name, fn] of tests) {
  try { fn(); pass++; console.log('  ✓', name); } catch (e) { failed++; console.log('  ✗', name, '\n     ', e.message); }
}
console.log(`\n${failed ? '❌' : '✅'} اختبارات الوحدة: ${pass}/${tests.length}`);
process.exit(failed ? 1 : 0);
