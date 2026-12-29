/** إعلان اللقب النادر: بموافقة صاحبه فقط، ومرة وحدة، وما يقبل لقب ما جابه الحين */
const assert = require('assert');
const { server, rooms } = require('../server/index');
let n = 0, total = 0;
const test = async (name, fn) => { total += 1; try { await fn(); n += 1; console.log('  ✓', name); } catch (e) { console.error('  ✗', name, '\n     ', e.message); process.exitCode = 1; } };
const wait = () => new Promise((r) => setTimeout(r, 80));
async function main() {
  await new Promise((r) => server.listen(0, r));
  const port = server.address().port, list = () => fetch(`http://localhost:${port}/api/titles`).then((r) => r.json());
  const open = async (hello) => { const ws = new WebSocket(`ws://localhost:${port}`), c = { got: {}, say: (o) => { ws.send(JSON.stringify(o)); return wait(); } }; ws.onmessage = (e) => { const m = JSON.parse(e.data); c.got[m.t] = m; }; await new Promise((r) => (ws.onopen = r)); await c.say(hello); return c; };
  const host = await open({ t: 'host:create' }), code = host.got.welcome.code, room = rooms.get(code);
  const p = await open({ t: 'player:join', code, name: 'سالم', career: { s: { games: 149 }, e: { sultan: 5 }, cur: 0, day: 1 } });
  const q = await open({ t: 'player:join', code, name: 'نوف' }); await open({ t: 'player:join', code, name: 'فهد' });
  await test('قبل اللعبة: ما ينقبل لقب، ولا لقب قديم من الجهاز', async () => { await p.say({ t: 'p:boast', id: 'omda' }); await p.say({ t: 'p:boast', id: 'sultan' }); assert.deepStrictEqual(await list(), []); });
  const id = require('../server/registry').get('ratibha').rules.achievements[0].id, key = 'ratibha:' + id;
  room.setTeamCount(1); room.startGame('ratibha'); room.session.award(p.got.welcome.playerId, 50); room.session.specials.set(id, [q.got.welcome.playerId]); room.session._finalize(); await wait();
  await test('ما ينرسل شي بدون موافقة', async () => assert.deepStrictEqual(await list(), []));
  await test('غيره ما يقدر ينشره', async () => { await q.say({ t: 'p:boast', id: 'omda' }); await p.say({ t: 'p:boast', id: key }); assert.deepStrictEqual(await list(), []); });
  await test('صاحبه يوافق مرة وحدة، بالاسم واللقب بس', async () => {
    await p.say({ t: 'p:boast', id: 'omda' }); assert.ok(/انرسل!/.test(p.got.toast.msg)); await p.say({ t: 'p:boast', id: 'omda' });
    const l = await list(); assert.strictEqual(l.length, 1); assert.strictEqual(l[0].name, 'سالم'); assert.strictEqual(l[0].title, 'عمدة الجلسات'); assert.deepStrictEqual(Object.keys(l[0]).sort(), ['at', 'id', 'name', 'title']);
  });
  await test('اللقب المميز ينتشر بعد، حتى لو رجعوا للانتظار', async () => { room.endGame(); await q.say({ t: 'p:boast', id: key }); const l = await list(); assert.strictEqual(l.length, 2); assert.strictEqual(l[1].name, 'نوف'); });
  console.log(`${process.exitCode ? '❌' : '✅'} إعلان اللقب: ${n}/${total}`); process.exit();
}
main();
