/* إلقطها: كل جولة يبدا فريق غير، والتلميح يدور بعدل */
const assert = require('assert');
const { makeCtx } = require('./harness');
const mod = require('../games/ilqatha/ilqatha.game');
const word = (l) => l.find((x) => x.word === 'قهوة');
const tests = []; const T = (n, f) => tests.push([n, f]);
const mk = (n, size, start = 0) => {
  const teams = Array.from({ length: n }, (_, t) => ({ id: 't' + (t + 1), members: Array.from({ length: size }, (_, i) => `t${t + 1}_${i}`) }));
  return makeCtx(mod, teams.flatMap((t) => t.members), { teams, pick: (l) => [word(l)], random: () => start });
};
const v = (h) => h.inst.view('tv');
/** جولة تخلص من أول دور: تلميح ثم موافقة ثم تخمين صح */
const win = (h) => { const x = v(h), g = x.giverId, m = h.ctx.participants().find((p) => p !== g && p.startsWith(x.teamId + '_')); h.inst.onAction(g, 'clue', { text: 'فنجان' }); h.inst.onHostAction('approve'); h.inst.onAction(m, 'guess', { text: 'قهوة' }); assert.strictEqual(h.inst.view('tv').stage, 'reveal'); };

for (const n of [2, 3, 4]) T(`${n} فرق: ما يبدا نفس الفريق جولتين ورا بعض، والكل يبدا بالدور`, () => {
  for (const start of [0, 0.99]) {
    const h = mk(n, 2, start), s = [];
    for (let r = 1; r <= n * 2; r++) { h.go(r); s.push(v(h).teamId); win(h); }
    s.forEach((t, i) => { if (i) assert.notStrictEqual(t, s[i - 1]); if (i >= n) assert.strictEqual(t, s[i - n]); });
    assert.strictEqual(new Set(s).size, n);
  }
});
T('فريقين من لاعبين: كل اللاعبين يجيهم دور التلميح حتى لو الجولات خلصت من أول دور', () => {
  const h = mk(2, 2), g = []; for (let r = 1; r <= 4; r++) { h.go(r); g.push(v(h).giverId); win(h); }
  assert.strictEqual(new Set(g).size, 4, g.join());
});
T('لو الفريق المجدول منقطع يبدا غيره، والجولة اللي بعدها يبدا فريق ثالث', () => {
  const h = mk(3, 2); h.go(1); assert.strictEqual(v(h).teamId, 't1'); win(h);
  h.off('t2_0'); h.off('t2_1'); h.go(2); assert.strictEqual(v(h).teamId, 't3'); win(h);
  h.go(3); assert.strictEqual(v(h).teamId, 't1');
});
T('لعبة جديدة في نفس الغرفة تكمل الدور', () => {
  const a = mk(2, 2); a.go(1); const b = mk(2, 2); b.ctx.memory.lastStarter = a.ctx.memory.lastStarter; b.go(1);
  assert.notStrictEqual(v(a).teamId, v(b).teamId);
});

let pass = 0, failed = 0;
for (const [n, f] of tests) { try { f(); pass++; console.log('  ✓', n); } catch (e) { failed++; console.log('  ✗', n, '\n     ', e.stack.split('\n').slice(0, 4).join(' | ')); } }
console.log(`\n${failed ? '❌' : '✅'} اختبارات تبديل الفريق البادئ: ${pass}/${tests.length}`);
process.exit(failed ? 1 : 0);
