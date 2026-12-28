/** الهوست يلعب معهم: الأسرار تختفي عنه، والألعاب تحكم بنفسها */
const assert = require('assert');
const platform = require('../config/platform.config');
const registry = require('../server/registry');
const { Room } = require('../server/room');
registry.load();
let n = 0, total = 0;
const test = (name, fn) => { total += 1; try { fn(); n += 1; console.log('  ✓', name); } catch (e) { console.error('  ✗', name, '\n     ', e.stack.split('\n').slice(0, 3).join('\n')); process.exitCode = 1; } };
const mk = (k) => { const r = new Room('1', platform); for (let i = 0; i < k; i++) r.addPlayer('لاعب' + (i + 1)).online = true; const h = (t, o) => r.handleHost({ t, ...o }); const me = () => r.players.get(r.hostPid); return { r, h, me, join: () => { h('h:play', { on: true, name: 'الهوست' }); me().online = true; return me(); } }; };
const begin = (g, id) => { g.r.startGame(id); g.r.session._startPlay(); return g.r.session; };

test('ينزل يلعب مرة وحدة، ويطلع ويبقى هوست', () => {
  const g = mk(3); g.join(); g.h('h:play', { on: true, name: 'ثاني' }); assert.strictEqual(g.r.players.size, 4); g.h('h:play', { on: false }); assert.strictEqual(g.r.players.size, 3); assert.strictEqual(g.r.hostPid, null);
  g.join(); g.h('h:kick', { playerId: g.r.hostPid }); assert.strictEqual(g.r.hostPid, null); assert.throws(() => g.h('h:play', { on: true, name: 'ا' }), /قصير/);
  g.join(); assert.ok(!JSON.stringify(g.r.publicState()).includes(g.me().token), 'رمزه ما ينرسل للباقين');
});
test('إلقطها: الكلمة مخفية عن الهوست اللي يلعب، وظاهرة لو ما يلعب', () => {
  for (const plays of [true, false]) {
    const g = mk(4); if (plays) g.join(); const s = begin(g, 'ilqatha'); assert.strictEqual(s.hostPlays(), plays); assert.strictEqual('word' in s.envelope('host').view, !plays); s.dispose();
  }
});
test('إلقطها: التلميح النظامي يمشي لحاله، والمخالف ينرفض', () => {
  const g = mk(4); g.join(); const s = begin(g, 'ilqatha'), v = () => s.envelope('tv').view, gv = v().giverId, say = (t) => s.onAction(gv, 'clue', { text: t });
  const w = s.envelope('player', gv).view.word; say(w); say('coffee'); say('123'); say('ااا'); assert.strictEqual(v().phase, 'clue'); say('شيء'); assert.strictEqual(v().phase, 'guess'); assert.strictEqual(v().clues.length, 1); s.dispose();
});
test('إلقطها: التلميح من نفس أصل الكلمة ينرفض', () => {
  const g = mk(4), rules = registry.get('ilqatha').rules, keep = rules.words; g.join(); rules.words = [{ type: 'word', word: 'كتاب', acceptedAnswers: [] }];
  const s = begin(g, 'ilqatha'), v = () => s.envelope('tv').view, gv = v().giverId; for (const t of ['مكتبة', 'كاتب', 'المكتب']) { s.onAction(gv, 'clue', { text: t }); assert.strictEqual(v().phase, 'clue', t); } s.onAction(gv, 'clue', { text: 'ورق' }); assert.strictEqual(v().phase, 'guess'); rules.words = keep; s.dispose();
});
test('إلقطها: لو الهوست ما يلعب يبقى هو الحكم', () => { const g = mk(4), s = begin(g, 'ilqatha'), v = () => s.envelope('host').view; s.onAction(v().giverId, 'clue', { text: 'شيء' }); assert.strictEqual(v().phase, 'review'); g.h('h:gameAct', { type: 'approve' }); assert.strictEqual(v().phase, 'guess'); s.dispose(); });
test('مافيا: يجهز اللعبة، بس ما يقدر يشوف الأدوار', () => {
  const g = mk(5); g.join(); const s = begin(g, 'mafia'), v = () => s.envelope('host').view; g.h('h:gameAct', { type: 'role', data: { id: 'mayor' } }); assert.ok(v().setup.on.includes('mayor')); g.h('h:gameAct', { type: 'deal' }); assert.strictEqual(v().stage, 'deal');
  g.h('h:gameAct', { type: 'peek', data: { on: true } }); assert.ok(!v().peek && !v().roles && v().noPeek); s.dispose();
  const o = mk(5), z = begin(o, 'mafia'); o.h('h:gameAct', { type: 'deal' }); o.h('h:gameAct', { type: 'peek', data: { on: true } }); assert.ok(z.envelope('host').view.roles); z.dispose();
});
test('جرهم: زر كشف الكرت ما يشتغل للهوست اللي يلعب', () => { const g = mk(5); g.join(); const s = begin(g, 'jurhum'); let hit = 0; s.instance.onHostAction = () => { hit++; }; g.h('h:gameAct', { type: 'revealCard' }); assert.strictEqual(hit, 0); assert.ok(!('hostCanReveal' in s.envelope('host').view)); s.dispose(); });
test('كل الألعاب: لوحة الهوست اللي يلعب ما فيها شي زيادة عن الشاشة الكبيرة', () => {
  for (const x of registry.list()) { if (x.id === 'mafia') continue; const g = mk(6); g.join(); const s = begin(g, x.id); assert.deepStrictEqual(Object.keys(s.envelope('host').view).sort(), Object.keys(s.envelope('tv').view).sort(), x.name); s.dispose(); }
});
test('إذا تخطى مرحلة وهو يلعب، الكل يدري', () => { const g = mk(3); g.join(); const s = begin(g, 'kammilha'), seen = []; g.r.alert = (m) => seen.push(m); g.h('h:forceEnd'); assert.ok(seen.some((m) => /الهوست كمل/.test(m))); s.dispose(); });
console.log(`${process.exitCode ? '❌' : '✅'} الهوست يلعب: ${n}/${total}`);
process.exit();
