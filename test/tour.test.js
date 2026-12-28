/** جولة الألعاب ولوحة «انضم لفريق» */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const platform = require('../config/platform.config');
const T = require('../config/titles.config');
const registry = require('../server/registry');
const { Room } = require('../server/room');
const { publicTitles } = require('../server/tour');
registry.load();
Object.assign(platform.tour, { openerSeconds: 0, spinSeconds: 0 });
const icons = fs.readFileSync(path.join(__dirname, '../public/js/icons.js'), 'utf8');
let n = 0, total = 0;
const test = (name, fn) => { total += 1; try { fn(); n += 1; console.log('  ✓', name); } catch (e) { console.error('  ✗', name, '\n     ', e.message); process.exitCode = 1; } };
const mk = (k) => { const r = new Room('1', platform); const p = Array.from({ length: k }, (_, i) => { const x = r.addPlayer('لاعب' + (i + 1)); x.online = true; return x; }); return { r, p, h: (t, o) => r.handleHost({ t, ...o }) }; };
const play = ({ r, p, h }, pts) => { const s = r.session; s._startPlay(); p.forEach((x, i) => pts[i] && s.award(x.id, pts[i])); s._finalize(); h('h:endGame'); };

test('ألقاب الجولة كاملة وإحصائياتها موجودة', () => {
  const src = fs.readFileSync(path.join(__dirname, '../server/tour.js'), 'utf8');
  assert.strictEqual(new Set(T.tour.map((d) => d.id)).size, T.tour.length);
  assert.ok(T.tour.filter((d) => d.tone === 'pro').length >= 3 && T.tour.filter((d) => d.tone === 'oops').length >= 3);
  for (const d of T.tour) { assert.ok(d.label && d.desc && new RegExp(`^\\s*'?${d.icon}'?:`, 'm').test(icons), d.id); d.need.forEach((c) => assert.ok(c.stat === 'points' || src.includes(`put('${c.stat}'`), c.stat)); }
  assert.ok(!JSON.stringify(publicTitles()).includes('need'));
});
test('النقاط موحدة 5 و3 و2 و1، والنتيجة لكل شخص، والفرق ترجع مثل أول', () => {
  const g = mk(4), before = g.p.map((x) => x.teamId); g.h('h:startTour', { games: ['ratibha', 'kammilha', 'nope', 'ratibha'] });
  assert.deepStrictEqual(g.r.tour.games, ['ratibha', 'kammilha']); assert.strictEqual(g.r.teamCount, 1);
  play(g, [400, 200, 100, 0]); assert.strictEqual(g.r.phase, 'tour'); assert.deepStrictEqual(g.p.map((x) => g.r.tour.totals()[x.id]), [5, 3, 2, 0]);
  assert.throws(() => g.h('h:startGame', { gameId: 'ratibha' })); g.h('h:tourNext'); play(g, [1, 4, 0, 0]);
  const f = g.r.tour.final; assert.deepStrictEqual(g.p.map((x) => f.playerPoints[x.id]), [8, 8, 2, 0]);
  const has = (id, i) => f.specials.some((s) => s.key === 'tour:' + id && s.pids.includes(g.p[i].id));
  assert.ok(has('champion', 1) && has('champion', 0) && !has('champion', 2) && has('tail', 3)); assert.strictEqual(g.r.achievements.get(g.p[1].id).get('tour:champion'), 1);
  g.h('h:tourClose'); assert.strictEqual(g.r.phase, 'lobby'); assert.deepStrictEqual(g.p.map((x) => x.teamId), before);
});
test('الفوز بكل الألعاب، وسجل ملك الجولات بعد 3 ألعاب', () => {
  const g = mk(5); g.h('h:startTour', { games: ['ratibha', 'kammilha', 'asbiqhum'] });
  play(g, [9, 3, 2, 1, 0]); g.h('h:tourNext'); play(g, [9, 3, 2, 1, 0]); g.h('h:tourNext'); play(g, [9, 0, 2, 3, 0]);
  assert.ok(g.r.tour.final.specials.some((s) => s.key === 'tour:sweep' && s.pids[0] === g.p[0].id)); assert.strictEqual(g.p[0].career.s.tourWins, 1); assert.strictEqual(g.p[1].career.s.tours, 1); assert.ok(!g.p[1].career.s.tourWins);
});
test('التعادل الكامل ما يعطي المركز الأخير لأحد', () => { const g = mk(4); g.h('h:startTour', { games: ['ratibha', 'kammilha'] }); play(g, [5, 5, 5, 5]); g.h('h:tourEnd'); assert.ok(!g.r.tour.final.specials.some((s) => s.key === 'tour:tail')); });
test('إنهاء لعبة بدري ما ينحسب، والتخطي وإنهاء الجولة', () => {
  const g = mk(4); g.h('h:startTour', { games: ['ratibha', 'kammilha', 'asbiqhum'] }); g.h('h:endGame'); assert.strictEqual(g.r.tour.results.length, 0); assert.strictEqual(g.r.tour.current(), 'kammilha');
  g.h('h:tourSkip'); assert.strictEqual(g.r.tour.current(), 'asbiqhum'); g.h('h:tourEnd'); assert.strictEqual(g.r.phase, 'lobby'); assert.strictEqual(g.r.tour, null);
});
test('الألعاب اللي ما تناسب العدد ما تدخل الجولة', () => { const g = mk(3); assert.throws(() => g.h('h:startTour', { games: ['jurhum', 'ilqatha', 'ratibha'] }), /لعبتين/); assert.strictEqual(g.r.phase, 'lobby'); });
test('لوحة الفرق: ينضم مرة وحدة، والتغيير بسماح الهوست أو بيده', () => {
  const g = mk(4), [a, b, c, d] = g.p, team = (p, t) => g.r.handlePlayer(p, { t: 'p:team', teamId: t });
  g.h('h:pickTeams', { gameId: 'ilqatha' }); assert.strictEqual(g.r.phase, 'pick'); assert.ok(g.p.every((p) => p.teamId === null)); g.r.publicState();
  team(a, 't1'); team(a, 't2'); assert.strictEqual(a.teamId, 't1'); team(a, 't9'); assert.strictEqual(a.teamId, 't1');
  g.h('h:pickFree', { value: true }); team(a, 't2'); assert.strictEqual(a.teamId, 't2'); g.h('h:pickFree', { value: false });
  g.h('h:assign', { playerId: a.id, teamId: 't1' }); assert.strictEqual(a.teamId, 't1'); assert.throws(() => g.h('h:pickStart'), /باقي 3/);
  g.h('h:setTeamCount', { n: 3 }); team(b, 't3'); g.h('h:setTeamCount', { n: 1 }); assert.strictEqual(g.r.teamCount, 2); assert.strictEqual(b.teamId, null); assert.strictEqual(a.teamId, 't1');
  const late = g.r.addPlayer('متأخر'); assert.strictEqual(late.teamId, null); g.r.removePlayer(late.id);
  team(b, 't1'); g.h('h:pickFill'); assert.ok(c.teamId === 't2' && d.teamId === 't2'); g.h('h:pickStart'); assert.strictEqual(g.r.session.mod.id, 'ilqatha'); assert.strictEqual(g.r.pick, null); g.h('h:endGame'); assert.strictEqual(g.r.phase, 'lobby');
});
test('الرجوع من لوحة الفرق يرجع كل شي مثل أول', () => { const g = mk(4), before = g.p.map((x) => x.teamId); g.h('h:pickTeams', { gameId: 'ilqatha' }); g.h('h:pickCancel'); assert.strictEqual(g.r.phase, 'lobby'); assert.deepStrictEqual(g.p.map((x) => x.teamId), before); });
test('الجولة: لعبة الفرق تفتح اللوحة، وطرد لاعب ما يخرب الترتيب', () => {
  const g = mk(5); g.h('h:startTour', { games: ['ratibha', 'ilqatha'] }); play(g, [5, 4, 3, 2, 1]); g.h('h:tourNext'); assert.strictEqual(g.r.phase, 'pick'); g.h('h:pickCancel'); assert.strictEqual(g.r.phase, 'tour'); g.h('h:tourNext');
  g.h('h:kick', { playerId: g.p[0].id }); g.p.shift(); g.h('h:pickFill'); g.h('h:pickStart'); play(g, [3, 0, 3, 0]); assert.strictEqual(g.r.tour.stage, 'done'); assert.strictEqual(Object.keys(g.r.tour.final.playerPoints).length, 4); g.r.publicState();
});
test('ألعاب الفرق: كل الفريق الفايز ياخذ نفس النقاط، والخسران صفر', () => {
  const g = mk(4); g.h('h:startTour', { games: ['ilqatha', 'ratibha'] }); g.p.forEach((p, i) => g.h('h:assign', { playerId: p.id, teamId: i < 2 ? 't1' : 't2' })); g.h('h:pickStart'); play(g, [6, 0, 5, 0]);
  assert.deepStrictEqual(g.p.map((x) => g.r.tour.totals()[x.id]), [5, 5, 0, 0]);
  const six = mk(6); six.h('h:startTour', { games: ['ilqatha', 'ratibha'] }); six.h('h:setTeamCount', { n: 3 }); six.p.forEach((p, i) => six.h('h:assign', { playerId: p.id, teamId: 't' + (1 + (i >> 1)) })); six.h('h:pickStart'); play(six, [1, 0, 9, 0, 4, 1]);
  assert.deepStrictEqual(six.p.map((x) => six.r.tour.totals()[x.id]), [0, 0, 5, 5, 3, 3]);
});
test('جرهم: كل الطرف الفايز ياخذ 5 حتى لو نقاطهم مختلفة، وينحسب لهم فوز', () => {
  const g = mk(5); g.h('h:startTour', { games: ['jurhum', 'ratibha'] }); const s = g.r.session; s._startPlay(); g.p.slice(0, 3).forEach((p, i) => { s.award(p.id, 5 + i); s.stat(p.id, 'wonCitizen', 1); }); s.award(g.p[4].id, 9); s._finalize();
  assert.deepStrictEqual(g.p.map((x) => g.r.tour.totals()[x.id]), [5, 5, 5, 0, 0]); assert.deepStrictEqual(g.p.map((x) => x.career.s.wins || 0), [1, 1, 1, 0, 0]); s.dispose();
});
test('العروض: بداية ثم لعبة، والهوست يقدر يتخطى، والإنهاء يوقفها', () => {
  Object.assign(platform.tour, { openerSeconds: 9, spinSeconds: 5 });
  const g = mk(4); g.h('h:startTour', { games: ['ratibha', 'kammilha'] }); assert.strictEqual(g.r.tour.stage, 'opener'); assert.ok(g.r.tour.publicState().until > Date.now() + 8000);
  g.h('h:tourNext'); assert.strictEqual(g.r.tour.stage, 'spin'); assert.strictEqual(g.r.tour.publicState().next, 'ratibha'); g.h('h:tourNext'); assert.strictEqual(g.r.phase, 'game'); play(g, [1, 2, 0, 0]);
  g.h('h:tourNext'); g.p.slice(1).forEach((p) => { p.online = false; }); g.h('h:tourNext'); assert.strictEqual(g.r.tour.stage, 'standing', 'لو طلعوا وقت العرض نرجع للترتيب'); assert.throws(() => g.h('h:tourNext'), /لاعبين/);
  g.h('h:tourEnd'); assert.strictEqual(g.r.tour.final.podium, platform.tour.podiumSeconds * 1000);
  Object.assign(platform.tour, { openerSeconds: 0, spinSeconds: 0 });
});
test('اللعبة الجاية سر لين يجي وقتها، والخلط يحافظ على نفس الألعاب', () => {
  Object.assign(platform.tour, { openerSeconds: 9, spinSeconds: 5 });
  const g = mk(4), t = () => g.r.publicState().tour; g.h('h:startTour', { games: ['ratibha', 'kammilha', 'asbiqhum'], mix: true });
  assert.deepStrictEqual([...g.r.tour.games].sort(), ['asbiqhum', 'kammilha', 'ratibha']); assert.deepStrictEqual(t().games, [null, null, null]); assert.strictEqual(t().next, null);
  g.h('h:tourNext'); assert.strictEqual(t().next, g.r.tour.games[0]); assert.deepStrictEqual(t().games.slice(1), [null, null]); g.h('h:tourNext'); assert.ok(t().games[0]); play(g, [2, 1, 0, 0]);
  assert.strictEqual(t().stage, 'standing'); assert.ok(t().games[0] && !t().games[1] && !t().next); g.h('h:tourEnd');
  Object.assign(platform.tour, { openerSeconds: 0, spinSeconds: 0 });
});
test('تنسيقات المنصة ما تتضارب مع كلاسات الألعاب', () => {
  const css = fs.readFileSync(path.join(__dirname, '../public/css/globals.css'), 'utf8'), dir = path.join(__dirname, '../public/js');
  const mine = new Set(['titles.js', 'stage.js'].flatMap((f) => [...fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/class: [`']([\w -]+)/g)].flatMap((m) => m[1].split(' '))));
  for (const g of registry.list()) for (const m of fs.readFileSync(path.join(__dirname, '..', g.client), 'utf8').matchAll(/class: [`']([\w -]+)/g)) for (const c of m[1].split(' ')) assert.ok(!/^(jshow|st-|pod|reel|curtain|fin-|rank$|rank--|show|pick-(team|men|man|left)|tour|career)/.test(c), `${g.id}: ${c}`);
  assert.ok(mine.size > 20 && (css.match(/\.stage-in\s*\{/g) || []).length <= 1);
});
console.log(`${process.exitCode ? '❌' : '✅'} جولة الألعاب والفرق: ${n}/${total}`);
process.exit();
