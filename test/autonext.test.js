/** الجولة الجاية تبدا لحالها بعد عداد، والهوست يقدر يتخطاه أو يوقفه */
const assert = require('assert');
const { mock } = require('node:test');
const platform = require('../config/platform.config');
const registry = require('../server/registry');
const { Room } = require('../server/room');
registry.load();
mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1e12 });
const F = platform.flow, S = (n) => mock.timers.tick(n * 1000);
let n = 0, total = 0;
const test = (name, fn) => { total += 1; try { fn(); n += 1; console.log('  ✓', name); } catch (e) { console.error('  ✗', name, '\n     ', e.stack.split('\n').slice(0, 3).join('\n')); process.exitCode = 1; } };
const mk = (id = 'kammilha', k = 5) => { const r = new Room('1', platform); for (let i = 0; i < k; i++) r.addPlayer('لاعب' + (i + 1)).online = true; r.startGame(id); const s = r.session; s._startPlay(); return { r, s, h: (t, o) => r.handleHost({ t, ...o }), auto: () => s.envelope('player', [...r.players.keys()][0]).auto }; };

test('تبدا لحالها بعد المدة، والكل يشوف العداد', () => { const g = mk(); g.s.finishRound(); const secs = F.autoAdvanceByGame.kammilha; assert.strictEqual(g.auto().endsAt - Date.now(), secs * 1000); S(secs - 1); assert.strictEqual(g.s.stage, 'reveal'); S(1); assert.strictEqual(g.s.stage, 'intro'); assert.strictEqual(g.s.round, 2); assert.ok(!g.auto()); g.s.dispose(); });
test('الهوست يتخطى، والعداد القديم ما يقفز جولة ثانية', () => { const g = mk(); g.s.finishRound(); S(3); g.h('h:next'); assert.strictEqual(g.s.round, 2); g.s._startPlay(); g.s.finishRound(); S(18); assert.strictEqual(g.s.round, 2); assert.strictEqual(g.s.stage, 'reveal'); g.s.dispose(); });
test('الهوست يوقف العداد ويرجعه', () => { const g = mk(); g.s.finishRound(); g.h('h:hold', { on: true }); assert.deepStrictEqual(g.auto(), { held: true }); S(300); assert.strictEqual(g.s.round, 1); g.h('h:hold', { on: false }); assert.ok(g.auto().endsAt > Date.now()); S(F.autoAdvanceSeconds); assert.strictEqual(g.s.round, 2); g.h('h:hold', { on: true }); assert.ok(!g.auto(), 'ما له داعي برا النتيجة'); g.s.dispose(); });
test('بعد آخر جولة تطلع النتيجة النهائية، وتوقف هناك', () => { const g = mk(); g.s.round = g.s.totalRounds; g.s.finishRound(); S(30); assert.strictEqual(g.s.stage, 'final'); S(600); assert.strictEqual(g.r.session.stage, 'final'); g.s.dispose(); });
test('ناقصين لاعبين: يوقف وينتظر الهوست', () => { const g = mk('jurhum'); g.s.finishRound(); [...g.r.players.values()][0].online = false; S(60); assert.strictEqual(g.s.round, 1); assert.ok(g.auto().held); g.s.dispose(); });
test('جرهم: ينتظر وقت النقاش كامل', () => { const g = mk('jurhum'), v = g.s.instance.view; g.s.instance.view = (...a) => ({ ...v(...a), discussion: { endsAt: 1e12 + 1e7, total: 1 } }); mock.timers.setTime(1e12 + 1e7 - 120000); g.s.finishRound(); assert.strictEqual(g.s.auto.total, (120 + F.autoAdvanceAfterTalk) * 1000); g.s.dispose(); });
test('الألقاب الخاصة تزيد المدة بحد أعلى', () => { const g = mk('ratibha'); g.s.finishRound(); g.s.roundResult.achievements = { a: ['1', '2'], b: ['2'] }; assert.strictEqual(g.s._revealSeconds(), F.autoAdvanceSeconds + 2 * F.autoAdvanceTitleSeconds); g.s.roundResult.achievements = { a: ['1', '2', '3', '4', '5'] }; assert.strictEqual(g.s._revealSeconds(), F.autoAdvanceSeconds + 9); g.s.dispose(); });
test('إنهاء اللعبة يلغي العداد', () => { const g = mk(); g.s.finishRound(); g.h('h:endGame'); S(60); assert.strictEqual(g.r.session, null); });
console.log(`${n === total ? '✅' : '❌'} الجولة الجاية لحالها: ${n}/${total}`);
process.exit(process.exitCode || 0);
