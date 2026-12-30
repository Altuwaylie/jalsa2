/** العرض الحماسي: التلفزيون ما يوصله سر زيادة، والإطفاء يرجع كل شي مثل قبل */
const assert = require('assert'), fs = require('fs'), path = require('path');
require('../server/registry').load();
const platform = require('../config/platform.config'), { Room } = require('../server/room');
let n = 0, total = 0; const test = (name, fn) => { total += 1; try { fn(); n += 1; console.log('  ✓', name); } catch (e) { console.error('  ✗', name, '\n     ', e.message); process.exitCode = 1; } };
const play = (id, N = 6) => { const r = new Room('1234', platform); for (let i = 0; i < N; i++) r.addPlayer('ل' + i).online = true; r.setTeamCount(id === 'ilqatha' ? 2 : 1); r.startGame(id); r.session._startPlay(); return r.session; };
const toReveal = (s) => { for (let i = 0; i < 40 && s.stage === 'play'; i++) s.instance.forceEnd(); };
test('النقاط توصل التلفزيون بعد الكشف بس، وما توصل اللاعبين', () => { const s = play('ratibha'); assert.ok(!s.envelope('tv').score); const id = [...s.room.players.keys()][0]; s.award(id, 30); toReveal(s); const g = s.envelope('tv'); assert.strictEqual(g.stage, 'reveal'); assert.strictEqual(g.score.now[id] - g.score.was[id], 30); assert.ok(!('score' in s.envelope('player', id))); s.dispose(); });
test('ألعاب الأدوار السرية بدون نقاط بين الجولات', () => { for (const id of ['mafia', 'jurhum']) { const s = play(id, 7); s.stage = 'reveal'; s.roundResult = {}; assert.strictEqual(s.envelope('tv').score, null, id); s.dispose(); } });
test('مافيا بالليل: الكل بنفس الشكل، وما نبين مين تحرك', () => { const src = fs.readFileSync(path.join(__dirname, '../public/js/arena.js'), 'utf8'); assert.ok(/dead\.has\(id\) \? 'out' : night \? 'sleep'/.test(src)); });
test('الإطفاء من الإعدادات', () => { platform.display.tvArena = false; const s = play('ratibha'); toReveal(s); assert.strictEqual(s.envelope('tv').score, null); s.dispose(); platform.display.tvArena = true; });
test('العرض محمل في التلفزيون بس', () => { for (const f of ['play', 'host', 'index']) assert.ok(!fs.readFileSync(path.join(__dirname, `../public/${f}.html`), 'utf8').includes('arena.js')); });
console.log(`${process.exitCode ? '❌' : '✅'} العرض الحماسي: ${n}/${total}`); process.exit();
