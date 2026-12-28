/* اختبارات «جرّهم»: الأدوار، شاشة التحديد، محاولتان ثم نائب بلا تصويت، البطاقات، النقاش 120 ث، الفوز، العقوبات الأربع، سرّية الأدوار */
const assert = require('assert');
const { makeCtx } = require('./harness');
const mod = require('../games/jurhum/jurhum.game');
const rules = mod.rules;
const ids = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9', 'p10'];
const DEF = { deck: rules.deck, penalties: rules.penalties };
const tests = [];
const T = (n, f) => tests.push([n, f]);
let seed = 1; const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

function wrap(h, list) {
  h.ids = list;
  h.v = () => h.inst.view('tv');
  h.me = (pid) => h.inst.view('player', pid).me;
  h.role = (r) => list.filter((id) => h.me(id).role === r);
  h.act = (pid, t, d) => h.inst.onAction(pid, t, d || {});
  h.stage = () => h.v().stage;
  h.pres = () => h.v().presidentId;
  h.settle = () => { for (let i = 0; i < 6 && ['announce', 'rejected'].includes(h.stage()); i++) h.fire(); };   // يتجاوز شاشات التحديد/«مرفوضة»
  h.next = (n) => { h.go(n); h.settle(); };
  return h;
}
function mk(n = 5, o = {}) {
  seed = o.seed || 7;
  rules.deck = o.deck || DEF.deck; rules.penalties = o.penalties || DEF.penalties;     // تبقى سارية طوال الاختبار
  const list = ids.slice(0, n);
  const h = wrap(makeCtx(mod, list, { random: rng }), list);
  h.go(1);
  return h;
}
const ALL_C = { citizen: 30, criminal: 0 }, ALL_X = { citizen: 0, criminal: 30 };

/** حكومة مقبولة كاملة من مرحلة الترشيح: ترشيح → الجميع يوافق → حذف → حذف */
function government(h, o = {}) {
  h.settle();
  assert.strictEqual(h.stage(), 'nominate');
  const P = h.pres();
  const a = o.assistant || h.me(P).nominees[0];
  h.act(P, 'nominate', { id: a });
  assert.strictEqual(h.stage(), 'vote');
  for (const id of h.v().alive) if (h.me(id).canVote) h.act(id, 'vote', { accept: true });
  assert.strictEqual(h.stage(), 'discard1');
  h.act(P, 'discard', { index: o.d1 || 0 });
  assert.strictEqual(h.stage(), 'discard2');
  h.act(a, 'discard', { index: o.d2 || 0 });
  return { P, a };
}
const rejectAll = (h) => h.ids.filter((x) => h.me(x).canVote).forEach((id) => h.act(id, 'vote', { accept: false }));

T('عدد المجرمين دايم 2 مهما كان عدد اللاعبين', () => {
  const f = mod.helpers.criminalCountFor;
  const exp = { 3: 2, 4: 2, 5: 2, 6: 2, 7: 2, 8: 2, 9: 2, 10: 2, 12: 2, 16: 2 };
  for (const [n, k] of Object.entries(exp)) { assert.strictEqual(f(+n), k, 'n=' + n); assert.ok(f(+n) < +n); }
  assert.strictEqual(f(2), 1);
});

T('الأدوار تُوزَّع فعلياً بالعدد الصحيح (5/6/8/9/10)', () => {
  for (const [n, k] of [[5, 2], [6, 2], [8, 2], [9, 2], [10, 2]]) {
    const h = mk(n);
    assert.strictEqual(h.role('criminal').length, k, 'n=' + n);
    assert.strictEqual(h.role('citizen').length, n - k);
  }
});

T('اللاعب الذي خرج قبل بدء الجولة الأولى لا يُحسب ولا يُوزَّع له دور (إعادة حساب العدد)', () => {
  seed = 3;
  const list = ids.slice(0, 7);
  const h = wrap(makeCtx(mod, list, { random: rng }), list);
  h.off('p7'); h.off('p6');                                  // 7 → 5 متصلين: يبقون مجرمين اثنين
  h.go(1);
  const v = h.v();
  assert.strictEqual(v.roster.length, 5);
  assert.ok(!v.roster.includes('p7') && !v.roster.includes('p6'));
  assert.strictEqual(v.roster.filter((id) => h.me(id).role === 'criminal').length, 2);
});

T('سرّية الأدوار والبطاقات: لا تظهر في واجهة الشاشة/الهوست ولا لغير صاحبها', () => {
  const h = mk(6); h.settle();
  for (const role of ['tv', 'host']) assert.ok(!h.inst.view(role).me);
  const P = h.pres(); const a = h.me(P).nominees[0];
  h.act(P, 'nominate', { id: a });
  for (const id of h.v().alive) if (h.me(id).canVote) h.act(id, 'vote', { accept: true });
  assert.strictEqual(h.me(P).hand.length, 3);
  assert.ok(h.ids.filter((i) => i !== P).every((i) => !h.me(i).hand));
  for (const role of ['tv', 'host']) { const j = JSON.stringify(h.inst.view(role)); assert.ok(!j.includes('"hand"') && !j.includes('"criminals"') && !/"role"/.test(j)); }
});

T('شاشة منتصف: «الآن تحديد الرئيس ونائبه» أولاً ثم الترشيح', () => {
  const h = mk(5);
  assert.strictEqual(h.stage(), 'announce');
  assert.strictEqual(h.v().phaseLabel, 'الآن تحديد الرئيس ونائبه');
  assert.strictEqual(h.v().announceKind, 'select');
  h.act(h.pres(), 'nominate', { id: 'p1' });                                  // أثناء الشاشة: يُتجاهل
  assert.strictEqual(h.stage(), 'announce');
  h.fire(); assert.strictEqual(h.stage(), 'nominate');
});

T('المحاولة 1: الرئيس والنائب لا يصوّتان؛ الرفض ← «مرفوضة» ← «جاري تحديد رئيس جديد ونائبه» ← رئيس جديد', () => {
  const h = mk(7); h.settle();
  const P = h.pres(); const a = h.me(P).nominees[0];
  h.act(P, 'nominate', { id: a });
  assert.strictEqual(h.me(P).canVote, false); assert.strictEqual(h.me(a).canVote, false);
  assert.strictEqual(h.v().assistantId, a);                                   // الحكومة ظاهرة للجميع
  const voters = h.ids.filter((i) => h.me(i).canVote);
  assert.strictEqual(voters.length, 5);
  voters.forEach((id, i) => h.act(id, 'vote', { accept: i < 2 }));            // 2 قبول / 3 رفض
  assert.strictEqual(h.stage(), 'rejected');
  assert.strictEqual(h.v().phaseLabel, 'مرفوضة');
  assert.deepStrictEqual(h.v().rejectedGov, { presidentId: P, assistantId: a });
  h.fire();
  assert.strictEqual(h.stage(), 'announce'); assert.strictEqual(h.v().announceKind, 'reselect');
  assert.strictEqual(h.v().phaseLabel, 'جاري تحديد رئيس جديد ونائبه');
  h.fire();
  assert.strictEqual(h.stage(), 'nominate'); assert.notStrictEqual(h.pres(), P);
  assert.strictEqual(h.v().rejections, 1); assert.strictEqual(h.v().attempt, 2);
});

T('المحاولة 2: القائمة كاملة بلا منع (تشمل نائب المحاولة المرفوضة)', () => {
  const h = mk(6); h.settle();
  const P1 = h.pres(); const a1 = h.me(P1).nominees[0];
  h.act(P1, 'nominate', { id: a1 }); rejectAll(h); h.settle();
  const P2 = h.pres();
  assert.deepStrictEqual([...h.me(P2).nominees].sort(), h.ids.filter((x) => x !== P2).sort());
  assert.ok(h.me(P2).nominees.includes(a1));
  h.act(P2, 'nominate', { id: a1 });                                          // مسموح
  assert.strictEqual(h.stage(), 'vote'); assert.strictEqual(h.v().assistantId, a1);
});

T('بعد الرفض الثاني: الرئيس الجديد يختار نائبه فتبدأ البطاقات بلا تصويت', () => {
  const h = mk(7); h.settle();
  const seen = [];
  for (let i = 0; i < 2; i++) {
    const P = h.pres(); seen.push(P);
    h.act(P, 'nominate', { id: h.me(P).nominees[0] }); rejectAll(h); h.settle();
  }
  assert.strictEqual(h.v().rejections, 2);
  assert.strictEqual(h.v().forceNext, true);
  assert.strictEqual(new Set(seen).size, 2);
  const P3 = h.pres(); assert.ok(!seen.includes(P3));
  assert.deepStrictEqual([...h.me(P3).nominees].sort(), h.ids.filter((x) => x !== P3).sort());
  h.act(P3, 'nominate', { id: h.me(P3).nominees[0] });
  assert.strictEqual(h.stage(), 'discard1', 'بلا تصويت أو اعتراض');
  assert.strictEqual(h.v().lastVote.forced, true);
});

T('منع النائب السابق في المحاولة الأولى للدورة الجديدة فقط، ثم يُسمح له بعدها', () => {
  const h = mk(6, { deck: ALL_C });
  const { a: d1 } = government(h);
  h.next(2);
  const P2 = h.pres();
  if (P2 !== d1) assert.ok(!h.me(P2).nominees.includes(d1), 'النائب السابق ظهر في المحاولة الأولى');
  const a2 = h.me(P2).nominees[0];
  h.act(P2, 'nominate', { id: a2 }); rejectAll(h); h.settle();                // محاولة ثانية: بلا منع
  const P2b = h.pres();
  if (P2b !== d1) assert.ok(h.me(P2b).nominees.includes(d1), 'القائمة الكاملة تشمل النائب السابق');
  h.act(P2b, 'nominate', { id: h.me(P2b).nominees[0] });
  for (const id of h.v().alive) if (h.me(id).canVote) h.act(id, 'vote', { accept: true });
  const d2 = h.v().assistantId;
  h.act(h.pres(), 'discard', { index: 0 }); h.act(d2, 'discard', { index: 0 });
  h.next(3);                                                                  // الدورة التي تليها: يُمنع d2 فقط، وd1 مسموح
  const P3 = h.pres();
  if (P3 !== d2) assert.ok(!h.me(P3).nominees.includes(d2));
  if (P3 !== d1) assert.ok(h.me(P3).nominees.includes(d1) || d1 === d2, 'النائب السابق للدورة الماضية يُسمح له');
});

T('تعادل الأصوات = قبول فوري، وانتهاء مهلة التصويت بلا أصوات = قبول', () => {
  const h = mk(6); h.settle();
  const P = h.pres(); h.act(P, 'nominate', { id: h.me(P).nominees[0] });
  const voters = h.ids.filter((i) => h.me(i).canVote);
  assert.strictEqual(voters.length, 4);
  voters.forEach((id, i) => h.act(id, 'vote', { accept: i < 2 }));            // 2-2
  assert.strictEqual(h.stage(), 'discard1'); assert.strictEqual(h.v().lastVote.tieAccept, true);
  const h2 = mk(5); h2.settle();
  h2.act(h2.pres(), 'nominate', { id: h2.me(h2.pres()).nominees[0] }); h2.fire();
  assert.strictEqual(h2.stage(), 'discard1');
});

T('سحب البطاقات: 3 للرئيس ← 2 للنائب ← الأخيرة تُعلن؛ ثم نقاش 120 ث وصوت انتهاء الوقت', () => {
  const h = mk(5, { deck: { citizen: 5, criminal: 5 } }); h.settle();
  const P = h.pres(); const a = h.me(P).nominees[0];
  h.act(P, 'nominate', { id: a });
  h.ids.filter((i) => h.me(i).canVote).forEach((id) => h.act(id, 'vote', { accept: true }));
  const hand1 = h.me(P).hand.slice();
  h.act(a, 'discard', { index: 0 });                                          // ليس دور النائب بعد
  assert.strictEqual(h.stage(), 'discard1');
  h.act(P, 'discard', { index: 7 });                                          // فهرس غير صالح
  assert.strictEqual(h.stage(), 'discard1');
  h.act(P, 'discard', { index: 1 });
  assert.deepStrictEqual(h.me(a).hand, [hand1[0], hand1[2]]);
  h.act(a, 'discard', { index: 1 });
  assert.strictEqual(h.stage(), 'reveal');
  const v = h.v();
  assert.strictEqual(v.result.enacted, hand1[0]);
  assert.strictEqual(v.result.board.citizen + v.result.board.criminal, 1);
  assert.strictEqual(v.discussion.total, 120000); assert.strictEqual(v.discussion.done, false);
  assert.strictEqual(v.discussion.endsAt - h.st.now, 120000);
  assert.ok(h.st.cues.some(([n]) => n === (hand1[0] === 'citizen' ? 'correct' : 'reveal')));
  h.fire();                                                                    // انتهى النقاش
  assert.strictEqual(h.v().discussion.done, true);
  assert.ok(h.st.cues.some(([n]) => n === 'timeup'), 'صوت انتهاء الوقت');
  assert.strictEqual(h.st.finished, 1);                                        // الهوست هو من يبدأ الجولة التالية (لا تقدّم تلقائي)
});

T('انتهاء مهلة الحذف: حذف عشوائي صالح للرئيس والنائب', () => {
  const h = mk(5); h.settle();
  const P = h.pres(); h.act(P, 'nominate', { id: h.me(P).nominees[0] });
  h.ids.filter((i) => h.me(i).canVote).forEach((id) => h.act(id, 'vote', { accept: true }));
  h.fire(); assert.strictEqual(h.stage(), 'discard2');
  h.fire(); assert.strictEqual(h.stage(), 'reveal');
});

T('الفوز بـ5 بطاقات مواطنين: نهاية مبكرة بلا نقاش، ونقاط الفريق الفائز', () => {
  const h = mk(5, { deck: ALL_C });
  for (let r = 1; r <= 5; r++) {
    government(h);
    assert.strictEqual(h.v().result.board.citizen, r);
    if (r < 5) { assert.ok(!h.v().result.over); h.next(r + 1); }
  }
  const over = h.v().result.over;
  assert.strictEqual(over.winner, 'citizens'); assert.strictEqual(over.how, 'cards');
  assert.strictEqual(h.v().discussion, null);
  assert.strictEqual(h.st.totalRounds, 5);
  for (const id of h.role('citizen')) assert.ok(h.st.awards[id] >= 3);
  assert.strictEqual(over.roles.length, 5);
});

T('الفوز بـ5 بطاقات مجرمين', () => {
  const h = mk(5, { deck: ALL_X, penalties: [{ id: 'skip', weight: 1 }] });
  for (let r = 1; r <= 5; r++) { government(h); if (r < 5) h.next(r + 1); }
  assert.strictEqual(h.v().result.over.winner, 'criminals');
});

T('بطاقة المجرم تُنشئ عقوبة تُنفَّذ بداية الدور التالي بواسطة الرئيس الجديد (لا عقوبة بعد بطاقة مواطن)', () => {
  const h = mk(6, { deck: ALL_X, penalties: [{ id: 'kill', weight: 1 }] });
  const { P: P1 } = government(h);
  assert.strictEqual(h.v().pendingPenalty, true);
  h.go(2);
  assert.strictEqual(h.stage(), 'pen_kill');
  assert.notStrictEqual(h.pres(), P1);
  const hc = mk(6, { deck: ALL_C }); government(hc); assert.strictEqual(hc.v().pendingPenalty, false);
  hc.go(2); assert.strictEqual(hc.stage(), 'announce');
});

T('عقوبة القتل: الرئيس يحدد الضحية (ليس نفسه) ويخرج من التصويت', () => {
  const h = mk(6, { deck: ALL_X, penalties: [{ id: 'kill', weight: 1 }] });
  government(h); h.go(2);
  const P = h.pres();
  h.act(P, 'kill', { id: P });
  assert.strictEqual(h.stage(), 'pen_kill');
  const victim = h.ids.find((i) => i !== P && h.role('citizen').includes(i));
  h.act(h.ids.find((i) => i !== P), 'kill', { id: victim });                  // غير الرئيس: يُتجاهل
  assert.strictEqual(h.stage(), 'pen_kill');
  h.act(P, 'kill', { id: victim });
  assert.strictEqual(h.stage(), 'announce'); h.settle();
  assert.ok(!h.v().alive.includes(victim));
  assert.strictEqual(h.me(victim).alive, false);
  assert.ok(!h.me(P).nominees.includes(victim));
  assert.strictEqual(h.v().penalty.type, 'kill');
});

T('قتل آخر مجرم = فوز المواطنين بالإقصاء', () => {
  for (let sd = 1; sd < 40; sd++) {
    const h = mk(5, { seed: sd, deck: ALL_X, penalties: [{ id: 'kill', weight: 1 }] });
    government(h); h.go(2);
    const P = h.pres(); const [c1, c2] = h.role('criminal');
    if (c1 === P || c2 === P) continue;
    h.act(P, 'kill', { id: c1 });
    assert.notStrictEqual(h.stage(), 'reveal', 'باقي مجرم ثاني: اللعبة مكملة');
    government(h); if (h.v().result.over) continue;
    h.go(3); if (h.pres() === c2) continue;
    h.act(h.pres(), 'kill', { id: c2 });
    assert.strictEqual(h.stage(), 'reveal');
    const o = h.v().result.over; assert.strictEqual(o.winner, 'citizens'); assert.strictEqual(o.how, 'eliminated');
    assert.strictEqual(h.v().result.enacted, null);
    return;
  }
  assert.fail('لم يوجد بذر مناسب');
});

T('عقوبة التخطي: يُتخطّى الرئيس الجديد فوراً', () => {
  const h = mk(6, { deck: ALL_X, penalties: [{ id: 'skip', weight: 1 }] });
  const { P: P1 } = government(h);
  const order = h.v().roster; const i1 = order.indexOf(P1);
  h.go(2);
  assert.strictEqual(h.stage(), 'announce'); h.settle();
  assert.strictEqual(h.v().penalty.type, 'skip');
  assert.strictEqual(h.pres(), order[(i1 + 2) % order.length]);
  assert.strictEqual(h.v().penalty.skipped, order[(i1 + 1) % order.length]);
});

T('عقوبة الكشف: يرى المُشاهِد الصفة سرّاً ويُعلن الاسمان فقط', () => {
  const h = mk(6, { deck: ALL_X, penalties: [{ id: 'peek', weight: 1 }] });
  government(h); h.go(2);
  const P = h.pres(); assert.strictEqual(h.stage(), 'pen_peek');
  const [viewer, target] = h.ids.filter((i) => i !== P).slice(0, 2);
  h.act(P, 'peek', { viewer, target: viewer });                                // نفس اللاعب: مرفوض
  assert.strictEqual(h.stage(), 'pen_peek');
  h.act(P, 'peek', { viewer, target });
  assert.strictEqual(h.stage(), 'announce');
  const pub = JSON.stringify(h.inst.view('tv'));
  assert.ok(pub.includes('"viewer":"' + viewer + '"') && pub.includes('"target":"' + target + '"'));
  assert.ok(!/"role"/.test(JSON.stringify({ p: h.v().penalty, l: h.v().revealedCards })));
  assert.strictEqual(h.me(viewer).seen[0].role, h.me(target).role);
  assert.ok(h.st.notes.some(([p]) => p === viewer));
  assert.deepStrictEqual(h.ids.filter((i) => i !== viewer && h.me(i).seen.length), []);
});

function toExpel(h) {
  government(h); h.go(2);
  const P = h.pres(); assert.strictEqual(h.stage(), 'pen_expel');
  const target = h.ids.find((i) => i !== P && h.role('citizen').includes(i));
  h.act(P, 'expel', { id: target });
  assert.strictEqual(h.stage(), 'expel_vote');
  return { P, target };
}
const EXPEL = { deck: ALL_X, penalties: [{ id: 'expel', weight: 1 }] };

T('تصويت الطرد: زر «اكشف البطاقة» للهوست فقط لمدة 10 ثوانٍ، وتظهر البطاقة في الجوالات والشاشة', () => {
  const h = mk(6, EXPEL); const { P, target } = toExpel(h);
  assert.strictEqual(h.inst.view('host').hostCanReveal, true);
  assert.strictEqual(h.inst.view('tv').hostCanReveal, undefined);
  assert.ok(h.ids.every((i) => !('canRevealCard' in h.me(i))));
  h.act(P, 'revealCard');                                                     // الرئيس لا يملك الزر
  h.act(h.ids.find((i) => i !== P), 'revealCard');
  assert.deepStrictEqual(h.v().revealedCards, []);
  h.st.now += 10001;
  h.inst.onHostAction('revealCard');                                          // بعد 10 ث: مرفوض
  assert.deepStrictEqual(h.v().revealedCards, []);
  assert.strictEqual(h.inst.view('host').hostCanReveal, false);

  const h2 = mk(6, EXPEL); const x = toExpel(h2);
  h2.st.now += 9000;
  h2.inst.onHostAction('revealCard');
  assert.deepStrictEqual(h2.inst.view('tv').revealedCards, [{ id: x.target, role: 'citizen' }]);
  assert.strictEqual(h2.inst.view('player', h2.ids.find((i) => i !== x.P)).revealedCards.length, 1);
  assert.strictEqual(h2.inst.view('host').hostCanReveal, false);              // مرة واحدة فقط
});

T('تصويت الطرد: الأغلبية تطرد، والتعادل لا يطرد، والمستهدف لا يصوّت', () => {
  const h = mk(6, EXPEL); const { target } = toExpel(h);
  assert.strictEqual(h.me(target).canExpelVote, false);
  const voters = h.ids.filter((i) => h.me(i).canExpelVote);
  assert.strictEqual(voters.length, 5);
  voters.forEach((id, i) => h.act(id, 'expelVote', { yes: i < 3 }));           // 3 مقابل 2
  assert.strictEqual(h.stage(), 'announce');
  assert.ok(!h.v().alive.includes(target)); assert.strictEqual(h.v().penalty.expelled, true);

  const h2 = mk(7, EXPEL); const y = toExpel(h2);
  const vs = h2.ids.filter((i) => h2.me(i).canExpelVote); assert.strictEqual(vs.length, 6);
  vs.forEach((id, i) => h2.act(id, 'expelVote', { yes: i < 3 }));              // 3-3
  assert.ok(h2.v().alive.includes(y.target)); assert.strictEqual(h2.v().penalty.expelled, false);
});

T('انقطاع الرئيس يحسم المراحل تلقائياً', () => {
  const h = mk(6); h.settle(); const P = h.pres();
  h.off(P);
  assert.strictEqual(h.stage(), 'vote');
});

let pass = 0, failed = 0;
for (const [n, f] of tests) { try { f(); pass++; console.log('  ✓', n); } catch (e) { failed++; console.log('  ✗', n, '\n     ', e.stack.split('\n').slice(0, 3).join(' | ')); } }
console.log(`\n${failed ? '❌' : '✅'} اختبارات جرّهم: ${pass}/${tests.length}`);
process.exit(failed ? 1 : 0);
