/** «ناقصكم لاعبين؟»: بتأكيد الهوست بس، بدون أسماء، ويتقفل لحاله */
const assert = require('assert'), http = require('http');
let mode = 404, pings = 0, n = 0, total = 0, server, m;
const port = () => server.address().port, wait = (ms = 150) => new Promise((r) => setTimeout(r, ms));
const list = () => fetch(`http://localhost:${port()}/api/calls`).then((r) => r.json());
const page = http.createServer(async (q, r) => { pings += 1; for await (const x of q) void x; const on = mode === 200 ? (await list()).map((x) => x.id) : []; r.writeHead(mode === 'lie' ? 200 : mode); r.end(JSON.stringify(mode === 404 || mode === 500 ? { error: 'x' } : { on })); });
const test = async (name, fn) => { total += 1; try { await fn(); n += 1; console.log('  ✓', name); } catch (e) { console.error('  ✗', name, '\n     ', e.message); process.exitCode = 1; } };
(async () => {
  await new Promise((r) => page.listen(0, r)); process.env.NODE_ENV = 'production'; process.env.VOICE_URL = ''; process.env.CALLS_URL = `http://localhost:${page.address().port}/`;
  const calls = require('../server/calls'); require('../config/platform.config').discord.voiceUrl = '';
  m = require('../server/index'); server = m.server; await new Promise((r) => server.listen(0, r));
  const join = async (hello) => { const ws = new WebSocket(`ws://localhost:${port()}`), c = { toasts: [], say: (o) => { ws.send(JSON.stringify(o)); return wait(); } }; ws.onmessage = (e) => { const x = JSON.parse(e.data); c[x.t] = x; if (x.t === 'toast') c.toasts.push(x.msg); }; await new Promise((r) => (ws.onopen = r)); await c.say(hello); return c; };
  const host = await join({ t: 'host:create' }), code = host.welcome.code, room = m.rooms.get(code), p = await join({ t: 'player:join', code, name: 'سالم' });
  await test('صفحة جلسة قديمة: الزر ما يظهر ولا يشتغل', async () => { await calls.probe(); room.broadcast(); await wait(); assert.strictEqual(host.state.call, null); await host.say({ t: 'h:call', on: true }); assert.strictEqual(room.call, null); });
  await test('الموقع توه يشتغل وصفحة جلسة ما ردت زين: الزر يظهر لأول هوست يفتح', async () => { mode = 500; const h2 = await join({ t: 'host:create' }); await wait(); assert.ok(h2.state.call, 'ما ظهر'); });
  await test('يظهر للهوست بس، واللاعب ما يقدر يعلن', async () => { mode = 200; await calls.probe(); room.broadcast(); await wait(); assert.deepStrictEqual(host.state.call, { on: false, busy: false, full: false }); assert.strictEqual(p.state.call, undefined); await p.say({ t: 'h:call', on: true }); assert.deepStrictEqual(await list(), []); });
  await test('ما انتشر: ما نقول له تم', async () => { mode = 500; await host.say({ t: 'h:call', on: true }); assert.strictEqual(host.state.call.on, false); assert.ok(/ما ضبطت/.test(host.toasts.at(-1))); mode = 'lie'; await host.say({ t: 'h:call', on: true }); assert.strictEqual(host.state.call.on, false); mode = 200; });
  await test('ينشر الرمز والعدد بدون أسماء', async () => { await host.say({ t: 'h:call', on: true }); assert.strictEqual(host.state.call.on, true); const l = await list(); assert.deepStrictEqual(Object.keys(l[0]).sort(), ['code', 'game', 'id', 'n', 'voice']); assert.strictEqual(l[0].code, code); assert.ok(!JSON.stringify(l).includes('سالم')); });
  await test('يقفله الهوست، وما يتكرر على طول', async () => { const k = pings; await host.say({ t: 'h:call', on: false }); assert.deepStrictEqual(await list(), []); assert.ok(pings > k); await host.say({ t: 'h:call', on: true }); assert.strictEqual(room.call, null); room.callAt = 0; });
  await test('امتلت: يتقفل لحاله', async () => { await host.say({ t: 'h:call', on: true }); assert.ok(room.call); room.isFull = () => true; calls.check(room); assert.strictEqual(room.call, null); delete room.isFull; room.callAt = 0; });
  await test('انتهت الجلسة: يتقفل', async () => { await host.say({ t: 'h:call', on: true }); assert.ok(room.call); await host.say({ t: 'h:end' }); assert.deepStrictEqual(await list(), []); });
  console.log(`${process.exitCode ? '❌' : '✅'} ناقصكم لاعبين: ${n}/${total}`); process.exit();
})();
