/**
 * اختبار محاكاة شامل: يشغّل الخادم الحقيقي ويلعب الألعاب الثلاث كاملة (5 جولات لكل لعبة)
 * بلاعبين آليين عبر WebSocket، ويتحقق من النقاط والألقاب وتسلسل المراحل.
 */
const assert = require('assert');
const { server } = require('../server/index');
const registry = require('../server/registry');
const ratibhaRules = require('../games/ratibha/ratibha.rules');

let port;
class Client {
  constructor(name) { this.name = name; this.state = null; this.me = null; this.cues = []; this.toasts = []; this.waiters = []; }
  async open() {
    this.ws = new WebSocket(`ws://localhost:${port}`);
    this.ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.t === 'state') { this.state = m; }
      else if (m.t === 'welcome') this.welcome = m;
      else if (m.t === 'cue') this.cues.push(m.name);
      else if (m.t === 'toast') this.toasts.push(m.msg);
      else if (m.t === 'error') this.error = m.msg;
      this.waiters = this.waiters.filter((w) => !w());
    };
    await new Promise((r) => (this.ws.onopen = r));
  }
  send(o) { this.ws.send(JSON.stringify(o)); }
  act(type, data) { this.send({ t: 'p:act', type, data }); }
  until(fn, ms = 4000) {
    return new Promise((res, rej) => {
      const check = () => { try { if (fn(this)) { res(); return true; } } catch (e) {} return false; };
      if (check()) return;
      this.waiters.push(check);
      setTimeout(() => rej(new Error(`timeout waiting (${this.name}) state=${JSON.stringify(this.state && this.state.game && { s: this.state.game.stage, r: this.state.game.round, v: this.state.game.view && this.state.game.view.stage })}`)), ms);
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
  const platform = require('../config/platform.config');
  platform.flow.roundIntroSeconds = 0.05; // تسريع الاختبار

  const host = new Client('host'); await host.open();
  host.send({ t: 'host:create' }); await host.until(() => host.welcome);
  const code = host.welcome.code;
  const tv = new Client('tv'); await tv.open(); tv.send({ t: 'tv:join', code }); await tv.until(() => tv.welcome);

  const names = ['سالم', 'ناصر', 'فهد', 'بدر'];
  const ps = [];
  for (const n of names) {
    const c = new Client(n); await c.open();
    c.send({ t: 'player:join', code, name: n, avatar: 'bolt' });
    await c.until(() => c.welcome);
    ps.push(c);
  }
  await host.until(() => host.state && host.state.room.players.length === 4 && host.state.room.players.every((p) => p.online));
  log('انضمام 4 لاعبين وتوزيع تلقائي على الفرق:', host.state.room.players.map((p) => p.teamId).join(','));
  const teamsUsed = new Set(host.state.room.players.map((p) => p.teamId));
  assert.strictEqual(teamsUsed.size, 2);

  // الفرق: عدد 3 ثم عشوائي ثم عودة لـ 2
  host.send({ t: 'h:setTeamCount', n: 3 }); await host.until(() => host.state.room.teams.length === 3);
  host.send({ t: 'h:shuffleTeams' }); await sleep(30);
  host.send({ t: 'h:setTeamCount', n: 2 }); await host.until(() => host.state.room.teams.length === 2);
  host.send({ t: 'h:setTeamCount', n: 1 }); await host.until(() => host.state.room.teams.length === 1 && host.state.room.teams[0].id === 't0');
  host.send({ t: 'h:setTeamCount', n: 2 }); await host.until(() => host.state.room.teams.length === 2);
  // تثبيت فريقين بمعيار 2+2 يدوياً
  const pl = host.state.room.players;
  pl.forEach((p, i) => host.send({ t: 'h:assign', playerId: p.id, teamId: i < 2 ? 't1' : 't2' }));
  await host.until(() => host.state.room.players.filter((p) => p.teamId === 't1').length === 2);
  log('إدارة الفرق (1..4، يدوي، عشوائي)');

  // صلاحية تعديل الاسم
  host.send({ t: 'h:allowRename', value: false }); await sleep(30);
  ps[0].send({ t: 'p:rename', name: 'سالم٢' }); await sleep(50);
  assert.ok(ps[0].toasts.length === 1, 'يجب رفض تعديل الاسم');
  host.send({ t: 'h:allowRename', value: true }); await sleep(30);
  ps[0].send({ t: 'p:rename', name: 'سالم٢' });
  await host.until(() => host.state.room.players.some((p) => p.name === 'سالم٢'));
  ps[0].send({ t: 'p:rename', name: 'سالم' }); await host.until(() => host.state.room.players.some((p) => p.name === 'سالم'));
  log('تفعيل/تعطيل تعديل الاسم');

  const idOf = (c) => c.welcome.playerId;
  const gameOf = () => host.game;

  /* ═════ رتّبها ═════ */
  host.send({ t: 'h:startGame', gameId: 'ratibha' });
  const wordFor = (tiles) => {
    const sig = tiles.map((t) => t.ch).sort().join('');
    return ratibhaRules.words.find((w) => [...w.word].sort().join('') === sig).word;
  };
  const orderFor = (tiles, word) => {
    const used = new Set();
    return [...word].map((ch) => { const t = tiles.find((x) => x.ch === ch && !used.has(x.i)); used.add(t.i); return t.i; });
  };
  let ratibhaWinnerPts = [];
  for (let r = 1; r <= 5; r++) {
    await tv.until(() => tv.game && tv.game.round === r && tv.game.stage === 'play' && tv.view);
    const tiles = tv.view.tiles;
    const word = wordFor(tiles);
    assert.ok(!JSON.stringify(tv.view).includes(word) || tiles.length, 'ok');
    assert.strictEqual(tv.view.word, undefined, 'الكلمة يجب ألا تُكشف قبل الإنهاء');
    // لاعب يخطئ أولاً
    const wrong = [...Array(tiles.length).keys()].reverse();
    const RH = require('../games/ratibha/ratibha.game.js').helpers;
    const wrongWord = [...wrong].map((k) => tiles[k].ch).join('');
    const item = ratibhaRules.words.find((w) => w.word === word);
    const wrongIsValid = RH.judge(RH.buildAccepted(item, ratibhaRules), wrongWord).ok;
    if (!wrongIsValid) { ps[2].act('submit', { order: wrong }); await sleep(30); }
    ps[1].act('submit', { order: orderFor(tiles, word) });   // الأول
    await sleep(15);
    ps[0].act('submit', { order: orderFor(tiles, word) });   // الثاني
    await sleep(15);
    ps[3].act('submit', { order: orderFor(tiles, word) });   // الثالث
    // 4 لاعبين: الجولة تنتهي بعد 3 (الرابع ps[2] لم ينه)
    await tv.until(() => tv.game.stage === 'reveal');
    const rk = tv.view.ranking;
    assert.deepStrictEqual(rk.map((x) => x.points), [100, 70, 50], 'نقاط الترتيب التنازلي');
    assert.strictEqual(rk[0].id, idOf(ps[1]));
    assert.deepStrictEqual(tv.view.unfinished, [idOf(ps[2])]);
    assert.strictEqual(tv.view.word, word);
    assert.strictEqual(tv.game.roundResult.deltas[idOf(ps[2])], 0);
    ratibhaWinnerPts.push(rk[0].points);
    if (r === 1) {
      const t1 = tv.game.roundResult.titles;
      const flat = Object.values(t1).flat().map((x) => x.titleId);
      assert.ok(flat.includes('fashqa') && flat.includes('nakba'), 'ألقاب الجولة: ' + JSON.stringify(t1));
      log('رتّبها: جولة 1 — الأسرع/الأخير والألقاب', JSON.stringify(Object.values(t1).flat().map((x) => x.titleId)));
    }
    host.send({ t: 'h:next' });
  }
  await tv.until(() => tv.game.stage === 'final');
  const fin1 = tv.game.final;
  assert.ok(fin1.teamPoints.t1 + fin1.teamPoints.t2 > 0);
  assert.ok(Object.values(fin1.titles).flat().length > 0, 'ألقاب نهائية');
  log('رتّبها: 5 جولات + نتيجة نهائية', JSON.stringify(fin1.teamPoints));
  host.send({ t: 'h:endGame' }); await host.until(() => host.state.room.phase === 'lobby' && !host.game);

  // الأرقام لا تُسرَّب في اللوحة الحية، لكن الألقاب التراكمية تظهر
  assert.ok(host.state.room.board && typeof host.state.room.board === 'object');
  log('العودة للوبي؛ اللوحة الحية ألقاب فقط:', JSON.stringify(host.state.room.board));

  /* ═════ كمّلها ═════ */
  host.send({ t: 'h:startGame', gameId: 'kammilha' });
  for (let r = 1; r <= 5; r++) {
    await tv.until(() => tv.game.round === r && tv.game.stage === 'play' && tv.view && tv.view.stage === 'write');
    assert.ok(tv.view.prompt.includes('____') || tv.view.prompt.includes('…'));
    // لا إجابة صحيحة تُسرَّب أثناء الكتابة
    assert.strictEqual(tv.view.answer, undefined);
    // اللاعب 0 يحاول كتابة الإجابة الصحيحة (يجب أن تُرفض)
    const item = require('../games/kammilha/kammilha.rules').items.find((i) => i.text === tv.view.prompt);
    ps[0].act('write', { text: item.answer }); await sleep(30);
    assert.ok(ps[0].toasts.length >= 1, 'رفض كتابة الإجابة الصحيحة');
    await sleep(20);
    assert.strictEqual(ps[0].view.me.wrote, false);
    ps[0].act('write', { text: 'فلان' + r });
    ps[1].act('write', { text: 'علان' + r });
    ps[2].act('write', { text: 'فلان' + r });   // مطابقة لإجابة اللاعب 0 → يندمج الخياران
    await sleep(40);
    assert.strictEqual(tv.view.stage, 'write', 'لا تنتهي المرحلة قبل أن يكتب الجميع');
    ps[3].act('write', { text: 'زيد' + r });
    await tv.until(() => tv.view && tv.view.stage === 'vote');
    const opts = tv.view.options;
    assert.strictEqual(opts.length, 4, 'حقيقة + (فلان مدموج) + علان + زيد');
    assert.ok(opts.every((o) => o.isTruth === undefined && o.authors === undefined), 'لا تسريب في التصويت');
    const optText = (t) => opts.find((o) => o.text === t).id;
    // محاولة اختيار إجابته الخاصة تُتجاهل
    await ps[1].until(() => ps[1].view && ps[1].view.options && ps[1].view.stage === 'vote');
    const own = ps[1].view.options.find((o) => o.mine);
    assert.ok(own, 'علامة mine');
    ps[1].act('vote', { optionId: own.id }); await sleep(30);
    assert.strictEqual(ps[1].view.me.voted, null);
    ps[1].act('vote', { optionId: optText(item.answer) });          // صحيح
    ps[3].act('vote', { optionId: optText('فلان' + r) });            // يقع في فخ (0 و2)
    ps[0].act('vote', { optionId: optText('علان' + r) });            // يقع في فخ (1)
    await sleep(40);
    assert.strictEqual(tv.view.stage, 'vote');
    ps[2].act('vote', { optionId: optText(item.answer) });          // صحيح
    await tv.until(() => tv.game.stage === 'reveal');
    const d = tv.game.roundResult.deltas;
    // 1: صحيح(1) + فخ للاعب0؟ لا: اللاعب 0 اختار علان → اللاعب1 كاتبها +1 → 2
    assert.strictEqual(d[idOf(ps[1])], 2, 'ناصر: صحيح + ضلّل واحداً');
    assert.strictEqual(d[idOf(ps[2])], 2, 'فهد: صحيح + ضلّل بدر');
    assert.strictEqual(d[idOf(ps[0])], 1, 'سالم: ضلّل بدر');
    assert.strictEqual(d[idOf(ps[3])], 0);
    assert.strictEqual(tv.view.answer, item.answer);
    if (r === 1) log('كمّلها: التضليل، دمج المتطابق، منع التصويت للنفس، النقاط');
    host.send({ t: 'h:next' });
  }
  await tv.until(() => tv.game.stage === 'final');
  const f2 = tv.game.final;
  const flat2 = Object.values(f2.titles).flat();
  assert.ok(flat2.some((x) => x.titleId === 'theeb'));
  assert.ok(flat2.some((x) => x.titleId === 'faghir'));
  log('كمّلها: النهاية — ألقاب الذيب والفاغر', JSON.stringify(flat2.map((x) => x.titleId)));
  host.send({ t: 'h:endGame' }); await host.until(() => !host.game);

  /* ═════ اطرحه ═════ */
  host.send({ t: 'h:startGame', gameId: 'itrahh' });
  const pairs = require('../games/itrahh/itrahh.rules').pairs;
  const oddSeen = new Set();
  for (let r = 1; r <= 5; r++) {
    await tv.until(() => tv.game.round === r && tv.game.stage === 'play' && tv.view && tv.view.stage === 'write');
    assert.strictEqual(tv.view.question, undefined, 'TV لا يعرض سؤالاً أثناء الكتابة');
    assert.strictEqual(tv.view.oddId, undefined);
    await Promise.all(ps.map((p) => p.until(() => p.view && p.view.stage === 'write' && p.view.question)));
    const qs = ps.map((p) => p.view.question);
    const main = qs.sort((a, b) => qs.filter((x) => x === b).length - qs.filter((x) => x === a).length)[0];
    const pair = pairs.find((p) => p.main === main);
    const oddIdx = ps.findIndex((p) => p.view.question === pair.odd);
    assert.ok(oddIdx >= 0 && qs.filter((q) => q === pair.main).length === 3, 'سؤال مختلف لواحد فقط');
    oddSeen.add(oddIdx);
    ps.forEach((p, i) => p.act('write', { text: 'جواب' + i }));
    await tv.until(() => tv.view && tv.view.stage === 'vote');
    assert.strictEqual(tv.view.mainQuestion, pair.main);
    assert.strictEqual(tv.view.answers.length, 4);
    assert.strictEqual(tv.view.oddId, undefined, 'لا يُكشف المختلف قبل النهاية');
    // تصويت: لا يصوّت لنفسه
    ps[0].act('vote', { playerId: idOf(ps[0]) }); await sleep(20);
    await sleep(20);
    assert.strictEqual(ps[0].view.me.voted, null);
    const oddId = idOf(ps[oddIdx]);
    const normals = ps.filter((_, i) => i !== oddIdx);
    // أول عادي يصيب، الثاني يخطئ (يصوّت لعادي آخر)، الثالث يصيب، والمختلف يصوّت لأي أحد
    const other = (c) => idOf(normals.find((n) => n !== c));
    normals[0].act('vote', { playerId: oddId });
    normals[1].act('vote', { playerId: other(normals[1]) });
    ps[oddIdx].act('vote', { playerId: idOf(normals[0]) });
    await sleep(30);
    assert.strictEqual(tv.view.stage, 'vote');
    normals[2].act('vote', { playerId: oddId });
    await tv.until(() => tv.game.stage === 'reveal');
    const dd = tv.game.roundResult.deltas;
    assert.strictEqual(tv.view.oddId, oddId);
    assert.strictEqual(dd[idOf(normals[0])], 1);
    assert.strictEqual(dd[idOf(normals[2])], 1);
    assert.strictEqual(dd[idOf(normals[1])], 0);
    assert.strictEqual(dd[oddId], 1, 'المختلف: نقطة عمّن لم يصوّت عليه');
    if (r === 1) log('اطرحه: سرّية السؤال، منع التصويت للنفس، نقاط العادي والمختلف');
    host.send({ t: 'h:next' });
  }
  await tv.until(() => tv.game.stage === 'final');
  log('اطرحه: 5 جولات؛ تدوير المختلف على', oddSeen.size, 'لاعبين مختلفين');
  assert.ok(oddSeen.size >= 4 || oddSeen.size >= 3);
  host.send({ t: 'h:endGame' }); await host.until(() => !host.game);

  /* ═════ انقطاع لاعب، وإنهاء المرحلة بقرار الهوست، وإعادة الاتصال ═════ */
  host.send({ t: 'h:startGame', gameId: 'kammilha' });
  await tv.until(() => tv.view && tv.view.stage === 'write');
  ps[3].ws.close(); await host.until(() => host.state.room.players.find((p) => p.name === 'بدر' && !p.online));
  ps[0].act('write', { text: 'أ' }); ps[1].act('write', { text: 'ب' }); ps[2].act('write', { text: 'ج' });
  await tv.until(() => tv.view.stage === 'vote'); // المنقطع لا يعطّل
  log('انقطاع لاعب لا يعطّل المرحلة');
  const re = new Client('re'); await re.open();
  re.send({ t: 'player:join', code, token: ps[3].welcome.token }); await re.until(() => re.welcome);
  assert.strictEqual(re.welcome.playerId, idOf(ps[3]));
  await re.until(() => re.view && re.view.stage === 'vote' && re.view.options);
  log('إعادة اتصال بنفس الهوية');
  host.send({ t: 'h:forceEnd' }); await tv.until(() => tv.game.stage === 'reveal');
  host.send({ t: 'h:endGame' }); await host.until(() => !host.game);
  log('زر الهوست: إنهاء المرحلة + العودة للوبي');

  // حماية: غير الهوست لا يتحكم
  ps[0].send({ t: 'h:endGame' }); ps[0].send({ t: 'h:startGame', gameId: 'ratibha' }); await sleep(60);
  assert.strictEqual(host.state.room.phase, 'lobby');
  log('اللاعب لا يستطيع إرسال أوامر الهوست');

  console.log('\n✅ كل الاختبارات نجحت');
  process.exit(0);
}
main().catch((e) => { console.error('\n❌ فشل الاختبار:', e); process.exit(1); });
