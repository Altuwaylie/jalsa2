/** غرفة ديسكورد الصوتية: بموافقة الهوست بس، وتنقفل إذا قفلها أو راحت الجلسة */
const assert = require('assert'), http = require('http');
const calls = []; let bad = false;
const page = http.createServer(async (q, r) => { let b = ''; for await (const x of q) b += x; const { code } = JSON.parse(b); const got = await fetch(`http://localhost:${port()}/api/voice?codes=${code}`).then((x) => x.json()); calls.push(got[code]); r.writeHead(bad ? 502 : 200); r.end(JSON.stringify(bad ? { error: 'x' } : got[code] ? { link: 'https://discord.gg/abc', help: 'https://discord.gg/xyz' } : {})); });
let server, port = () => server.address().port, n = 0, total = 0;
const test = async (name, fn) => { total += 1; try { await fn(); n += 1; console.log('  ✓', name); } catch (e) { console.error('  ✗', name, '\n     ', e.message); process.exitCode = 1; } };
const wait = (ms = 200) => new Promise((r) => setTimeout(r, ms));
async function main() {
  await new Promise((r) => page.listen(0, r)); process.env.NODE_ENV = 'production'; process.env.VOICE_URL = `http://localhost:${page.address().port}/`;
  const m = require('../server/index'); server = m.server; await new Promise((r) => server.listen(0, r));
  const open = async (hello) => { const ws = new WebSocket(`ws://localhost:${port()}`), c = { say: (o) => { ws.send(JSON.stringify(o)); return wait(); } }; ws.onmessage = (e) => { const x = JSON.parse(e.data); c[x.t] = x; }; await new Promise((r) => (ws.onopen = r)); await c.say(hello); return c; };
  const host = await open({ t: 'host:create' }), code = host.welcome.code, room = m.rooms.get(code), p = await open({ t: 'player:join', code, name: 'سالم' });
  const st = () => p.state.room.voice;
  await test('ينسأل الهوست، وبدون موافقته ما يصير شي', async () => { assert.strictEqual(st().state, 'ask'); await p.say({ t: 'p:voice', on: true }); await p.say({ t: 'h:voice', on: true }); assert.strictEqual(calls.length, 0); });
  await test('وافق: تنفتح والرابط يوصل اللاعبين، والمعرف ما ينرسل لهم', async () => { await host.say({ t: 'h:voice', on: true }); assert.ok(calls[0]); assert.deepStrictEqual(st(), { state: 'ready', link: 'https://discord.gg/abc', help: 'https://discord.gg/xyz' }); });
  await test('قفلها', async () => { await host.say({ t: 'h:voice', on: false }); assert.strictEqual(calls[1], null); assert.strictEqual(st().state, 'no'); });
  await test('ديسكورد خربان: يطلع تنبيه واللعبة مكملة', async () => { bad = true; await host.say({ t: 'h:voice', on: true }); await wait(); assert.strictEqual(st().state, 'fail'); bad = false; await host.say({ t: 'h:voice', on: true }); assert.strictEqual(st().state, 'ready'); });
  await test('محد متصل من 10 دقايق: تنحذف', async () => { const v = require('../server/voice'); v.idle(room); assert.strictEqual(room.voice.state, 'ready'); room.hasConnections = () => false; room.lastActive = Date.now() - 700000; v.idle(room); assert.strictEqual(room.voice.state, 'no'); await wait(); assert.strictEqual(calls.at(-1), null); });
  console.log(`${process.exitCode ? '❌' : '✅'} الغرفة الصوتية: ${n}/${total}`); process.exit();
}
main();
