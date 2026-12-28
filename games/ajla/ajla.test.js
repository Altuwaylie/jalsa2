/* node games/ajla/ajla.test.js — يحتاج مجلد test الأصلي */
const assert = require('assert');
const { makeCtx } = require('../../test/harness');
const mod = require('./ajla.game'), R = mod.rules, { build, LETTERS } = require('./ajla.words'), D = build(R);
const tests = []; const T = (n, f) => tests.push([n, f]);
const cat = (id) => R.categories.find((c) => c.id === id);
const mk = (ids = ['a', 'b', 'c'], c = 'veg', plays = false) => {
  const h = makeCtx(mod, ids, { pick: () => [cat(c)] }); h.ctx.hostPlays = plays; h.go(1);
  h.v = (p) => h.inst.view(p ? (p === 'host' ? 'host' : 'player') : 'tv', p); h.act = (p, t, d) => h.inst.onAction(p, t, d || {}); h.word = (p, letter, word) => h.act(p, 'word', { letter, word });
  h.rule = (ok) => h.inst.onHostAction('rule', { ok }); h.who = () => h.v().turn && h.v().turn.pid; h.L = (l) => h.v().letters.find((x) => x.l === l); h.next = () => h.fire('last'); h.stat = (p, k) => ((h.st.stats[p] || {})[k] || { sum: 0 }).sum;
  h.next(); return h;
};
const ok = (c, l, w) => D.check(c, l, w).ok;

T('البنك: 13 فئة، والحروف مرتبة أبجديا، وكل حرف له كلمات', () => {
  assert.ok(R.categories.length >= 13);
  for (const c of D.cats.values()) { assert.ok(c.letters.length >= 22, c.id + c.letters.length); assert.deepStrictEqual(c.letters, LETTERS.filter((l) => c.letters.includes(l))); assert.strictEqual(c.hard.size, 5); for (const l of c.letters) for (const w of c.own[l]) assert.ok(D.check(c.id, l, w).ok, c.id + ' ' + w); }
});
T('ال التعريف والتشكيل والهمزات والمسافات ما تفرق', () => {
  for (const [c, l, w] of [['cities', 'ر', 'الرياض'], ['cities', 'ر', 'ر\u0650ي\u064eاض'], ['countries', 'ا', 'ألمانيا'], ['countries', 'ا', 'إيطاليا'], ['countries', 'س', 'السعودية'], ['countries', 'ي', 'اليمن'], ['veg', 'ت', 'الت\u064f\u0651ف\u064e\u0651اح'], ['veg', 'ت', 'تفاحة'], ['boys', 'ع', 'عبد الرحمن'], ['boys', 'ع', 'عبدالله'], ['cities', 'م', 'المدينة المنورة'], ['girls', 'ا', 'آلاء'], ['general', 'م', 'مدرسه'], ['general', 'ا', 'الماس'], ['countries', 'ك', 'كوريا الجنوبيه'], ['girls', 'ج', 'الجوهرة'], ['jobs', 'م', 'المهندسين'], ['cities', 'ل', 'لندن']]) assert.ok(ok(c, l, w), w);
  assert.ok(/ال التعريف/.test(D.check('cities', 'ا', 'الرياض').why)); assert.ok(!ok('boys', 'س', 'سميرة')); assert.ok(!ok('girls', 'س', 'سمير'));
});
T('الكلمة برا الفئة أو بحرف ثاني أو مو كلمة تنرفض', () => {
  assert.ok(/مو من الفئة/.test(D.check('veg', 'س', 'سيارة').why)); assert.ok(!ok('cars', 'ت', 'تفاح')); assert.ok(!ok('veg', 'م', 'تفاح')); assert.ok(!ok('veg', 'ت', 'تتتت')); assert.ok(!ok('veg', 'ت', 'ت')); assert.ok(!ok('cars', 'ت', 'toyota')); assert.ok(ok('general', 'ت', 'تفاح'), 'عام يقبل كل الفئات');
});
T('الدور: صح يبهت الحرف ويروح الدور، وغلط يجرب ثاني في نفس الوقت', () => {
  const h = mk(); assert.strictEqual(h.who(), 'a'); const end = h.v().turn.endsAt; assert.strictEqual(end - h.st.now, 10000);
  h.word('b', 'ت', 'تفاح'); assert.ok(!h.L('ت').by, 'مو دوره'); h.word('a', 'ت', 'تلفزيون'); assert.ok(!h.L('ت').by); assert.strictEqual(h.who(), 'a'); assert.strictEqual(h.v().turn.endsAt, end, 'الوقت ما يتجدد'); assert.ok(h.v('a').bad.ask);
  h.st.now += 2000; h.word('a', 'ت', 'التفاح'); assert.strictEqual(h.L('ت').by, 'a'); assert.strictEqual(h.st.awards.a, 20); assert.strictEqual(h.stat('a', 'time'), 2); h.next(); assert.strictEqual(h.who(), 'b'); assert.ok(h.v('b').me.turn && h.v('c').me.next);
  h.word('b', 'ت', 'توت'); assert.strictEqual(h.who(), 'b', 'الحرف مأخوذ');
});
T('خلص الوقت يطلع، وآخر واحد يفوز', () => {
  const h = mk(); h.next(); assert.ok(!h.v().alive.includes('a')); assert.strictEqual(h.stat('a', 'firstOut'), 1); h.next(); assert.strictEqual(h.who(), 'b'); h.next(); assert.strictEqual(h.v().stage, 'reveal'); assert.deepStrictEqual(h.v().winners, ['c']); assert.strictEqual(h.st.awards.c, 100); assert.strictEqual(h.st.finished, 1);
});
T('اعتراض والكلمة صحيحة: يطلع المعترض ويرجع الوقت لصاحبه', () => {
  const h = mk(); h.word('a', 'ت', 'تفاح'); h.act('a', 'object'); assert.strictEqual(h.v().phase, 'gap', 'ما يعترض على نفسه'); h.next(); h.st.now += 3000; h.act('c', 'object'); const v = h.v('host'); assert.strictEqual(v.phase, 'appeal'); assert.strictEqual(v.appeal.listed, true); assert.ok(!('listed' in h.v('b').appeal)); assert.strictEqual(v.turn, null);
  h.word('b', 'م', 'موز'); assert.ok(!h.L('م').by, 'الوقت واقف'); h.st.now += 20000; h.rule(true); assert.strictEqual(h.v().verdict.gone, 'c'); assert.ok(!h.v().alive.includes('c')); h.next(); assert.strictEqual(h.who(), 'b'); assert.strictEqual(h.v().turn.endsAt - h.st.now, 7000); assert.ok(!h.v('b').me.object, 'مرة وحدة لكل كلمة');
  h.word('b', 'م', 'موز'); assert.strictEqual(h.stat('b', 'time'), 3, 'وقت الاعتراض ما ينحسب');
});
T('اعتراض والكلمة غلط: يطلع صاحبها ويرجع الحرف وتنسحب نقاطه', () => {
  const h = mk(); h.word('a', 'ت', 'تفاح'); h.act('b', 'object'); h.rule(false); assert.strictEqual(h.v().verdict.gone, 'a'); assert.ok(!h.L('ت').by); assert.strictEqual(h.st.awards.a, 0); assert.strictEqual(h.st.awards.b, R.points.catch); h.next(); assert.strictEqual(h.who(), 'b'); h.word('b', 'ت', 'تفاح'); assert.ok(!h.L('ت').by, 'انرفضت'); h.word('b', 'ت', 'توت'); assert.strictEqual(h.L('ت').by, 'b');
});
T('كلمتي صحيحة: الهوست يوافق فتنحسب وتنحفظ، أو يرفض فيطلع', () => {
  const h = mk(); h.word('a', 'ت', 'تفلحون'); h.act('a', 'defend'); assert.strictEqual(h.v().appeal.kind, 'defend'); h.rule(true); h.next(); assert.strictEqual(h.L('ت').word, 'تفلحون'); assert.strictEqual(h.stat('a', 'defOk'), 1); h.next(); assert.ok(!h.v('b').me.object, 'الهوست وافق خلاص');
  h.go(1); h.next(); h.word('a', 'ت', 'تفلحون'); assert.strictEqual(h.L('ت').by, 'a', 'محفوظة للجلسة'); h.next(); h.word('b', 'م', 'مخمخية'); h.act('b', 'defend'); h.rule(false); assert.ok(!h.v().alive.includes('b')); h.next(); assert.strictEqual(h.who(), 'c');
});
T('الهوست يلعب: القرار بتصويت الباقين، والتعادل يلغي الاعتراض', () => {
  const h = mk(['a', 'b', 'c', 'd'], 'veg', true); h.word('a', 'ت', 'تفاح'); h.act('b', 'object'); assert.strictEqual(h.v().appeal.judge, 'vote'); h.rule(true); assert.strictEqual(h.v().phase, 'verdict' === h.v().phase ? 'x' : 'appeal'); h.act('a', 'vote', { ok: true }); assert.strictEqual(h.v().appeal.voted, 0, 'الطرفين ما يصوتون');
  h.act('c', 'vote', { ok: false }); h.act('d', 'vote', { ok: true }); assert.strictEqual(h.v().verdict.valid, null); assert.strictEqual(h.v().alive.length, 4); assert.strictEqual(h.L('ت').by, 'a');
  const g = mk(['a', 'b', 'c', 'd'], 'veg', true); g.word('a', 'ت', 'تفاح'); g.act('b', 'object'); g.act('c', 'vote', { ok: false }); g.act('d', 'vote', { ok: false }); assert.strictEqual(g.v().verdict.gone, 'a');
  const two = mk(['a', 'b'], 'veg', true); two.word('a', 'ت', 'تفاح'); assert.ok(!two.v('b').me.object, 'محد يحكم بينهم');
});
T('خلصت الحروف: الصامدين كلهم يفوزون، والمنقطع يتخطاه الدور', () => {
  const h = mk(['a', 'b', 'c']); h.off('b'); const c = D.cats.get('veg'); for (const l of c.letters) { assert.notStrictEqual(h.who(), 'b'); h.word(h.who(), l, c.own[l][0]); h.next(); }
  assert.strictEqual(h.v().stage, 'reveal'); assert.strictEqual(h.v().why, 'letters'); assert.strictEqual(h.v().winners.length, 3);
});
T('زر الهوست يلغي الاعتراض أو ينهي الجولة، ومهلة الهوست تلغيه', () => {
  const h = mk(); h.word('a', 'ت', 'تفاح'); h.act('b', 'object'); h.next(); assert.strictEqual(h.v().verdict.valid, null); h.next(); assert.strictEqual(h.who(), 'b'); h.inst.forceEnd(); assert.strictEqual(h.v().stage, 'reveal'); assert.deepStrictEqual(h.v().winners, []);
});

let n = 0; for (const [t, f] of tests) { try { f(); n++; console.log('  ✓', t); } catch (e) { console.error('  ✗', t, '\n    ', e.message, (e.stack.split('\n').find((x) => /ajla.test/.test(x)) || '')); process.exitCode = 1; } }
console.log(`${n === tests.length ? '✅' : '❌'} عجلة الحروف: ${n}/${tests.length}`);
