/** الألقاب الثابتة: التعاريف، الحساب بعد اللعبة، الدمج، والتنظيف، ثم دورة كاملة عبر الشبكة */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const T = require('../config/titles.config');
const C = require('../server/career');
const registry = require('../server/registry');
const { server, rooms } = require('../server/index');

let n = 0, total = 0;
const test = async (name, fn) => { total += 1; try { await fn(); n += 1; console.log('  ✓', name); } catch (e) { console.error('  ✗', name, '\n     ', e.message); process.exitCode = 1; } };
const icons = fs.readFileSync(path.join(__dirname, '../public/js/icons.js'), 'utf8');
const game = (o) => ({ gameId: 'ratibha', won: false, pro: 0, oops: 0, stat: () => 0, ...o });

async function main() {
  await test('كل لعبة لها لقب ثابت، والتعاريف كاملة وبدون تكرار', () => {
    const d = C.defs();
    for (const g of registry.list()) assert.ok(d.some((x) => x.id.startsWith(g.id + '.')), g.name);
    assert.strictEqual(new Set(d.map((x) => x.id)).size, d.length); assert.strictEqual(new Set(d.map((x) => x.label)).size, d.length);
    assert.strictEqual(d.length, T.career.general.length + registry.list().length);
    for (const x of d) assert.ok(new RegExp(`^\\s*'?${x.icon}'?:`, 'm').test(icons), `${x.label}: ما فيه أيقونة ${x.icon}`);
  });
  await test('الإحصائيات المستخدمة تسجلها اللعبة فعلا', () => {
    for (const [id, g] of Object.entries(T.games)) for (const d of g.career) for (const c of d.need) {
      assert.ok(['wins', 'games'].includes(c.stat) || fs.readFileSync(path.join(__dirname, `../games/${id}/${id}.game.js`), 'utf8').includes(`'${c.stat}'`), `${d.label}: ${c.stat}`);
    }
  });
  await test('الفوز والسلسلة واللقب عند الهدف بالضبط', () => {
    const c = C.blank();
    for (let i = 0; i < 6; i++) assert.ok(!C.record(c, game({ won: true })).includes('unbeaten'));
    assert.ok(C.record(c, game({ won: true })).includes('unbeaten')); assert.ok(!C.record(c, game({ won: true })).includes('unbeaten'), 'ما يتكرر');
    C.record(c, game()); assert.strictEqual(c.cur, 0); assert.strictEqual(c.s.streak, 8); assert.strictEqual(c.s.games, 9); assert.strictEqual(c.s.days, 1);
    c.s['ratibha.first'] = 119; assert.ok(C.record(c, game({ stat: (k) => (k === 'first' ? 1 : 0) })).includes('ratibha.sheikh'));
  });
  await test('الدمج ما يحسب مرتين، والتنظيف يشيل الغريب', () => {
    const a = { s: { games: 5, wins: 2 }, e: { omda: 9 }, cur: 1, day: 3 };
    assert.deepStrictEqual(C.merge(a, a), a);
    assert.strictEqual(C.merge(a, { s: { games: 6 }, e: {}, cur: 0, day: 4 }).cur, 0);
    const c = C.clean({ s: { games: -4, wins: 'x', hack: 3, days: 1e99, pro: 7.9 }, e: { nope: 1, sultan: 5 }, cur: 99, day: 1e9 });
    assert.deepStrictEqual(c.s, { days: 1000000, pro: 7 }); assert.deepStrictEqual(c.e, { sultan: 5 }); assert.strictEqual(c.cur, 0);
    for (const bad of [null, 5, 'x', [], { s: null }]) assert.deepStrictEqual(C.clean(bad).s, {});
  });
  await new Promise((r) => server.listen(0, r));
  const port = server.address().port;
  await test('السجل يدخل مع اللاعب، ويزيد بعد اللعبة، ويطلع في جلسة ثانية', async () => {
    const open = async (hello) => { const ws = new WebSocket(`ws://localhost:${port}`), c = { ws, got: {} }; ws.onmessage = (e) => { const m = JSON.parse(e.data); c.got[m.t] = m; }; await new Promise((r) => (ws.onopen = r)); ws.send(JSON.stringify(hello)); await new Promise((r) => setTimeout(r, 80)); return c; };
    const wait = () => new Promise((r) => setTimeout(r, 80));
    const host = await open({ t: 'host:create' }), code = host.got.welcome.code, room = rooms.get(code);
    const p = await open({ t: 'player:join', code, name: 'سالم', career: { s: { games: 149, wins: 3 }, e: {}, cur: 0, day: 1 } });
    await open({ t: 'player:join', code, name: 'نوف' }); await open({ t: 'player:join', code, name: 'فهد' });
    room.setTeamCount(1); room.startGame('ratibha'); const s = room.session, id = p.got.welcome.playerId;
    s.award(id, 50); s._finalize(); await wait();
    assert.deepStrictEqual(host.got.state.game.final.career, [{ id: 'omda', pids: [id] }]);
    assert.strictEqual(p.got.career.c.s.games, 150); assert.strictEqual(p.got.career.c.s['ratibha.wins'], 1);
    assert.deepStrictEqual(host.got.state.room.players.find((x) => x.id === id).career, ['omda']);
    room.endGame(); room.startGame('ratibha'); room.session._finalize(); await wait(); assert.strictEqual(p.got.career.c.s.games, 150, 'لعبة بدون نقاط ما تنحسب');
    const host2 = await open({ t: 'host:create' });
    const q = await open({ t: 'player:join', code: host2.got.welcome.code, name: 'سالم', career: p.got.career.c });
    assert.deepStrictEqual(q.got.state.room.players[0].career, ['omda']);
    // ومن الباركود بعد قبول الهوست
    const r = await open({ t: 'player:request', code: host2.got.welcome.code, name: 'ضيف', career: p.got.career.c });
    host2.ws.send(JSON.stringify({ t: 'h:joinDecision', reqId: host2.got.state.requests[0].id, accept: true })); await wait();
    assert.strictEqual(r.got.career.c.s.games, 150);
  });
  await test('الكوكي الاحتياطية تنقبل بصيغتها فقط', async () => {
    const post = (body) => fetch(`http://localhost:${port}/api/keep`, { method: 'POST', body });
    const ok = await post('eyJzIjp7fX0'); assert.strictEqual(ok.status, 204); assert.ok(/^jalsa\.c=eyJzIjp7fX0; .*Max-Age=34560000/.test(ok.headers.get('set-cookie')));
    assert.strictEqual((await post('a; Domain=x\r\n')).status, 400);
  });
  console.log(`${process.exitCode ? '❌' : '✅'} الألقاب الثابتة: ${n}/${total}`);
  process.exit();
}
main();
