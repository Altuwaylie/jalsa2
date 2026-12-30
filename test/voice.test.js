/** غرفة ديسكورد الصوتية: بموافقة الهوست بس، وتنقفل إذا قفلها أو راحت الجلسة */
const assert = require('assert'), http = require('http');
const calls = []; let bad = false, muteFail = false, real = 'open', hold = null, want = '', m, theCode; const claims = []; const mutes = [];
const page = http.createServer(async (q, r) => { let b = ''; for await (const x of q) b += x; const j = JSON.parse(b), { code } = j; if (q.url === '/api/claim') { claims.push(j); r.writeHead(j.claim.startsWith('good') ? 200 : 404); return r.end(JSON.stringify({ o: want, id: m.rooms.get(theCode).voice.id, u: j.claim, who: 'fahad', muted: false })); } if (q.url === '/api/mute') { mutes.push(j); if (hold) await hold; r.writeHead(muteFail ? 502 : 200); return r.end(JSON.stringify(j.check ? Object.fromEntries(j.check.map((k) => [k, real])) : Object.fromEntries(Object.entries(j.set || {}).map(([k, on]) => [k, on ? 'muted' : 'open'])))); } const got = await fetch(`http://localhost:${port()}/api/voice?codes=${code}`).then((x) => x.json()); calls.push(got[code]); r.writeHead(bad ? 502 : 200); r.end(JSON.stringify(bad ? { error: 'x' } : got[code] ? { link: 'https://discord.gg/abc', help: 'https://discord.gg/xyz' } : {})); });
let server, port = () => server.address().port, n = 0, total = 0;
const test = async (name, fn) => { total += 1; try { await fn(); n += 1; console.log('  ✓', name); } catch (e) { console.error('  ✗', name, '\n     ', e.message); process.exitCode = 1; } };
const wait = (ms = 200) => new Promise((r) => setTimeout(r, ms));
async function main() {
  await new Promise((r) => page.listen(0, r)); process.env.NODE_ENV = 'production'; process.env.VOICE_URL = `http://localhost:${page.address().port}/`;
  m = require('../server/index'); server = m.server; await new Promise((r) => server.listen(0, r));
  const open = async (hello) => { const ws = new WebSocket(`ws://localhost:${port()}`), c = { say: (o) => { ws.send(JSON.stringify(o)); return wait(); } }; ws.onmessage = (e) => { const x = JSON.parse(e.data); c[x.t] = x; }; await new Promise((r) => (ws.onopen = r)); await c.say(hello); return c; };
  const host = await open({ t: 'host:create' }), code = host.welcome.code, room = m.rooms.get(code), p = await open({ t: 'player:join', code, name: 'سالم' });
  theCode = code; const st = () => p.state.room.voice;
  await test('ينسأل الهوست، وبدون موافقته ما يصير شي', async () => { assert.strictEqual(st().state, 'ask'); await p.say({ t: 'p:voice', on: true }); await p.say({ t: 'h:voice', on: true }); assert.strictEqual(calls.length, 0); });
  await test('وافق: تنفتح والرابط يوصل اللاعبين، والمعرف ما ينرسل لهم', async () => { await host.say({ t: 'h:voice', on: true }); assert.ok(calls[0]); assert.deepStrictEqual(st(), { state: 'ready', link: 'https://discord.gg/abc', help: 'https://discord.gg/xyz' }); });
  await test('قفلها', async () => { await host.say({ t: 'h:voice', on: false }); assert.strictEqual(calls[1], null); assert.strictEqual(st().state, 'no'); });
  await test('ديسكورد خربان: يطلع تنبيه واللعبة مكملة', async () => { bad = true; await host.say({ t: 'h:voice', on: true }); await wait(); assert.strictEqual(st().state, 'fail'); bad = false; await host.say({ t: 'h:voice', on: true }); assert.strictEqual(st().state, 'ready'); });
  const mic = () => p.state.me.seat, post = (b) => fetch(`http://localhost:${port()}/api/seat`, { method: 'POST', body: JSON.stringify(b) }).then((r) => r.status);
  await test('المايك: ما يشتغل قبل الربط، والمفتاح الغلط ينرفض', async () => {
    await p.say({ t: 'p:mic', on: false }); assert.strictEqual(mutes.length, 0); assert.strictEqual(await post({ c: code, k: 'x'.repeat(24) }), 404); assert.strictEqual(mic().linked, false);
    assert.strictEqual(await post({ c: code, k: new URL(mic().url).searchParams.get('k') }), 200); await wait(); assert.strictEqual(mic().linked, true); assert.notStrictEqual(mic().url, host.state.seat.url);
  });
  await test('ما يقول «محد يسمعك» إلا بعد التأكيد', async () => { let go; hold = new Promise((r) => (go = r)); await p.say({ t: 'p:mic', on: false }); assert.strictEqual(mic().mic, 'muting'); go(); hold = null; await wait(); assert.strictEqual(mic().mic, 'muted'); await p.say({ t: 'p:mic', on: true }); assert.strictEqual(mic().mic, 'open'); });
  await test('ما انكتم: يرجع مفتوح مع تنبيه', async () => { muteFail = true; await p.say({ t: 'p:mic', on: false }); await wait(); assert.strictEqual(mic().mic, 'open'); assert.ok(/ما انكتم/.test(p.toast.msg)); muteFail = false; });
  await test('مشرف فكه من ديسكورد: يتغير الوضع وينبهه', async () => { await p.say({ t: 'p:mic', on: false }); assert.strictEqual(mic().mic, 'muted'); real = 'open'; await require('../server/voice').check(room); await wait(); assert.strictEqual(mic().mic, 'open'); assert.ok(/انفتح/.test(p.toast.msg)); });
  await test('المايك التلقائي: ينكتم لحاله، وما ينفتح بضغطته، وبعدها ينفتح إلا لو كاتم نفسه', async () => {
    let quiet = true; room.session = { stage: 'play', mod: { id: 'mafia', autoMic: 'x' }, instance: { hush: () => quiet }, envelope: () => null, onPresence() {}, dispose() {} };
    room.broadcast(); await wait(); assert.strictEqual(mic().mic, 'muted'); assert.strictEqual(mic().hush, true); assert.strictEqual(host.state.auto.on, true);
    await p.say({ t: 'p:mic', on: true }); assert.strictEqual(mic().mic, 'muted');
    quiet = false; room.broadcast(); await wait(); assert.strictEqual(mic().mic, 'open'); assert.ok(/يسمعونك/.test(p.toast.msg));
    await p.say({ t: 'p:mic', on: false }); quiet = true; room.broadcast(); await wait(); quiet = false; room.broadcast(); await wait(); assert.strictEqual(mic().mic, 'muted', 'كاتم نفسه يبقى');
    await p.say({ t: 'p:mic', on: true }); quiet = true; await host.say({ t: 'h:autoMic', on: false }); assert.strictEqual(mic().mic, 'open', 'الهوست طفاه'); room.session = null;
  });
  await test('«مين أنت؟»: الاسم ينربط بطلب صحيح بس، و«مو أنا» تفكه', async () => {
    const q = await open({ t: 'player:join', code, name: 'نوف' }), get = (id) => fetch(`http://localhost:${port()}/api/seats?c=${code}&id=${id}`), cl = (claim, o = want) => fetch(`http://localhost:${port()}/api/claim`, { method: 'POST', body: JSON.stringify({ c: code, o, claim }) }).then((r) => r.status);
    assert.strictEqual((await get('zzzz')).status, 404); const l = await (await get(room.voice.id)).json(); assert.deepStrictEqual(l.map((x) => x.n), ['نوف', 'الهوست']); assert.deepStrictEqual(Object.keys(l[0]).sort(), ['n', 'o']); want = l[0].o;
    assert.strictEqual(await cl('fake'), 404); assert.strictEqual(q.state.me.seat.linked, false); assert.strictEqual(await cl('good', p.welcome.playerId), 409, 'مربوط من قبل');
    assert.strictEqual(await cl('good1'), 200); await wait(); const url = q.state.me.seat.url; assert.strictEqual(q.state.me.seat.linked, true); assert.strictEqual(q.state.me.asks[0].who, 'fahad'); assert.strictEqual(await cl('good2'), 409);
    await q.say({ t: 'p:voiceMe', id: 'by', yes: false }); assert.strictEqual(q.state.me.seat.linked, false); assert.notStrictEqual(q.state.me.seat.url, url); assert.strictEqual(mutes.at(-1).out, true);
    want = 'watch'; assert.strictEqual(await cl('good3'), 200); assert.strictEqual(claims.at(-1).yes, true);
  });
  await test('اللي يختار «الهوست» ينتظر موافقته، وبعدها تختفي من القائمة', async () => {
    want = 'host'; const cl = (claim) => fetch(`http://localhost:${port()}/api/claim`, { method: 'POST', body: JSON.stringify({ c: code, o: 'host', claim }) }).then((r) => r.status), names = () => fetch(`http://localhost:${port()}/api/seats?c=${code}&id=${room.voice.id}`).then((r) => r.json()).then((l) => l.map((x) => x.n));
    assert.strictEqual(await cl('good5'), 200); await wait(); assert.strictEqual(host.state.seat.linked, false); assert.ok(host.state.asks[0].wait); assert.strictEqual(await cl('good6'), 409);
    await p.say({ t: 'p:voiceMe', id: host.state.asks[0].id, yes: true }); assert.strictEqual(host.state.seat.linked, false, 'لاعب ما يوافق عنه');
    await host.say({ t: 'h:voiceMe', id: host.state.asks[0].id, yes: false }); assert.strictEqual(claims.at(-1).yes, false); assert.strictEqual(await cl('good5'), 403); assert.ok((await names()).includes('الهوست'));
    assert.strictEqual(await cl('good6'), 200); await wait(); await host.say({ t: 'h:voiceMe', id: host.state.asks[0].id, yes: true }); assert.strictEqual(host.state.seat.linked, true); assert.ok(!(await names()).includes('الهوست'));
  });
  await test('محد متصل من 10 دقايق: تنحذف', async () => { const v = require('../server/voice'); v.idle(room); assert.strictEqual(room.voice.state, 'ready'); room.hasConnections = () => false; room.lastActive = Date.now() - 700000; v.idle(room); assert.strictEqual(room.voice.state, 'no'); await wait(); assert.strictEqual(calls.at(-1), null); });
  await test('الهوست قفل الجلسة: تنحذف الغرفة ويوصل اللاعبين', async () => { delete room.hasConnections; await host.say({ t: 'h:voice', on: true }); await wait(); assert.strictEqual(room.voice.state, 'ready'); await host.say({ t: 'h:end' }); await wait(); assert.ok(!m.rooms.has(code)); assert.strictEqual(calls.at(-1), null); assert.ok(p.ended); });
  console.log(`${process.exitCode ? '❌' : '✅'} الغرفة الصوتية: ${n}/${total}`); process.exit();
}
main();
