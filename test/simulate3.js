/** محاكاة شبكية: شاشة الشرح، الانضمام بالباركود واللعبة شغالة، قبول/رفض الهوست، أسماء الفرق، الإنجازات */
const assert = require('assert');
const { server } = require('../server/index');
let port;
class Client {
  constructor() { this.alerts = []; this.waiters = []; }
  async open() {
    this.ws = new WebSocket(`ws://localhost:${port}`);
    this.ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.t === 'state') this.state = m; else if (m.t === 'welcome') this.welcome = m; else if (m.t === 'error') this.error = m.msg;
      else if (m.t === 'join:pending') this.pending = m; else if (m.t === 'join:rejected') this.rejected = m.msg; else if (m.t === 'alert') this.alerts.push(m);
      this.waiters = this.waiters.filter((w) => !w());
    };
    await new Promise((r) => (this.ws.onopen = r));
    return this;
  }
  send(o) { this.ws.send(JSON.stringify(o)); }
  until(fn, what) {
    return new Promise((res, rej) => {
      const check = () => { try { if (fn(this)) { res(); return true; } } catch (e) { /* لسه */ } return false; };
      if (check()) return;
      this.waiters.push(check); setTimeout(() => rej(new Error('timeout: ' + (what || fn))), 4000);
    });
  }
  get game() { return this.state && this.state.game; }
  get view() { return this.game && this.game.view; }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log('  ✓', ...a);

async function main() {
  await new Promise((r) => server.listen(0, r)); port = server.address().port;
  const api = (p) => fetch(`http://localhost:${port}${p}`).then((r) => r.json());
  const flow = require('../config/platform.config').flow;
  flow.roundIntroSeconds = 0.05; flow.guideFactor = 100;                         // الشرح 5 ثواني: لازم ينتهي بالضغط لا بالوقت
  const host = await new Client().open(); host.send({ t: 'host:create' }); await host.until(() => host.welcome && host.state);
  const code = host.welcome.code;
  const tv = await new Client().open(); tv.send({ t: 'tv:join', code }); await tv.until(() => tv.welcome);
  const ps = [];
  for (const [i, name] of ['سالم', 'ناصر', 'فهد'].entries()) { const c = await new Client().open(); c.send({ t: 'player:join', code, name, teamId: i < 2 ? 't1' : 't2' }); await c.until(() => c.welcome); ps.push(c); }
  await host.until(() => host.state.room.players.length === 3);
  assert.deepStrictEqual(host.state.room.players.map((p) => p.teamId), ['t1', 't1', 't2']);
  host.send({ t: 'h:renameTeam', teamId: 't1', name: 'الشلة' }); await tv.until(() => tv.state.room.teams[0].name === 'الشلة'); log('الهوست يغير اسم الفريق ويوصل للكل');

  // الباركود في اللوبي: حتى قبل اللعب يحتاج قبول، والرفض يوصل للاعب
  const info = await api('/api/room?code=' + code); assert.ok(info.ok && !info.playing && info.teams.length === 2); assert.strictEqual((await api('/api/room?code=nope')).ok, false);
  const x = await new Client().open(); x.send({ t: 'player:request', code, name: 'غريب', teamId: 't1' });
  await x.until(() => x.pending); await host.until(() => host.state.requests.length === 1);
  assert.strictEqual(tv.state.requests, undefined, 'تفاصيل الطلبات للهوست بس');
  host.send({ t: 'h:joinDecision', reqId: host.state.requests[0].id, accept: false }); await x.until(() => x.rejected);
  assert.strictEqual(host.state.room.players.length, 3); log('رفض الطلب:', x.rejected);

  // الشرح: ينتهي لما الكل يضغط فهمت
  host.send({ t: 'h:startGame', gameId: 'kammilha' }); await tv.until(() => tv.game && tv.game.stage === 'intro' && tv.game.guide === true);
  ps[0].send({ t: 'p:ready' }); ps[1].send({ t: 'p:ready' }); await tv.until(() => tv.game.ready.length === 2); assert.strictEqual(tv.game.stage, 'intro');
  ps[2].send({ t: 'p:ready' }); await tv.until(() => tv.view && tv.view.stage === 'write'); log('شاشة الشرح تنتهي لما الكل يضغط «فهمت»');

  // انضمام واللعبة شغالة: ما توقف، وما يدخل إلا بقبول
  const late = await new Client().open(); late.send({ t: 'player:join', code, name: 'ريم', teamId: 't2' });   // حتى بالرمز العادي
  await late.until(() => late.pending && late.pending.playing); await host.until(() => host.state.requests.length === 1);
  assert.ok(host.alerts.some((a) => a.kind === 'join' && /ريم/.test(a.msg))); assert.ok(tv.state.room.pendingJoins === 1 || (await tv.until(() => tv.state.room.pendingJoins === 1), true));
  ps[0].send({ t: 'p:act', type: 'write', data: { text: 'كذبة' } }); await tv.until(() => tv.view.progress.filter((p) => p.done).length === 1); log('اللعب مكمل والطلب معلق');
  ps[1].send({ t: 'h:joinDecision', reqId: host.state.requests[0].id, accept: true }); await sleep(60); assert.ok(!late.welcome, 'اللاعب ما يقدر يقبل');
  host.send({ t: 'h:joinDecision', reqId: host.state.requests[0].id, accept: true }); await late.until(() => late.welcome && late.game);
  assert.strictEqual(late.game.participant, false); assert.strictEqual(late.game.waiting, true); assert.strictEqual(tv.view.stage, 'write'); assert.strictEqual(tv.view.progress.length, 3);
  assert.strictEqual(late.state.me.teamId, 't2'); log('الهوست قبله: دخل فريقه وينتظر الجولة الجاية بدون ما تتأثر الجولة');
  ps[1].send({ t: 'p:act', type: 'write', data: { text: 'خرطي' } }); ps[2].send({ t: 'p:act', type: 'write', data: { text: 'سوالف' } });
  await tv.until(() => tv.view.stage === 'vote'); host.send({ t: 'h:forceEnd' }); await tv.until(() => tv.game.stage === 'reveal');
  host.send({ t: 'h:next' }); await late.until(() => late.game.participant === true && late.view && late.view.stage === 'write' && late.view.me); assert.strictEqual(tv.view.progress.length, 4); log('الجولة الثانية: المنضم يلعب');
  host.send({ t: 'h:endGame' }); await host.until(() => !host.game);

  // إلغاء الطلب وقطع الاتصال ينظفون القائمة
  const y = await new Client().open(); y.send({ t: 'player:request', code, name: 'متردد' }); await host.until(() => host.state.requests.length === 1);
  y.send({ t: 'player:cancel' }); await host.until(() => host.state.requests.length === 0);
  y.send({ t: 'player:request', code, name: 'متردد' }); await host.until(() => host.state.requests.length === 1); y.ws.close(); await host.until(() => host.state.requests.length === 0); log('إلغاء الطلب أو قطع الاتصال يشيله من عند الهوست');

  // إنجاز يطلع للكل وينحفظ جنب الاسم
  host.send({ t: 'h:startGame', gameId: 'ratibha' }); await host.until(() => host.game && host.game.guide); host.send({ t: 'h:skipIntro' }); await tv.until(() => tv.view && tv.view.tiles);
  const words = require('../games/ratibha/ratibha.rules').words, tiles = tv.view.tiles, sig = (a) => [...a].sort().join('');
  const word = words.find((w) => sig(w.word) === sig(tiles.map((t) => t.ch))).word, used = new Set();
  const order = [...word].map((ch) => { const t = tiles.find((z) => z.ch === ch && !used.has(z.i)); used.add(t.i); return t.i; });
  [...ps, late].slice(0, 3).forEach((c) => c.send({ t: 'p:act', type: 'submit', data: { order } }));
  await tv.until(() => tv.game.stage === 'reveal'); const id = ps[0].welcome.playerId;
  assert.deepStrictEqual(tv.game.roundResult.achievements[id], ['ratibha:rocket']); assert.strictEqual(tv.state.room.achievements[id]['ratibha:rocket'], 1);
  await late.until(() => late.alerts.some((a) => a.kind === 'award')); await sleep(80); assert.strictEqual(late.alerts.filter((a) => a.kind === 'award').length, 1, 'تنبيه واحد مجمع');
  assert.ok(host.welcome.cfg.achievements['ratibha:rocket'].label && !JSON.stringify(host.welcome.cfg.achievements).includes('need')); log('الإنجاز:', late.alerts.find((a) => a.kind === 'award').msg);

  console.log('\n✅ محاكاة الشرح والانضمام والإنجازات نجحت'); process.exit(0);
}
main().catch((e) => { console.error('\n❌ فشل:', e); process.exit(1); });
