/* اختبارات «إلقطها»: قبول/رفض الهوست واستكمال المؤقت، تراكم التلميحات، خصم مهلة التلميح، الأسرار */
const assert = require('assert');
const { makeCtx } = require('./harness');
const mod = require('../games/ilqatha/ilqatha.game');
const ids = ['a1', 'a2', 'b1', 'b2'];
const teams = [{ id: 't1', members: ['a1', 'a2'] }, { id: 't2', members: ['b1', 'b2'] }];
const word = (list) => list.find((x) => x.word === 'قهوة');
const setup = (o = {}) => { const h = makeCtx(mod, ids, { teams, pick: (l) => [word(l)], random: () => 0, ...o }); h.go(); return h; };
const tests = [];
const T = (n, f) => tests.push([n, f]);

T('canStart: فرق لا تقل عن اثنين ولا فريق أقل من لاعبين', () => {
  assert.ok(mod.canStart({ teams, solo: true }));
  assert.ok(mod.canStart({ teams: [{ id: 't1', members: ['a'] }, { id: 't2', members: ['b', 'c'] }], solo: false }));
  assert.strictEqual(mod.canStart({ teams, solo: false }), null);
});

T('البادئ عشوائي (قابل للتثبيت) والملمّح من الفريق الأول', () => {
  const h = setup({ random: () => 0.99 });
  const v = h.inst.view('tv');
  assert.ok(['t1', 't2'].includes(v.teamId));
  const h2 = setup({ random: () => 0 }); const h3 = setup({ random: () => 0.99 });
  assert.notStrictEqual(h2.inst.view('tv').teamId, h3.inst.view('tv').teamId);
});

T('سرّية: الكلمة والتلميح المعلّق لا يظهران للشاشة ولا لغير الملمّح', () => {
  const h = setup();
  const giver = h.inst.view('tv').giverId;
  const other = ids.find((i) => i !== giver);
  h.inst.onAction(giver, 'clue', { text: 'فنجان' });
  for (const [role, pid] of [['tv'], ['player', other]]) {
    const s = JSON.stringify(h.inst.view(role, pid));
    assert.ok(!s.includes('فنجان') && !s.includes('قهوة'), 'تسرّب لـ ' + role);
    assert.strictEqual(h.inst.view(role, pid).reviewing, true);
  }
  assert.strictEqual(h.inst.view('host').pending, 'فنجان');
  assert.strictEqual(h.inst.view('host').word, 'قهوة');
  assert.strictEqual(h.inst.view('player', giver).pending, 'فنجان');
});

T('تحقق «كلمة واحدة» ومنع كلمة الجواب وما يحتويها', () => {
  const h = setup(); const g = h.inst.view('tv').giverId;
  for (const bad of ['فنجان ساخن', 'قهوة', 'القهوة', 'قهوتي', '123', '']) {
    h.inst.onAction(g, 'clue', { text: bad });
    assert.strictEqual(h.inst.view('tv').phase, 'clue', 'قُبل: ' + bad);
  }
  assert.ok(h.st.notes.length >= 5);
});

T('رفض الهوست: المؤقت يُستكمل بالمتبقي بدقة دون كشف التلميح', () => {
  const h = setup(); const g = h.inst.view('tv').giverId;
  h.st.now += 12000;                                  // مرّت 12 ث من 45
  h.inst.onAction(g, 'clue', { text: 'فنجان' });
  const rv = h.inst.view('tv');
  assert.strictEqual(rv.timer.paused, true);
  assert.strictEqual(rv.timer.remainingMs, 18000);
  h.st.now += 60000;                                  // الهوست يتأخر دقيقة: لا يُحتسب
  h.inst.onHostAction('reject');
  const v = h.inst.view('tv');
  assert.strictEqual(v.phase, 'clue');
  assert.deepStrictEqual(v.clues, []);
  assert.strictEqual(v.timer.endsAt - h.st.now, 18000);
  assert.ok(!JSON.stringify(v).includes('فنجان'));
  // نفس الملمّح يعيد المحاولة
  h.inst.onAction(g, 'clue', { text: 'دلّة' });
  assert.strictEqual(h.inst.view('tv').timer.remainingMs, 18000);
});

T('قبول الهوست: التلميح يظهر للجميع ويبدأ مؤقت التخمين 45 ث', () => {
  const h = setup(); const g = h.inst.view('tv').giverId;
  h.inst.onAction(g, 'clue', { text: 'فنجان' });
  h.inst.onHostAction('approve');
  const v = h.inst.view('tv');
  assert.strictEqual(v.phase, 'guess');
  assert.deepStrictEqual(v.clues.map((c) => c.text), ['فنجان']);
  assert.strictEqual(v.timer.kind, 'guess');
  assert.strictEqual(v.timer.endsAt - h.st.now, 45000);
});

T('نجاح التخمين: نقاط للملمّح والمخمّن وإنهاء الجولة (مع تطبيع «ال» والتاء)', () => {
  const h = setup(); const g = h.inst.view('tv').giverId; const mate = ids.find((i) => i !== g && teams.find((t) => t.members.includes(g)).members.includes(i));
  h.inst.onAction(g, 'clue', { text: 'فنجان' }); h.inst.onHostAction('approve');
  h.inst.onAction(mate, 'guess', { text: 'القهوه' });
  assert.strictEqual(h.st.finished, 1);
  assert.strictEqual(h.st.awards[g], 3); assert.strictEqual(h.st.awards[mate], 3);
  assert.ok(h.inst.view('tv').word === 'قهوة' && h.inst.view('tv').result.success);
});

T('فشل التخمين: الدور للفريق التالي والتلميحات تتراكم، والنجاح لاحقاً بنقاط أقل', () => {
  const h = setup(); const g1 = h.inst.view('tv').giverId; const t1 = h.inst.view('tv').teamId;
  const mate1 = teams.find((t) => t.id === t1).members.find((i) => i !== g1);
  h.inst.onAction(g1, 'clue', { text: 'فنجان' }); h.inst.onHostAction('approve');
  h.inst.onAction(mate1, 'guess', { text: 'شاي' });          // محاولة وحيدة خاطئة → فشل
  let v = h.inst.view('tv');
  assert.notStrictEqual(v.teamId, t1);
  assert.strictEqual(v.phase, 'clue');
  assert.deepStrictEqual(v.clues.map((c) => c.text), ['فنجان']);
  const g2 = v.giverId, mate2 = teams.find((t) => t.id === v.teamId).members.find((i) => i !== g2);
  h.inst.onAction(g2, 'clue', { text: 'هيل' }); h.inst.onHostAction('approve');
  v = h.inst.view('tv'); assert.deepStrictEqual(v.clues.map((c) => c.text), ['فنجان', 'هيل']);
  h.inst.onAction(mate2, 'guess', { text: 'قهوة' });
  assert.strictEqual(h.st.awards[g2], 2); assert.strictEqual(h.st.awards[mate2], 2);   // التلميح الثاني
  assert.strictEqual(h.st.awards[g1], undefined);
});

T('قفل التخمين الجماعي: أول تخمين يُقفل الباقين، وخطؤه يُنهي دور الفريق', () => {
  const t3 = [{ id: 't1', members: ['a1', 'a2', 'a3'] }, { id: 't2', members: ['b1', 'b2'] }];
  const h = makeCtx(mod, ['a1', 'a2', 'a3', 'b1', 'b2'], { teams: t3, pick: (l) => [word(l)], random: () => 0 }); h.go();
  const v0 = h.inst.view('tv'); const t = v0.teamId; const g = v0.giverId;
  const mates = t3.find((x) => x.id === t).members.filter((i) => i !== g);
  h.inst.onAction(g, 'clue', { text: 'فنجان' }); h.inst.onHostAction('approve');
  h.inst.onAction(mates[0], 'guess', { text: 'شاي' });                 // خطأ → يُقفل ويفشل الدور
  h.inst.onAction(mates[1], 'guess', { text: 'قهوة' });               // متأخر: لا أثر (تغيّر الدور)
  assert.strictEqual(h.st.finished, 0);
  assert.notStrictEqual(h.inst.view('tv').teamId, t);
});

T('القفل داخل نفس الدور: الصحيح الأول يفوز والثاني لا يُحتسب', () => {
  const t3 = [{ id: 't1', members: ['a1', 'a2', 'a3'] }, { id: 't2', members: ['b1', 'b2'] }];
  const h = makeCtx(mod, ['a1', 'a2', 'a3', 'b1', 'b2'], { teams: t3, pick: (l) => [word(l)], random: () => 0 }); h.go();
  const v0 = h.inst.view('tv'); const g = v0.giverId;
  const mates = t3.find((x) => x.id === v0.teamId).members.filter((i) => i !== g);
  h.inst.onAction(g, 'clue', { text: 'فنجان' }); h.inst.onHostAction('approve');
  h.inst.onAction(mates[0], 'guess', { text: 'قهوة' }); h.inst.onAction(mates[1], 'guess', { text: 'قهوة' });
  assert.strictEqual(h.st.finished, 1);
  assert.strictEqual(h.st.awards[mates[1]], undefined);
});

T('canStart: فريق من 3 أو أكثر مقبول، وأقل من 2 مرفوض', () => {
  assert.strictEqual(mod.canStart({ teams: [{ id: 'a', members: [1, 2, 3] }, { id: 'b', members: [4, 5] }], solo: false }), null);
  assert.ok(mod.canStart({ teams: [{ id: 'a', members: [1, 2, 3] }, { id: 'b', members: [4] }], solo: false }));
});

T('انتهاء مهلة التخمين = فشل وانتقال', () => {
  const h = setup(); const g = h.inst.view('tv').giverId; const t = h.inst.view('tv').teamId;
  h.inst.onAction(g, 'clue', { text: 'فنجان' }); h.inst.onHostAction('approve');
  h.fire();                                                 // مؤقت التخمين
  assert.notStrictEqual(h.inst.view('tv').teamId, t);
  assert.strictEqual(h.inst.view('tv').clues.length, 1);
});

T('انتهاء المهلة قبل التلميح: خصم نقاط وخسارة الدور وانتقال الفرصة', () => {
  const h = setup(); const g = h.inst.view('tv').giverId; const t = h.inst.view('tv').teamId;
  h.fire();                                                 // مؤقت التلميح 30 ث
  assert.strictEqual(h.st.awards[g], -1);
  const v = h.inst.view('tv');
  assert.notStrictEqual(v.teamId, t);
  assert.strictEqual(v.phase, 'clue');
  assert.strictEqual(v.clues.length, 0);
});

T('أثناء مراجعة الهوست لا يوجد مؤقت جارٍ فلا خصم', () => {
  const h = setup(); const g = h.inst.view('tv').giverId;
  h.inst.onAction(g, 'clue', { text: 'فنجان' });
  h.fire();                                                 // لا مؤقت حيّ: لا شيء يحدث
  assert.strictEqual(h.st.awards[g], undefined);
  assert.strictEqual(h.inst.view('tv').phase, 'review');
});

T('الجولة تُغلق بلا فائز بعد استنفاد الأدوار', () => {
  const h = setup();
  for (let i = 0; i < 4; i++) h.fire();                     // فريقان × دورتان كلها مهلات
  assert.strictEqual(h.st.finished, 1);
  assert.strictEqual(h.inst.view('tv').result.success, false);
});

T('انقطاع الملمّح يتخطى الدور بلا خصم؛ تدوير الملمّح داخل الفريق', () => {
  const h = setup(); const g = h.inst.view('tv').giverId;
  h.off(g);
  assert.strictEqual(h.st.awards[g], undefined);
  assert.notStrictEqual(h.inst.view('tv').giverId, g);
});

T('الهوست ليس طرفاً: ملمّح آخر/غير مخمّن لا يؤثر', () => {
  const h = setup(); const g = h.inst.view('tv').giverId; const outsider = ids.find((i) => !teams.find((t) => t.id === h.inst.view('tv').teamId).members.includes(i));
  h.inst.onAction(outsider, 'clue', { text: 'فنجان' });
  assert.strictEqual(h.inst.view('tv').phase, 'clue');
  h.inst.onAction(g, 'clue', { text: 'فنجان' }); h.inst.onHostAction('approve');
  h.inst.onAction(outsider, 'guess', { text: 'قهوة' });
  assert.strictEqual(h.st.finished, 0);
});

T('قائد الفريق ثابت طوال الجولة ثم يدور تلقائياً في الجولة التالية (فريق من 3)', () => {
  const ids3 = ['a1', 'a2', 'a3', 'b1', 'b2'];
  const teams3 = [{ id: 't1', members: ['a1', 'a2', 'a3'] }, { id: 't2', members: ['b1', 'b2'] }];
  const h = makeCtx(mod, ids3, { teams: teams3, pick: (l) => [word(l)], random: () => 0 });
  const roundGivers = [];
  for (let r = 1; r <= 3; r++) {
    h.go(r);
    const g = {};
    for (let i = 0; i < 4; i++) {                     // دورتان للفريقين بمهلات التلميح
      const v = h.inst.view('tv');
      if (g[v.teamId]) assert.strictEqual(v.giverId, g[v.teamId], 'تغيّر القائد داخل الجولة'); else g[v.teamId] = v.giverId;
      if (i < 3) h.fire();
    }
    roundGivers.push(g);
  }
  assert.deepStrictEqual(roundGivers.map((g) => g.t1), ['a1', 'a2', 'a3']);
  assert.deepStrictEqual(roundGivers.map((g) => g.t2), ['b1', 'b2', 'b1']);
});

T('بنك الأسئلة: أنواع word/numeric_estimate/convergent من ملف JSON مستقل', () => {
  const bank = require('../games/ilqatha/questions_elqotha.json');
  const types = new Set(bank.items.map((i) => i.type));
  assert.deepStrictEqual([...types].sort(), ['convergent', 'numeric_estimate', 'word']);
  assert.strictEqual(mod.rules.words, bank.items);
  const num = bank.items.find((i) => i.type === 'numeric_estimate' && i.answer === 3);
  assert.ok(mod.helpers.isCorrect(num, '3') && mod.helpers.isCorrect(num, '٣') && mod.helpers.isCorrect(num, 'ثلاثة'));
  assert.ok(!mod.helpers.isCorrect(num, '4'));
  const est = bank.items.find((i) => i.answer === 8 && i.tolerance === 1);
  assert.ok(mod.helpers.isCorrect(est, '9') && mod.helpers.isCorrect(est, '7') && !mod.helpers.isCorrect(est, '10'));
  const cv = bank.items.find((i) => i.type === 'convergent' && i.prompt.includes('وجبة'));
  assert.ok(mod.helpers.isCorrect(cv, '2') && mod.helpers.isCorrect(cv, '٤') && !mod.helpers.isCorrect(cv, '7'));
});

T('سؤال رقمي: السؤال علني والإجابة سرّية، والتلميح لا يحوي الإجابة، والتخمين بالأرقام', () => {
  const bank = require('../games/ilqatha/questions_elqotha.json');
  const q = bank.items.find((i) => i.type === 'numeric_estimate' && i.answer === 3 && i.prompt.includes('المغرب'));
  const h = makeCtx(mod, ids, { teams, pick: () => [q], random: () => 0 }); h.go();
  const tv = h.inst.view('tv');
  assert.strictEqual(tv.prompt, q.prompt); assert.strictEqual(tv.word, undefined);
  assert.ok(!JSON.stringify(tv).includes('"answer"'));
  const g = tv.giverId, mate = ids.find((i) => i !== g && teams.find((t) => t.id === tv.teamId).members.includes(i));
  h.inst.onAction(g, 'clue', { text: 'ثلاثة' });
  assert.strictEqual(h.inst.view('tv').phase, 'clue');                       // الإجابة بحروفها مرفوضة
  h.inst.onAction(g, 'clue', { text: 'فرد' });
  h.inst.onHostAction('approve');
  h.inst.onAction(mate, 'guess', { text: '٣' });
  assert.strictEqual(h.st.finished, 1); assert.strictEqual(h.inst.view('tv').result.success, true);
});

T('الكلمات السرية بس تنلعب، وما يطلع للباقين إلا التلميحات والتخمينات', () => {
  let got; const h = makeCtx(mod, ids, { teams, pick: (l) => { got = l; return [word(l)]; }, random: () => 0 }); h.go();
  assert.ok(got.length >= 250 && got.every((x) => x.type === 'word' && !x.prompt));
  const v = h.inst.view('tv'); assert.strictEqual(v.prompt, null); assert.ok(!('word' in v) && !('appeal' in v));
});
T('مرادفات وغلطات الكتابة تنقبل، والكلمة الثانية لا', () => {
  const w = (x) => mod.rules.words.find((i) => i.word === x), ok = (x, g) => mod.helpers.isCorrect(w(x), g);
  for (const [x, g] of [['شاي', 'شاهي'], ['شاي', 'الشاهي'], ['سيارة', 'سيارات'], ['نظارة', 'نضارة'], ['مستشفى', 'مستشفا'], ['صحراء', 'الصحرا'], ['آيسكريم', 'آيس كريم'], ['ثلاجة', 'ثلاجه'], ['برتقال', 'برتقاال'], ['تلفزيون', 'تلفزون']]) assert.ok(ok(x, g), x + ' ' + g);
  for (const [x, g] of [['طائرة', 'سيارة'], ['مطار', 'مطر'], ['نظارة', 'نظافة'], ['شاي', 'قهوة'], ['كتاب', 'كاتب'], ['مدرسة', 'مدرس']]) assert.ok(!ok(x, g), x + ' ' + g);
  for (const a of mod.rules.words.filter((i) => i.type === 'word')) for (const b of mod.rules.words) if (b !== a && b.type === 'word') assert.ok(!mod.helpers.isCorrect(a, b.word), a.word + ' = ' + b.word);
});
T('الكلمة تستمر لين أحد يلقطها، والتخمينات الغلط تبقى قدام الكل', () => {
  const h = setup(), say = 'فنجان هيل دلة صباح مجلس بن سواد رغوة تركي ضيوف مرة كوب'.split(' '), no = 'شاي ماء عصير حليب لبن سكر ملح كعك خبز تمر رز سمك'.split(' ');
  const turn = (c, g) => { const v = h.inst.view('tv'), m = v.guesserIds[0]; h.inst.onAction(v.giverId, 'clue', { text: c }); h.inst.onHostAction('approve'); h.inst.onAction(m, 'guess', { text: g }); };
  say.forEach((c, i) => turn(c, no[i])); let v = h.inst.view('tv'); assert.strictEqual(h.st.finished, 0); assert.strictEqual(v.turn, 13); assert.strictEqual(v.wrongGuesses.length, 12);
  h.inst.onAction(v.giverId, 'clue', { text: 'محمصة' }); h.inst.onHostAction('approve'); h.inst.onAction(v.guesserIds[0], 'guess', { text: 'شاي' }); assert.strictEqual(h.inst.view('tv').guessLockedBy, null, 'المكررة ما تضيع الدور');
  h.inst.onAction(v.guesserIds[0], 'guess', { text: 'قهوة' }); assert.strictEqual(h.st.finished, 1); assert.strictEqual(h.st.awards[v.guesserIds[0]], 1);
});
T('الهوست يحسب التخمين صح للفريق اللي قاله، لين ينزل تلميح جديد', () => {
  const h = setup(), v = h.inst.view('tv'), m = v.guesserIds[0]; h.inst.onAction(v.giverId, 'clue', { text: 'فنجان' }); h.inst.onHostAction('approve'); h.inst.onAction(m, 'guess', { text: 'كهوة' });
  assert.notStrictEqual(h.inst.view('tv').teamId, v.teamId); assert.strictEqual(h.inst.view('host').appeal.text, 'كهوة'); h.inst.onHostAction('count');
  assert.strictEqual(h.st.finished, 1); assert.strictEqual(h.st.awards[m], 3); assert.strictEqual(h.st.awards[v.giverId], 3); assert.strictEqual(h.inst.view('tv').result.teamId, v.teamId); assert.strictEqual(h.st.stats[m].wrong.sum, 0);
  const g = setup(), a = g.inst.view('tv'); g.inst.onAction(a.giverId, 'clue', { text: 'فنجان' }); g.inst.onHostAction('approve'); g.inst.onAction(a.guesserIds[0], 'guess', { text: 'شاي' }); const b = g.inst.view('tv'); g.inst.onAction(b.giverId, 'clue', { text: 'هيل' }); g.inst.onHostAction('approve'); g.inst.onHostAction('count'); assert.strictEqual(g.st.finished, 0);
});

let pass = 0, failed = 0;
for (const [n, f] of tests) { try { f(); pass++; console.log('  ✓', n); } catch (e) { failed++; console.log('  ✗', n, '\n     ', e.message); } }
console.log(`\n${failed ? '❌' : '✅'} اختبارات إلقطها: ${pass}/${tests.length}`);
process.exit(failed ? 1 : 0);

