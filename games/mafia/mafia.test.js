/* node games/mafia/mafia.test.js — يحتاج مجلد test الأصلي */
const assert = require('assert');
const { makeCtx } = require('../../test/harness');
const mod = require('./mafia.game'), R = mod.rules, { ROLES } = require('./mafia.client');
const tests = []; const T = (n, f) => tests.push([n, f]);
/** يبني لعبة بأدوار محددة: { a: 'mafia', b: 'doctor' ... } */
function mk(want, opts = {}) {
  const ids = Object.keys(want), h = makeCtx(mod, ids, { random: () => 0.999 });                 // 0.999 = الخلط ما يغير الترتيب
  h.go(1);
  const host = (t, d = {}) => h.inst.onHostAction(t, d), v = (p) => h.inst.view(p === 'host' ? 'host' : p ? 'player' : 'tv', p), act = (p, t, id) => h.inst.onAction(p, t, { id });
  host('mafia', { n: Object.values(want).filter((r) => ROLES.find((x) => x.id === r).team === 'mafia').length });
  const on = v().setup.on, need = Object.values(want).filter((r) => r !== 'mafia' && r !== 'citizen');
  [...on].filter((r) => !need.includes(r)).forEach((id) => host('role', { id })); need.filter((r) => !on.includes(r)).forEach((id) => host('role', { id }));
  if (opts.reveal !== false) host('reveal', { on: true });
  assert.strictEqual(v().setup.error, null, v().setup.error); host('deal');
  // نوزع الأدوار المطلوبة بتبديل الأسماء: نطلع مين أخذ كل دور
  const got = Object.fromEntries(ids.map((p) => [p, v(p).me.role])), who = {}, left = new Set(ids);
  for (const k of ids) { const p = [...left].find((x) => got[x] === want[k]); who[k] = p; left.delete(p); }
  const back = Object.fromEntries(Object.entries(who).map(([k, p]) => [p, k]));
  const g = { h, host, st: h.st, tv: () => v(), v: (k) => v(who[k]), hv: () => v('host'), id: who, key: (p) => back[p], next: () => h.inst.forceEnd(), power: (k, t) => act(who[k], 'power', who[t] || t), kill: (k, t) => act(who[k], 'kill', who[t]), vote: (k, t) => act(who[k], 'vote', who[t] || t), do: (k, t, x) => act(who[k], t, who[x] || x), say: (k, text) => h.inst.onAction(who[k], 'chat', { text }), stat: (k, s) => ((h.st.stats[who[k]] || {})[s] || { sum: 0 }).sum, alive: () => v().alive.map((p) => back[p]).sort().join('') };
  g.next(); assert.strictEqual(v().stage, 'night'); return g;
}
const base = { a: 'mafia', b: 'doctor', c: 'shayeb', d: 'citizen', e: 'citizen', f: 'citizen' };

T('التجهيز: العدد المقترح، والحدود، والباقي مواطنين', () => {
  const h = makeCtx(mod, ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']); h.go(1); const s = () => h.inst.view('host').setup, host = (t, d) => h.inst.onHostAction(t, d);
  assert.strictEqual(s().mafia, 2); assert.strictEqual(s().citizens, 4); host('mafia', { n: 9 }); assert.strictEqual(s().mafia, 3); host('mafia', { n: 1 });
  ['zaeem', 'khayyat'].forEach((id) => host('role', { id })); assert.ok(/شخصيات المافيا/.test(s().error)); host('deal'); assert.strictEqual(h.inst.view('tv').stage, 'setup'); host('mafia', { n: 2 }); assert.strictEqual(s().error, null); assert.strictEqual(s().plain, 0);
  ['sniper', 'guard', 'mayor', 'lives', 'thar'].forEach((id) => host('role', { id })); assert.ok(/أكثر من اللاعبين/.test(s().error)); host('role', { id: 'citizen' }); assert.ok(!s().on.includes('citizen'));
});
T('الأسرار: كل واحد يشوف دوره بس، والمافيا يعرفون بعض', () => {
  const g = mk({ a: 'mafia', b: 'zaeem', c: 'doctor', d: 'shayeb', e: 'citizen', f: 'citizen' }); g.say('a', 'نطلع ناصر؟');
  assert.deepStrictEqual(g.v('a').me.mates.map((m) => [g.key(m.id), m.role]), [['b', 'zaeem']]); assert.ok(!g.v('e').me.mates); assert.strictEqual(g.v('b').me.chat.length, 1);
  for (const x of [g.tv(), g.v('e'), g.v('c'), g.hv()]) { const j = JSON.stringify(x); assert.ok(!j.includes('نطلع ناصر')); assert.ok(!('roles' in x) && !('chat' in (x.me || {}))); }
  g.say('e', 'أنا هنا'); assert.strictEqual(g.v('a').me.chat.length, 1); g.host('peek', { on: true }); assert.ok(g.hv().roles && g.hv().chat.length === 1); assert.ok(!g.tv().roles);
});
T('الليل: القتل، والدكتور ينقذ وما يكررها، والشايب يعرف', () => {
  const g = mk(base); g.kill('a', 'b'); assert.ok(!g.v('a').me.kill.ids.includes(g.id.a)); g.power('b', 'd'); g.kill('a', 'd'); g.power('c', 'a'); g.next();
  assert.strictEqual(g.tv().stage, 'dawn'); assert.ok(g.tv().dawn.failed); assert.strictEqual(g.stat('b', 'saved'), 1); assert.deepStrictEqual(g.st.awards, {}, 'ما فيه نقاط تكشف الدكتور قبل النهاية'); assert.ok(/مافيا!/.test(g.v('c').me.notes[0].text)); assert.strictEqual(g.v('d').me.notes.length, 0);
  g.next(); g.next(); g.next(); assert.strictEqual(g.tv().stage, 'reveal'); g.h.go(2); assert.ok(!g.v('b').me.power.ids.includes(g.id.d)); g.kill('a', 'd'); g.power('b', 'd'); g.next(); assert.deepStrictEqual(g.tv().dawn.out, [g.id.d]); assert.strictEqual(g.tv().dead[0].how, 'night'); assert.strictEqual(g.tv().dead[0].role, 'citizen');
});
T('دور اللي يطلع مخفي من الأساس لين تخلص اللعبة، حتى الأهبل', () => {
  const g = mk(base, { reveal: false }); g.kill('a', 'd'); g.next(); assert.strictEqual(g.tv().dead[0].role, null);
  const k = mk({ a: 'mafia', b: 'ahbal', c: 'citizen', d: 'citizen', e: 'citizen', f: 'citizen' }, { reveal: false }); k.next(); k.next(); k.next(); ['a', 'c', 'd', 'e'].forEach((x) => k.vote(x, 'b')); k.next();
  for (const x of [k.tv(), k.v('c'), k.hv()]) { assert.strictEqual(x.verdict.fool, false); assert.strictEqual(x.dead[0].role, null); assert.ok(!JSON.stringify(x.log || []).includes('الأهبل')); }
  assert.strictEqual(k.stat('b', 'fool'), 1);
});
T('الزعيم والمحامي يخدعون الشايب، والقهوجي يعطل', () => {
  const g = mk({ a: 'zaeem', b: 'lawyer', c: 'shayeb', d: 'qahwaji', e: 'citizen', f: 'citizen', g: 'mafia' }); g.power('c', 'a'); g.next(); assert.ok(/مو مافيا/.test(g.v('c').me.notes[0].text));
  g.next(); g.next(); g.next(); g.h.go(2); g.power('b', 'g'); g.power('c', 'g'); g.next(); assert.ok(/مو مافيا/.test(g.v('c').me.notes[1].text));
  g.next(); g.next(); g.next(); g.h.go(3); g.power('b', 'g'); g.power('c', 'g'); g.power('d', 'b'); g.next(); assert.ok(/مافيا!/.test(g.v('c').me.notes[2].text), 'المحامي مقهوي'); assert.ok(/القهوجي/.test(g.v('b').me.notes[0].text));
  const k = mk({ a: 'mafia', b: 'qahwaji', c: 'citizen', d: 'citizen', e: 'citizen' }); k.kill('a', 'c'); k.power('b', 'a'); k.next(); assert.strictEqual(k.tv().dawn.out.length, 0);
});
T('الحارس يفدي، وأبو سبع أرواح ينجو مرة، والقناص يموت من القهر', () => {
  const g = mk({ a: 'mafia', b: 'guard', c: 'lives', d: 'sniper', e: 'citizen', f: 'citizen', g: 'citizen' }); g.kill('a', 'e'); g.power('b', 'e'); g.next(); assert.deepStrictEqual(g.tv().dawn.out.map(g.key), ['b']);
  g.next(); g.next(); g.next(); g.h.go(2); g.kill('a', 'c'); g.power('d', 'f'); g.next(); assert.deepStrictEqual(g.tv().dawn.out.map(g.key).sort(), ['d', 'f']); assert.strictEqual(g.stat('d', 'regret'), 1);
  g.next(); g.next(); g.next(); g.h.go(3); g.kill('a', 'c'); g.next(); assert.deepStrictEqual(g.tv().dawn.out.map(g.key), ['c']);
  const s = mk({ a: 'mafia', b: 'mafia', c: 'sniper', d: 'citizen', e: 'citizen', f: 'citizen' }); s.power('c', 'a'); s.next(); assert.ok(s.alive().includes('c') && !s.alive().includes('a')); s.next(); s.next(); s.next(); s.h.go(2); assert.strictEqual(s.v('c').me.power.kind, 'suspect', 'الطلقة وحدة');
});
T('الخياط والعمدة: المخيط ما يصوت، والعمدة صوته باثنين', () => {
  const g = mk({ a: 'khayyat', b: 'mayor', c: 'citizen', d: 'citizen', e: 'citizen', f: 'citizen' }); g.power('a', 'c'); g.next(); assert.strictEqual(g.tv().muted, g.id.c); g.next(); g.do('c', 'mayor'); assert.strictEqual(g.tv().mayor, null); g.do('b', 'mayor'); assert.strictEqual(g.tv().mayor, g.id.b); g.next();
  g.vote('c', 'a'); assert.strictEqual(g.v('c').me.canVote, false); g.vote('b', 'a'); g.vote('a', 'd'); g.vote('d', 'a'); g.vote('e', 'd'); g.vote('f', 'd'); const x = g.tv().verdict; assert.strictEqual(x, undefined || x); assert.strictEqual(g.tv().stage, 'reveal'); assert.strictEqual(g.tv().verdict.out, null, '3 مقابل 3 تعادل'); assert.ok(g.tv().verdict.tie);
});
T('الأهبل يفوز بالتصويت، وراعي الثار ياخذ معه واحد', () => {
  const g = mk({ a: 'mafia', b: 'ahbal', c: 'thar', d: 'citizen', e: 'citizen', f: 'citizen', g: 'citizen' }); g.next(); g.next(); g.next(); ['a', 'c', 'd', 'e'].forEach((k) => g.vote(k, 'b')); g.next(); assert.strictEqual(g.stat('b', 'fool'), 1); assert.ok(g.tv().verdict.fool && !g.tv().over);
  g.h.go(2); g.next(); g.next(); g.next(); ['a', 'd', 'e', 'f'].forEach((k) => g.vote(k, 'c')); g.next(); assert.strictEqual(g.tv().stage, 'revenge'); assert.ok(g.v('c').me.take); g.do('d', 'take', 'a'); assert.ok(g.alive().includes('a')); g.do('c', 'take', 'a'); assert.strictEqual(g.tv().stage, 'reveal'); assert.strictEqual(g.tv().over.win, 'town'); assert.strictEqual(g.stat('c', 'wonTown'), 1);
  assert.deepStrictEqual(mod.sideWinners({ pids: Object.values(g.id), stat: (p, k) => ((g.st.stats[p] || {})[k] || { sum: 0 }).sum }).map(g.key).sort().join(''), 'bcdefg');
});
T('الفوز: المافيا بالتساوي، والمواطنين بطرد الكل، والذيب آخر واحد', () => {
  const g = mk({ a: 'mafia', b: 'citizen', c: 'citizen', d: 'citizen', e: 'citizen' }); for (let n = 1; !g.tv().over && n < 5; n++) { if (n > 1) g.h.go(n); const t = ['b', 'c', 'd', 'e'].find((k) => g.alive().includes(k)); g.kill('a', t); g.next(); g.next(); if (g.tv().stage === 'day') { g.next(); g.next(); } }
  assert.strictEqual(g.tv().over.win, 'mafia'); assert.strictEqual(g.stat('a', 'wonMafia'), 1); assert.ok(g.st.totalRounds); assert.strictEqual(g.tv().over.roles.length, 5);
  const w = mk({ a: 'mafia', b: 'theeb', c: 'citizen', d: 'citizen', e: 'citizen' }); w.kill('a', 'c'); w.power('b', 'd'); w.next(); assert.strictEqual(w.alive(), 'abe'); w.next(); assert.strictEqual(w.tv().stage, 'day', 'المافيا ما تفوز والذيب حي'); w.next(); w.next(); w.h.go(2); w.kill('a', 'e'); w.power('b', 'a'); w.next(); w.next(); assert.strictEqual(w.tv().over.win, 'solo');
});
T('الليل ينتهي بدري لما الكل يختار والمافيا يتفقون، والمنقطع ما يعطلهم', () => {
  const g = mk({ a: 'mafia', b: 'mafia', c: 'citizen', d: 'citizen', e: 'citizen', f: 'citizen' }); g.kill('a', 'c'); g.kill('b', 'd'); ['c', 'd', 'e'].forEach((k) => g.power(k, 'a')); g.h.off(g.id.f); const t = () => g.st.timers.filter((x) => !x.dead && !x.fired).length; const n = t();
  g.kill('b', 'c'); assert.strictEqual(t(), n + 1); g.h.fire('last'); assert.strictEqual(g.tv().stage, 'dawn'); assert.deepStrictEqual(g.tv().dawn.out.map(g.key), ['c']); assert.strictEqual(g.stat('d', 'hunch'), 1);
});
T('الميت ما يتكلم مع الأحياء ولا يصوت، وله دردشة الأموات', () => { const g = mk(base); g.kill('a', 'd'); g.next(); g.next(); g.next(); g.vote('d', 'a'); assert.ok(!g.tv().progress.some((x) => x.id === g.id.d)); g.say('d', 'المافيا سالم'); assert.strictEqual(g.v('d').me.ghosts.length, 1); assert.ok(!JSON.stringify([g.v('a'), g.tv(), g.v('b')]).includes('المافيا سالم')); });
T('كل شخصية لها وصف وتلميح', () => { assert.strictEqual(new Set(ROLES.map((r) => r.id)).size, ROLES.length); ROLES.forEach((r) => assert.ok(r.name && r.desc.length > 30 && r.hint && ['town', 'mafia', 'solo'].includes(r.team))); assert.ok(R.roles === ROLES); });

let ok = 0; for (const [n, f] of tests) { try { f(); ok++; console.log('  ✓', n); } catch (e) { console.error('  ✗', n, '\n    ', e.stack.split('\n').slice(0, 4).join('\n')); process.exitCode = 1; } }
console.log(`${ok === tests.length ? '✅' : '❌'} مافيا: ${ok}/${tests.length}`);
