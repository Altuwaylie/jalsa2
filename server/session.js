/**
 * GameSession — محرك اللعبة: يدير الجولات والمراحل والنقاط والألقاب بشكل موحد،
 * ويمرر لكل لعبة كائن ctx (عقد وحدة اللعبة). الألعاب لا تتعامل مع الشبكة ولا الغرفة مباشرة.
 *
 * مراحل المحرك (stage): intro → play → reveal → (intro … ) → final
 * أول intro في كل لعبة هو شاشة الشرح (guide): تطول أكثر، وتنتهي بدري لو الكل ضغط «فهمت» أو الهوست بدا.
 * اللاعب اللي ينقبل واللعبة شغالة ينتظر في waiting ويدخل مع بداية أقرب جولة بدون ما توقف اللعبة.
 */
const { Ledger, computeTitles } = require('./ledger');
const { evaluate } = require('./achievements');
const career = require('./career');
const seen = require('./seen');
const { earn } = require('./boast');
const { shuffle, plain } = require('./util');

const REQUIRED_INSTANCE = ['startRound', 'onAction', 'view', 'forceEnd'];

/** نصوص المراجعة تطلع للاعبين بدون تشكيل ولا عبارات ثقيلة (إجابات اللاعبين نفسها ما تنلمس في بقية الحقول) */
function tidy(v) {
  if (v && Array.isArray(v.review)) v.review = v.review.map((r) => (r && (r.text !== undefined || r.reason !== undefined) ? { ...r, text: plain(r.text), reason: plain(r.reason) } : tidyRatibha(r)));
  return v;
}
/** مراجعة رتبها شكلها مختلف: accepted و rejected لكل لاعب */
const tidyRatibha = (r) => (!r ? r : { ...r, accepted: r.accepted && { ...r.accepted, reason: plain(r.accepted.reason) }, rejected: (r.rejected || []).map((x) => ({ ...x, reason: plain(x.reason) })) });

class GameSession {
  constructor(room, mod, participantIds) {
    this.room = room;
    this.mod = mod;
    this.rules = mod.rules;
    this.platform = room.platform;
    this.participants = new Set(participantIds);
    this.waiting = new Set();       // دخلوا أثناء اللعبة وينتظرون الجولة الجاية
    this.ready = new Set();         // ضغطوا «فهمت» في شاشة الشرح
    this.guide = false;
    this.earned = new Set();        // إنجازات طلعت في هذي اللعبة (بدون تكرار)
    this.specials = new Map();      // id الإنجاز → لاعبينه، لعرضها في شاشة النهاية
    this.round = 0;
    this.totalRounds = mod.rules.rounds;
    this.stage = 'intro';
    this.deadline = null;
    this.gameLedger = new Ledger();
    this.roundLedger = new Ledger();
    this.roundResult = null;
    this.final = null;
    this.timers = new Set();
    this.autoTimer = null;
    this.auto = null;               // عداد الجولة الجاية: { endsAt, total, held }
    this.disposed = false;
    this.instance = mod.createInstance(this._makeCtx());
    for (const m of REQUIRED_INSTANCE) {
      if (typeof this.instance[m] !== 'function') throw new Error(`[عقد اللعبة] ${mod.id}: الدالة ${m} مفقودة في الكائن المنشأ`);
    }
  }

  /* ───────── عقد اللعبة: ما تستطيع اللعبة استدعاءه ───────── */
  _makeCtx() {
    const s = this;
    return {
      rules: s.rules,
      platform: s.platform,
      get round() { return s.round; },
      get totalRounds() { return s.totalRounds; },
      participants: () => [...s.participants].filter((id) => s.room.players.has(id)),
      active: () => s.active(),
      player: (id) => {
        const p = s.room.players.get(id);
        return p ? { id: p.id, name: p.name, avatar: p.avatar, teamId: p.teamId } : null;
      },
      now: () => Date.now(),
      random: () => Math.random(),
      teams: () => s.room.teamMembers(s.participants).map((t) => ({ ...t, members: t.members.filter((id) => s.participants.has(id)) })),
      setTotalRounds: (n) => { s.totalRounds = Math.max(s.round, Math.min(s.rules.rounds, n)); },
      award: (pid, pts) => s.award(pid, pts),
      stat: (pid, key, val) => s.stat(pid, key, val),
      setTimer: (fn, ms) => s.setTimer(fn, ms),
      clearTimer: (h) => { clearTimeout(h); s.timers.delete(h); },
      update: () => s.room.broadcast(),
      cue: (name, opts) => s.room.cue(name, opts),
      notify: (pid, msg, kind) => s.room.toast(pid, msg, kind),
      finishRound: () => s.finishRound(),
      takeItems: (list, n, keyFn) => s.takeItems(list, n, keyFn),
      memory: s.room.memoryFor(s.mod.id),
      /** الهوست يلعب معهم؟ وقتها ما ينعطى أسرار، واللعبة تحكم بنفسها بدل قراراته */
      get hostPlays() { return s.hostPlays(); },
    };
  }

  active() {
    return [...this.participants].filter((id) => { const p = this.room.players.get(id); return p && p.online; });
  }

  /** الهوست مشارك في هذي اللعبة (أو داخل الجولة الجاية) */
  hostPlays() { const id = this.room.hostPid; return !!id && (this.participants.has(id) || this.waiting.has(id)); }

  award(pid, pts) {
    const sc = this.platform.scoring;
    const w = (sc.globalMultiplier || 1) * (this.rules.gameWeight || 1);
    const v = Number((pts * w).toFixed(sc.roundDecimals || 0));
    this.roundLedger.addPoints(pid, v);
    this.gameLedger.addPoints(pid, v);
    if (sc.persistTotals) this.room.ledger.addPoints(pid, v);
  }
  stat(pid, key, val = 1) {
    this.roundLedger.addStat(pid, key, val);
    this.gameLedger.addStat(pid, key, val);
    if (this.platform.scoring.persistTotals) this.room.ledger.addStat(pid, key, val);
  }
  setTimer(fn, ms) {
    const h = setTimeout(() => {
      this.timers.delete(h);
      if (this.disposed) return;
      try { fn(); } catch (e) { console.error('[timer]', e); }
      if (!this.disposed) this.room.broadcast();                 // أي مؤقت لعبة يغير الحالة يبث فورا للجميع
    }, ms);
    this.timers.add(h);
    return h;
  }
  _clearTimers() { for (const h of this.timers) clearTimeout(h); this.timers.clear(); }

  takeItems(list, n, keyFn = (x) => JSON.stringify(x)) {
    const used = this.room.usedFor(this.mod.id);
    let pool = list.filter((x) => !used.has(keyFn(x)));
    if (pool.length < n) { used.clear(); pool = [...list]; }
    const out = seen.choose(pool, n, keyFn, this.mod.id, [...this.room.players.values()].filter((p) => p.online));
    out.forEach((x) => used.add(keyFn(x)));
    this.shown = [...(this.shown || []), ...out.map((x) => seen.print(keyFn(x)))];
    return out;
  }
  /** بعد الكشف: كل جهاز يحفظ بصمة اللي مر عليه، عشان ما يتكرر في جلسة ثانية */
  _keepSeen() {
    const list = this.shown || []; this.shown = [];
    if (list.length) for (const p of this.room.players.values()) if (p.online) { seen.add(p, this.mod.id, list); if (p.conn) p.conn.send(JSON.stringify({ t: 'seen', g: this.mod.id, h: list.join('') })); }
  }

  /* ───────── دورة الجولات ───────── */
  start() { this._beginRound(1); }

  _beginRound(n) {
    this._clearTimers();
    clearTimeout(this.autoTimer);
    this.round = n;
    this.roundLedger = new Ledger();
    this.roundResult = null;
    this.guide = n === 1;
    this.ready.clear();
    // إعلان خاص باللعبة قبل الجولة (اختياري): instance.notice(n) → { icon, kicker, title, text } أو null
    this.notice = null;
    if (!this.guide && typeof this.instance.notice === 'function') { try { this.notice = this.instance.notice(n) || null; } catch (e) { console.error('[notice]', e); } }
    const flow = this.platform.flow;
    const secs = flow.roundIntroSeconds * (this.guide ? flow.guideFactor || 1 : this.notice ? flow.noticeFactor || 1 : 1);
    this.stage = 'intro';
    this.deadline = Date.now() + secs * 1000;
    this.room.cue(this.notice ? 'warn' : 'start', { to: 'all' });
    this.setTimer(() => this._startPlay(), secs * 1000);
    this.room.broadcast();
  }

  _startPlay() {
    if (this.stage !== 'intro' || this.disposed) return;
    this._clearTimers();
    this._admitWaiting();
    this.stage = 'play';
    this.guide = false;
    this.deadline = null;
    try { this.instance.startRound(this.round); } catch (e) { console.error('[startRound]', e); }
    this.room.broadcast();
  }

  /** الهوست: تجاوز الشرح أو مقدمة الجولة */
  skipIntro() { this._startPlay(); }

  /** لاعب ضغط «فهمت»: إذا الكل جاهز نبدا على طول */
  markReady(pid) {
    if (this.stage !== 'intro' || !this.guide || !this.participants.has(pid)) return;
    this.ready.add(pid);
    this._checkReady();
  }
  _checkReady() {
    const act = this.active();
    if (this.guide && act.length && act.every((id) => this.ready.has(id))) this._startPlay();
  }

  /** يدخل اللعبة من أقرب جولة. الألعاب اللي توزع أدوارها مرة وحدة تحط lateJoin:false فينتظر اللاعب اللعبة الجاية */
  enqueue(pid) {
    if (this.participants.has(pid) || this.mod.lateJoin === false || this.stage === 'final') return false;
    this.waiting.add(pid);
    return true;
  }
  _admitWaiting() {
    for (const pid of [...this.waiting]) {
      const p = this.room.players.get(pid);
      if (p && !p.online) continue;
      this.waiting.delete(pid);
      if (p) this.participants.add(pid);
    }
  }
  removePlayer(pid) { this.participants.delete(pid); this.waiting.delete(pid); this.ready.delete(pid); this.onPresence(); }

  /** يحسب الإنجازات ويحفظها في الغرفة ويعلنها للكل */
  _achieve(when, ledger) {
    const defs = this.rules.achievements || [];
    const out = {}, byId = {};
    for (const { pid, id } of evaluate(defs, when, [...this.participants].filter((x) => this.room.players.has(x)), ledger)) {
      const key = pid + ':' + id;
      if (this.earned.has(key)) continue;
      this.earned.add(key);
      this.specials.set(id, [...(this.specials.get(id) || []), pid]);
      (out[pid] = out[pid] || []).push(`${this.mod.id}:${id}`);
      this.room.addAchievement(pid, `${this.mod.id}:${id}`);
      (byId[id] = byId[id] || []).push(this.room.players.get(pid).name);
    }
    if (when === 'game') return out;                                        // آخر اللعبة تطلع كبيرة في شاشة النهاية بدل التنبيه
    for (const [id, names] of Object.entries(byId)) {                     // تنبيه واحد لكل إنجاز حتى لو أخذه أكثر من لاعب
      const d = defs.find((x) => x.id === id);
      this.room.alert(`«${d.label}» ${names.length > 3 ? `أخذها ${names.length} لاعبين` : `راحت لـ ${names.join(' و')}`}: ${d.desc}`, d.tone === 'oops' ? 'oops' : 'award');
    }
    return out;
  }

  _defs(scope) {
    const dict = this.platform.titles.dictionary;
    return (this.rules.titles[scope] || [])
      .filter((t) => dict[t.id])                 // لقب عام انحذف من titles.config.js ينشال من كل الألعاب
      .map((t) => ({ id: t.id, criterion: t.criterion || dict[t.id].criterion }));
  }

  finishRound() {
    if (this.stage !== 'play') return;
    this._clearTimers();
    this.stage = 'reveal';
    this.deadline = null;
    const teams = this.room.teamMembers(this.participants);
    const deltas = {};
    for (const pid of this.participants) deltas[pid] = this.roundLedger.points(pid);
    this.roundResult = { round: this.round, deltas, titles: computeTitles(this._defs('round'), teams, this.roundLedger), achievements: this._achieve('round', this.roundLedger) };
    this.room.cue('reveal', { to: 'all' });
    this._keepSeen();
    if (this.platform.flow.autoAdvanceReveal) this._autoNext(this._revealSeconds());
    this.room.broadcast();
  }

  /** كم تجلس نتيجة الجولة قبل ما تبدا اللي بعدها */
  _revealSeconds() {
    const f = this.platform.flow;
    let talk = null;
    try { talk = (this.instance.view('tv') || {}).discussion; } catch (e) { /* لعبة بدون نقاش */ }
    if (talk && talk.endsAt) return Math.ceil((talk.endsAt - Date.now()) / 1000) + f.autoAdvanceAfterTalk;
    const special = new Set(Object.values(this.roundResult.achievements).flat()).size;
    return ((f.autoAdvanceByGame || {})[this.mod.id] || f.autoAdvanceSeconds) + Math.min(3, special) * f.autoAdvanceTitleSeconds;
  }
  _autoNext(secs) {
    clearTimeout(this.autoTimer);
    this.auto = { endsAt: Date.now() + secs * 1000, total: secs * 1000, held: false };
    this.autoTimer = setTimeout(() => {
      if (this.disposed || this.stage !== 'reveal') return;
      if (this.active().length < this.rules.minPlayers) { this.holdNext(true); this.room.broadcast(); return; }      // ناقصين لاعبين: ننتظر الهوست
      try { this.next(); } catch (e) { console.error('[autoNext]', e); }
    }, secs * 1000);
  }
  /** الهوست: يوقف عداد الجولة الجاية أو يرجعه */
  holdNext(on) {
    if (this.stage !== 'reveal' || !this.auto || this.auto.held === on) return;
    if (!on) { this._autoNext(this.platform.flow.autoAdvanceSeconds); return; }
    clearTimeout(this.autoTimer);
    this.auto = { held: true };
  }

  /** الهوست: الجولة التالية (أو النتيجة النهائية بعد آخر جولة) */
  next() {
    if (this.stage !== 'reveal') return false;
    clearTimeout(this.autoTimer);
    this.auto = null;
    if (this.round < this.totalRounds) this._beginRound(this.round + 1);
    else this._finalize();
    return true;
  }

  /** الهوست: إنهاء المرحلة الحالية فورا */
  forceEnd() {
    if (this.stage !== 'play') return false;
    let setup = false;
    try { setup = !!(this.instance.view('tv') || {}).setup; } catch (e) { /* لعبة بدون تجهيز */ }
    if (this.hostPlays() && !setup) this.room.alert('الهوست كمل للمرحلة اللي بعدها', 'info');      // يلعب معهم؟ الكل يدري إذا تخطى
    try { this.instance.forceEnd(); } catch (e) { console.error('[forceEnd]', e); }
    this.room.broadcast();
    return true;
  }

  _finalize() {
    this._clearTimers();
    clearTimeout(this.autoTimer); this.auto = null;
    this.stage = 'final';
    const teams = this.room.teamMembers(this.participants);
    const titles = computeTitles(this._defs('game'), teams, this.gameLedger);
    const teamPoints = {};
    const playerPoints = {};
    for (const t of teams) {
      teamPoints[t.id] = t.members.reduce((n, pid) => n + this.gameLedger.points(pid), 0);
      t.members.forEach((pid) => { playerPoints[pid] = this.gameLedger.points(pid); });
    }
    let winners = [];
    if (this.room.teams.length > 1) {
      const best = Math.max(...Object.values(teamPoints));
      if (best > 0) winners = Object.keys(teamPoints).filter((id) => teamPoints[id] === best);
    }
    for (const list of Object.values(titles)) {
      for (const { titleId, playerIds } of list) {
        for (const pid of playerIds) this.room.addBadge(pid, this.mod.id, titleId);
      }
    }
    const achievements = this._achieve('game', this.gameLedger);
    // ترتيب العرض: الطقطقة أول، وبعدها القوية
    const tone = (id) => (this.rules.achievements.find((a) => a.id === id).tone === 'pro' ? 1 : 0);
    const here = (id) => this.room.players.has(id);
    const specials = [...this.specials].map(([id, pids]) => ({ id, key: `${this.mod.id}:${id}`, pids: pids.filter(here) })).filter((x) => x.pids.length)
      .sort((a, b) => tone(a.id) - tone(b.id)).map(({ key, pids }) => ({ key, pids }));
    for (const x of specials) for (const pid of x.pids) earn(this.room.players.get(pid), [x.key]);
    this.final = { at: Date.now(), titles, teamPoints, playerPoints, winners, achievements, specials, career: this._career(playerPoints, winners, specials) };
    if (this.room.tour) this.room.tour.collect(this.mod.id, playerPoints, this.sides(playerPoints));
    this.room.cue('fanfare', { to: 'all' });
    this.room.broadcast();
  }

  /** ألعاب الفرق: قيمة وحدة لكل الفريق، عشان كل أعضائه يطلعون بنفس المركز. null = اللعبة فردية */
  sides(points) {
    const pids = Object.keys(points);
    if (this.mod.needsTeams) {
      const sum = {};
      for (const id of pids) { const t = this.room.players.get(id).teamId; sum[t] = (sum[t] || 0) + points[id]; }
      return Object.fromEntries(pids.map((id) => [id, sum[this.room.players.get(id).teamId]]));
    }
    if (typeof this.mod.sideWinners !== 'function') return null;
    const win = new Set(this.mod.sideWinners({ pids, stat: (id, k) => this.gameLedger.get(id, k).sum }));
    return Object.fromEntries(pids.map((id) => [id, win.has(id) ? 1 : 0]));
  }

  /** يزيد السجل الثابت لكل لاعب كمل اللعبة، ويرجع الألقاب الثابتة الجديدة [{ id, pids }] */
  _career(points, winners, specials) {
    const pids = Object.keys(points).filter((id) => this.room.players.has(id));
    if (pids.length < career.minPlayers()) return [];
    const top = Math.max(...Object.values(points)), out = {}, sides = !this.mod.needsTeams && this.sides(points);
    if (top <= 0) return [];                                               // محد لعب فعليا (الهوست تخطى الجولات)
    for (const pid of pids) {
      const p = this.room.players.get(pid);
      const won = this.mod.needsTeams ? winners.length === 1 && winners[0] === p.teamId : sides ? sides[pid] > 0 : top > 0 && points[pid] === top;
      const n = (t) => specials.filter((x) => x.pids.includes(pid) && this.rules.achievements.find((a) => `${this.mod.id}:${a.id}` === x.key).tone === t).length;
      const fresh = career.record(p.career, { gameId: this.mod.id, won, pro: n('pro'), oops: n('oops'), stat: (k) => this.gameLedger.get(pid, k).sum });
      earn(p, fresh);
      for (const id of fresh) (out[id] = out[id] || []).push(pid);
      this.room.sendCareer(p);
    }
    return Object.entries(out).map(([id, list]) => ({ id, pids: list }));
  }

  /* ───────── الإدخال والعرض ───────── */
  onAction(pid, type, data) {
    if (this.stage !== 'play' || !this.participants.has(pid)) return;
    try { this.instance.onAction(pid, String(type || ''), data || {}); } catch (e) { console.error('[onAction]', e); }
    this.room.broadcast();
  }

  /** إجراء من الهوست موجه للعبة الجارية (مثل قبول/رفض تلميح) */
  onHostAction(type, data) {
    if (this.stage !== 'play' || typeof this.instance.onHostAction !== 'function') return;
    if (this.hostPlays() && !this.mod.hostSafe) return;                    // قرارات تعتمد على أسرار اللعبة
    try { this.instance.onHostAction(String(type || ''), data || {}); } catch (e) { console.error('[onHostAction]', e); }
    this.room.broadcast();
  }

  onPresence() {
    if (this.stage === 'intro') this._checkReady();
    if (this.stage === 'play' && typeof this.instance.onPresence === 'function') {
      try { this.instance.onPresence(); } catch (e) { console.error('[onPresence]', e); }
    }
    this.room.broadcast();
  }

  /** مجموع نقاط اللعبة قبل هذي الجولة وبعدها، لسباق النقاط في التلفزيون. ألعاب الأدوار السرية بدونه */
  _score() {
    const d = this.platform.display;
    if (!d.tvArena || (d.tvArenaNoScore || []).includes(this.mod.id)) return null;
    const ids = [...this.participants].filter((id) => this.room.players.has(id)), now = Object.fromEntries(ids.map((id) => [id, this.gameLedger.points(id)]));
    return { now, was: Object.fromEntries(ids.map((id) => [id, now[id] - this.roundLedger.points(id)])) };
  }

  envelope(role, pid) {
    const g = {
      id: this.mod.id, name: this.mod.name, icon: this.mod.icon,
      round: this.round, totalRounds: this.totalRounds,
      stage: this.stage, deadline: this.deadline,
      activeCount: this.active().length, minPlayers: this.rules.minPlayers,
      isLast: this.round === this.totalRounds,
    };
    if (this.stage === 'intro' && this.guide) { g.guide = true; g.ready = [...this.ready]; }
    if (this.stage === 'intro' && this.notice) g.notice = this.notice;
    if (role === 'host') g.hostPlays = this.hostPlays();
    if (role === 'player') { g.participant = this.participants.has(pid); g.waiting = this.waiting.has(pid); }
    if (this.stage === 'play' || this.stage === 'reveal') {
      const viewRole = role === 'player' && g.participant ? 'player' : (role === 'host' && (this.mod.hostSafe || !this.hostPlays()) ? 'host' : 'tv');
      try { g.view = tidy(this.instance.view(viewRole, pid)); } catch (e) { console.error('[view]', e); }
    }
    if (this.stage === 'reveal') { g.roundResult = this.roundResult; g.auto = this.auto; if (role === 'tv') g.score = this._score(); }
    if (this.stage === 'final') g.final = this.final;
    return g;
  }

  dispose() {
    if (!this.disposed) this._keepSeen();
    this.disposed = true;
    this._clearTimers();
    clearTimeout(this.autoTimer);
    if (typeof this.instance.dispose === 'function') { try { this.instance.dispose(); } catch (e) {} }
  }
}

module.exports = { GameSession };
