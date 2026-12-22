/** محاكاة شبكية كاملة لـ «إلقطها» و«جرّهم» عبر الخادم الحقيقي (الهوست + الشاشة + اللاعبون) */
const assert = require('assert');
const { server } = require('../server/index');
let port;
class Client {
  constructor(name) { this.name = name; this.state = null; this.raw = []; this.waiters = []; }
  async open() {
    this.ws = new WebSocket(`ws://localhost:${port}`);
    this.ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.t === 'state') { this.state = m; this.raw.push(e.data); } else if (m.t === 'welcome') this.welcome = m; else if (m.t === 'error') this.error = m.msg;
      this.waiters = this.waiters.filter((w) => !w());
    };
    await new Promise((r) => (this.ws.onopen = r));
  }
  send(o) { this.ws.send(JSON.stringify(o)); }
  act(type, data) { this.send({ t: 'p:act', type, data }); }
  hostAct(type, data) { this.send({ t: 'h:gameAct', type, data }); }
  until(fn, ms = 4000) {
    return new Promise((res, rej) => {
      const check = () => { try { if (fn(this)) { res(); return true; } } catch (e) {} return false; };
      if (check()) return;
      this.waiters.push(check);
      setTimeout(() => rej(new Error(`timeout (${this.name}) ${JSON.stringify(this.state && this.state.game && { s: this.state.game.stage, v: this.state.game.view && (this.state.game.view.stage || this.state.game.view.phase) })}`)), ms);
    });
  }
  get game() { return this.state && this.state.game; }
  get view() { return this.game && this.game.view; }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log('  ✓', ...a);

async function main() {
  await new Promise((r) => server.listen(0, r));
  port = server.address().port;
  require('../config/platform.config').flow.roundIntroSeconds = 0.05;
  Object.assign(require('../games/jurhum/jurhum.rules').seconds, { announce: 0.15, rejected: 0.15 });   // شاشات التحديد/«مرفوضة» قصيرة للاختبار
  const host = new Client('host'); await host.open(); host.send({ t: 'host:create' }); await host.until(() => host.welcome);
  const code = host.welcome.code;
  const tv = new Client('tv'); await tv.open(); tv.send({ t: 'tv:join', code }); await tv.until(() => tv.welcome);
  const ps = [];
  for (const n of ['سالم', 'ناصر', 'فهد', 'بدر', 'تركي', 'مشعل']) {
    const c = new Client(n); await c.open(); c.send({ t: 'player:join', code, name: n, avatar: 'bolt' }); await c.until(() => c.welcome); ps.push(c);
  }
  await host.until(() => host.state.room.players.length === 6 && host.state.room.players.every((p) => p.online));
  const idOf = (c) => c.welcome.playerId;

  /* ═════ إلقطها ═════ */
  host.send({ t: 'h:setTeamCount', n: 1 }); await host.until(() => host.state.room.teams.length === 1);
  host.error = null; host.send({ t: 'h:startGame', gameId: 'ilqatha' }); await host.until(() => host.error);
  assert.ok(/فرق/.test(host.error)); log('إلقطها: ترفض البدء بلا فرق —', host.error);
  host.send({ t: 'h:setTeamCount', n: 3 }); await host.until(() => host.state.room.teams.length === 3);
  // فريق من لاعب واحد مرفوض، والفريق من 3 مقبول
  [0, 1, 2].forEach((i) => host.send({ t: 'h:assign', playerId: idOf(ps[i]), teamId: 't1' }));
  [3, 4].forEach((i) => host.send({ t: 'h:assign', playerId: idOf(ps[i]), teamId: 't2' }));
  host.send({ t: 'h:assign', playerId: idOf(ps[5]), teamId: 't3' });
  await host.until(() => host.state.room.players.filter((p) => p.teamId === 't3').length === 1);
  host.error = null; host.send({ t: 'h:startGame', gameId: 'ilqatha' }); await host.until(() => host.error);
  assert.ok(/لاعبين/.test(host.error)); log('إلقطها: ترفض فريقاً أقل من لاعبين —', host.error);
  host.send({ t: 'h:assign', playerId: idOf(ps[5]), teamId: 't2' });
  host.send({ t: 'h:setTeamCount', n: 2 }); await host.until(() => host.state.room.teams.length === 2);
  await host.until(() => host.state.room.players.filter((p) => p.teamId === 't2').length === 3);
  host.error = null; host.send({ t: 'h:startGame', gameId: 'ilqatha' });
  await host.until(() => host.game && host.game.id === 'ilqatha' && host.game.stage === 'play' && host.view);
  const byId = Object.fromEntries(ps.map((p) => [idOf(p), p]));

  // الجولة 1: رفض ثم قبول ثم نجاح
  let v = host.view;
  const giver = byId[v.giverId]; const mates = v.guesserIds.map((i) => byId[i]);
  assert.ok(host.view.word, 'الهوست يرى الكلمة');
  await tv.until(() => tv.view && tv.view.turn === 1); await Promise.all(ps.map((p) => p.until(() => p.view && p.view.turn === 1)));
  assert.ok(!JSON.stringify(tv.view).includes(host.view.word), 'الشاشة لا ترى الكلمة');
  giver.act('clue', { text: 'كلمتين اثنتين' }); await sleep(60);
  assert.strictEqual(host.view.phase, 'clue'); log('إلقطها: رفض مدخل من أكثر من كلمة');
  const w = host.view.word;
  giver.act('clue', { text: 'فنجانان' });
  await host.until(() => host.view.phase === 'review');
  assert.strictEqual(host.view.pending, 'فنجانان');
  tv.raw.slice(-3).concat(mates.map((m) => m.raw[m.raw.length - 1])).forEach((r) => assert.ok(!r.includes('فنجانان') && !r.includes(w), 'تسرّب التلميح/الكلمة قبل الموافقة'));
  await tv.until(() => tv.view.timer && tv.view.timer.paused === true);
  const rem = tv.view.timer.remainingMs;
  await sleep(120);
  host.hostAct('reject');
  await host.until(() => host.view.phase === 'clue' && host.view.rejects === 1);
  await tv.until(() => tv.view.phase === 'clue' && tv.view.timer && tv.view.timer.endsAt);
  assert.ok(tv.view.timer.endsAt - tv.state.now >= rem - 300 && tv.view.timer.endsAt - tv.state.now <= rem + 50, 'استُكمل المؤقت بالمتبقي');
  assert.strictEqual(tv.view.clues.length, 0);
  log('إلقطها: رفض الهوست يستكمل المؤقت ولا يكشف التلميح');
  giver.act('clue', { text: 'دلّة' });
  await host.until(() => host.view.phase === 'review'); host.hostAct('approve');
  await tv.until(() => tv.view.phase === 'guess' && tv.view.clues.length === 1 && tv.view.clues[0].text === 'دلّة');
  log('إلقطها: قبول الهوست يكشف التلميح ويبدأ التخمين');
  mates[0].act('guess', { text: w });
  await host.until(() => host.game.stage === 'reveal');
  assert.ok(host.game.roundResult.deltas[idOf(giver)] > 0 && host.game.roundResult.deltas[idOf(mates[0])] > 0);
  await tv.until(() => tv.view.word === w); log('إلقطها: نجاح التخمين ونقاط وكشف');

  host.send({ t: 'h:next' });
  await host.until(() => host.game.stage === 'play' && host.game.round === 2 && host.view.phase === 'clue');
  // فشل التخمين → الفريق التالي مع تراكم التلميحات
  v = host.view; const t1 = v.teamId; const g2 = byId[v.giverId]; const guessers2 = v.guesserIds.map((i) => byId[i]);
  g2.act('clue', { text: 'مشروب' }); await host.until(() => host.view.phase === 'review'); host.hostAct('approve');
  await host.until(() => host.view.phase === 'guess');
  guessers2.forEach((g) => g.act('guess', { text: 'خطأ' + Math.random().toString(36).slice(2, 5).replace(/\d/g, 'ب') }));
  await host.until(() => host.view.teamId !== t1 && host.view.phase === 'clue', 3000);
  assert.strictEqual(host.view.clues.length, 1);
  log('إلقطها: فشل التخمين ينقل الدور مع تراكم التلميح');
  host.send({ t: 'h:endGame' }); await host.until(() => !host.game);

  /* ═════ جرّهم ═════ */
  host.send({ t: 'h:setTeamCount', n: 1 }); await host.until(() => host.state.room.teams.length === 1);
  host.send({ t: 'h:startGame', gameId: 'jurhum' });
  await host.until(() => host.game && host.game.id === 'jurhum' && host.view && host.view.stage === 'announce');
  await tv.until(() => tv.view && tv.view.stage === 'announce'); log('جرّهم: شاشة منتصف «الآن تحديد الرئيس ونائبه» —', host.view.phaseLabel);
  await host.until(() => host.view.stage === 'nominate');
  const sync = () => Promise.all(ps.map((p) => p.until(() => p.view && p.view.me && p.view.stage === host.view.stage && p.view.round === host.view.round && p.view.presidentId === host.view.presidentId)));
  await sync();
  const me = (c) => c.view.me;
  const crimN = ps.filter((c) => me(c).role === 'criminal').length;
  assert.strictEqual(crimN, 2); log('جرّهم: 6 لاعبين → مجرمان بالصيغة');
  assert.ok(!JSON.stringify(tv.view).includes('"role"') && !JSON.stringify(host.view).includes('"hand"'));
  // رفضان: «مرفوضة» ثم «جاري تحديد رئيس جديد ونائبه» ثم رئيس جديد؛ الثالث يختار نائبه بلا تصويت
  const seenP = [];
  for (let i = 0; i < 2; i++) {
    await sync();
    const P = byId[host.view.presidentId]; seenP.push(idOf(P));
    P.act('nominate', { id: me(P).nominees[0] });
    await host.until(() => host.view.stage === 'vote'); await sync();
    await tv.until(() => tv.view.stage === 'vote' && tv.view.assistantId);
    ps.filter((c) => me(c).canVote).forEach((c) => c.act('vote', { accept: false }));
    await tv.until(() => tv.view.stage === 'rejected'); assert.strictEqual(tv.view.phaseLabel, 'مرفوضة');
    await tv.until(() => tv.view.stage === 'announce' && tv.view.announceKind === 'reselect');
    await host.until(() => host.view.stage === 'nominate');
  }
  assert.strictEqual(new Set(seenP).size, 2);
  log('جرّهم: رفضان متتاليان — «مرفوضة» ثم «جاري تحديد رئيس جديد ونائبه»');
  await sync();
  const P3 = byId[host.view.presidentId]; assert.strictEqual(me(P3).nominees.length, 5);
  P3.act('nominate', { id: me(P3).nominees[0] });
  await host.until(() => host.view.stage === 'discard1'); await sync();
  assert.strictEqual(host.view.lastVote.forced, true); log('جرّهم: الرفض الثاني ← نائب بلا تصويت');
  assert.strictEqual(me(P3).hand.length, 3);
  P3.act('discard', { index: 0 });
  await host.until(() => host.view.stage === 'discard2'); await sync();
  const A = byId[host.view.assistantId]; assert.strictEqual(me(A).hand.length, 2);
  A.act('discard', { index: 0 });
  await host.until(() => host.game.stage === 'reveal');
  assert.ok(host.view.result.enacted); await tv.until(() => tv.view.result && tv.view.result.enacted);
  if (!host.view.result.over) { assert.strictEqual(tv.view.discussion.total, 120000); log('جرّهم: إعلان البطاقة —', host.view.result.enacted, '— ونقاش 120 ث'); }
  if (!host.view.result.over) {
    host.send({ t: 'h:next' });
    await host.until(() => host.game.round === 2 && ['announce', 'pen_peek', 'pen_kill', 'pen_expel'].includes(host.view.stage));
    log('جرّهم: الجولة التالية —', host.view.stage);
  }
  host.send({ t: 'h:endGame' }); await host.until(() => !host.game);
  log('عزل الحالة: العودة للوبي بلا أثر');
  console.log('\n✅ محاكاة اللعبتين الجديدتين نجحت');
  process.exit(0);
}
main().catch((e) => { console.error('\n❌ فشل:', e); process.exit(1); });
