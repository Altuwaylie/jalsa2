const theme = require('../config/theme.config');
const registry = require('./registry');
const { GameSession } = require('./session');
const { Tour, valid } = require('./tour');
const { Ledger, computeTitles } = require('./ledger');
const career = require('./career');
const seen = require('./seen');
const { boast } = require('./boast');
const voice = require('./voice');
const calls = require('./calls');
const { shuffle, uid, cleanText, normalizeAr } = require('./util');

class Room {
  constructor(code, platform) {
    this.code = code;
    this.platform = platform;
    this.hostToken = uid(16);
    this.hosts = new Set();
    this.tvs = new Set();
    this.players = new Map();       // id → player
    this.phase = 'lobby';           // lobby | pick (اختيار الفرق) | game | tour (ترتيب جولة الألعاب)
    this.pick = null;               // { gameId, free, back } لوحة «انضم لفريق»
    this.tour = null;               // جولة ألعاب شغالة
    this.session = null;
    this.allowRename = platform.players.defaultAllowRename;
    this.ledger = new Ledger();     // النقاط والإحصائيات التراكمية (الربط المستمر بين الألعاب)
    this.badges = new Map();        // pid → [{gameId,titleId}]
    this.achievements = new Map();  // pid → Map('gameId:id' → عدد المرات)
    this.requests = new Map();      // reqId → طلب انضمام ينتظر الهوست
    this.teamNames = {};            // أسماء فرق عدلها الهوست
    this.hostPid = null;            // لاعب الهوست لو نزل يلعب معهم
    this.onAccept = null;           // (conn, player) يربطها server/index.js ليرسل welcome
    this._used = new Map();
    this._memory = new Map();
    this.teamCount = 2;
    this.teams = [];
    this._buildTeams();
    this.ask = null; this.refused = new Set();   // واحد في ديسكورد اختار «الهوست» وينتظر الموافقة
    this.autoMic = {};              // gameId → false لو الهوست طفى المايك التلقائي لها
    this.seats = new Map();         // مايكات اللاعبين المربوطة بديسكورد
    this.voice = voice.first();     // غرفة ديسكورد الصوتية: ask | no | wait | ready | fail
    this.call = null; this.callAt = 0;           // إعلان «ناقصكم لاعبين؟» في ديسكورد
    this.lastActive = Date.now();
    this._pending = false;
  }

  /* ───────── ذاكرة مشتركة بين الألعاب داخل الغرفة ───────── */
  usedFor(gameId) { if (!this._used.has(gameId)) this._used.set(gameId, new Set()); return this._used.get(gameId); }
  memoryFor(gameId) { if (!this._memory.has(gameId)) this._memory.set(gameId, {}); return this._memory.get(gameId); }
  addBadge(pid, gameId, titleId) {
    if (!this.badges.has(pid)) this.badges.set(pid, []);
    this.badges.get(pid).push({ gameId, titleId });
  }
  addAchievement(pid, key) {
    if (!this.achievements.has(pid)) this.achievements.set(pid, new Map());
    const m = this.achievements.get(pid);
    m.set(key, (m.get(key) || 0) + 1);
  }

  /* ───────── الفرق ───────── */
  _buildTeams() {
    const cfg = this.platform.teams;
    if (this.teamCount <= 1) {
      this.teams = [{ ...cfg.solo, color: theme.soloTeamColor, idx: 0 }];                 // بدون فرق
    } else {
      this.teams = cfg.list.slice(0, this.teamCount).map((t, i) => ({ ...t, name: this.teamNames[t.id] || t.name, color: theme.teamColors[i], idx: i + 1 }));
    }
  }
  /** الهوست يغير اسم فريق. الاسم الفاضي يرجع الاسم الأصلي */
  renameTeam(id, name) {
    const t = this.teams.find((x) => x.id === id);
    if (!t || this.teams.length <= 1) return;
    const nm = cleanText(name, this.platform.teams.maxNameLength);
    if (nm && this.teams.some((x) => x.id !== id && normalizeAr(x.name) === normalizeAr(nm))) throw new Error('فيه فريق ثاني بنفس الاسم');
    if (nm) this.teamNames[id] = nm; else delete this.teamNames[id];
    this._buildTeams();
  }
  _smallestTeam() {
    const counts = new Map(this.teams.map((t) => [t.id, 0]));
    for (const p of this.players.values()) if (counts.has(p.teamId)) counts.set(p.teamId, counts.get(p.teamId) + 1);
    const min = Math.min(...counts.values());
    const ids = [...counts].filter(([, n]) => n === min).map(([id]) => id);
    return shuffle(ids)[0];
  }
  setTeamCount(n) {
    const { min, max } = this.platform.teams;
    n = Math.max(min, Math.min(max, Math.round(Number(n) || 1)));
    this.teamCount = n;
    this._buildTeams();
    for (const p of this.players.values()) {
      if (!this.teams.some((t) => t.id === p.teamId)) p.teamId = this._smallestTeam();
    }
  }
  shuffleTeams() {
    const ids = shuffle([...this.players.keys()]);
    ids.forEach((pid, i) => { this.players.get(pid).teamId = this.teams[i % this.teams.length].id; });
  }
  /** يرجع [{id, members:[pid]}] لمجموعة لاعبين محددة */
  teamMembers(idSet) {
    return this.teams.map((t) => ({
      id: t.id,
      members: [...this.players.values()].filter((p) => p.teamId === t.id && idSet.has(p.id)).map((p) => p.id),
    }));
  }

  /* ───────── اللاعبون ───────── */
  /** رمز تلقائي: «شكل.لون». نبدا باللون اللي ما استخدمه أحد، وبعدها بالتركيبة اللي ما تكررت */
  _autoAvatar(skip) {
    const shapes = this.platform.players.avatarShapes, colors = theme.avatarColors.length;
    const used = [...this.players.values()].map((p) => p.avatar);
    const usedColors = new Set(used.map((a) => Number(a.split('.')[1])));
    const all = [];
    for (const s of shapes) for (let c = 0; c < colors; c++) all.push(`${s}.${c}`);
    const free = shuffle(all.filter((a) => !used.includes(a) && a !== skip));
    return free.find((a) => !usedColors.has(Number(a.split('.')[1]))) || free[0] || all[0];
  }
  checkName(name) {
    const cfg = this.platform.players;
    const nm = cleanText(name, cfg.maxNameLength);
    if (nm.length < cfg.minNameLength) throw new Error('الاسم قصير مرة، اكتب حرفين أو أكثر');
    return nm;
  }
  isFull() { return this.players.size >= this.platform.server.maxPlayersPerRoom; }
  addPlayer(name, teamId) {
    let nm = this.checkName(name);
    const base = nm;
    let k = 2;
    const taken = () => [...this.players.values()].some((p) => p.name === nm);
    while (taken()) nm = `${base} ${k++}`;
    if (this.isFull()) throw new Error('الغرفة مليانة');
    const p = {
      id: uid(8), token: uid(20), name: nm,
      avatar: this._autoAvatar(),
      teamId: this.pick ? null : this.teams.some((t) => t.id === teamId) ? teamId : this._smallestTeam(), conn: null, online: false, canRename: null, career: career.blank(),
    };
    this.players.set(p.id, p);
    return p;
  }
  /** سجل الألقاب الثابتة الجاي من جهاز اللاعب */
  mergeCareer(p, raw) { p.career = career.merge(p.career, career.clean(raw)); career.award(p.career); }
  sendCareer(p) { if (p.conn) p.conn.send(JSON.stringify({ t: 'career', c: p.career })); }
  /** الهوست ينزل يلعب: لاعب عادي مثلهم، ورمزه يروح لصفحة الهوست بس */
  hostJoin(name) { if (!this.hostPid) this.hostPid = this.addPlayer(name).id; }
  canRename(p) { return p.canRename === null ? this.allowRename : p.canRename; }
  removePlayer(pid) {
    const p = this.players.get(pid);
    if (!p) return;
    if (this.hostPid !== pid) voice.leave(this, pid);                    // الهوست مايكه يبقى معه لو طلع من اللعب
    this.players.delete(pid);
    if (this.hostPid === pid) this.hostPid = null;
    this.ledger.remove(pid);
    this.badges.delete(pid);
    this.achievements.delete(pid);
    if (this.tour) this.tour.remove(pid);
    if (this.session) this.session.removePlayer(pid);
    if (p.conn) { p.conn.send(JSON.stringify({ t: 'kicked' })); p.conn.close(1000); }
  }

  /* ───────── طلبات الانضمام (باركود الشاشة، أو أي دخول جديد واللعبة شغالة) ───────── */
  /** الفرق اللي يقدر اللاعب الجديد يختار منها. وقت اللعبة: الفرق المشاركة فيها فقط */
  joinableTeams() {
    if (this.teams.length <= 1 || this.pick) return [];                  // وقت اختيار الفرق: يدخل ويختار من اللوحة
    const inGame = this.session ? new Set([...this.session.participants].map((id) => (this.players.get(id) || {}).teamId)) : null;
    return this.teams.filter((t) => !inGame || inGame.has(t.id))
      .map((t) => ({ id: t.id, name: t.name, icon: t.icon, color: t.color, count: [...this.players.values()].filter((p) => p.teamId === t.id).length }));
  }
  requestJoin(conn, name, teamId, saved) {
    const nm = this.checkName(name);
    if (this.isFull()) throw new Error('الغرفة مليانة');
    this.dropRequest(conn);
    if (this.requests.size >= this.platform.join.maxPending) throw new Error('فيه طلبات كثيرة عند الهوست، جرب بعد شوي');
    const team = this.joinableTeams().find((t) => t.id === teamId);
    const r = { id: uid(8), name: nm, teamId: team ? team.id : null, conn, career: saved };
    this.requests.set(r.id, r);
    conn.joinReq = r.id;
    conn.on('close', () => { if (this.requests.delete(r.id)) this.broadcast(); });
    const msg = `${nm} يبي يدخل${team ? ` مع ${team.name}` : ''}`;
    this.alert(msg + ' — اقبله أو ارفضه من فوق', 'join', 'hosts');
    this.alert(msg + ' — ننتظر الهوست', 'join', 'tv');
    this.broadcast();
    return r;
  }
  dropRequest(conn) { if (conn.joinReq && this.requests.delete(conn.joinReq)) { conn.joinReq = null; this.broadcast(); } }
  decideJoin(reqId, accept, teamId) {
    const r = this.requests.get(reqId);
    if (!r) return;
    if (!accept) {
      this.requests.delete(reqId); r.conn.joinReq = null;
      r.conn.send(JSON.stringify({ t: 'join:rejected', msg: 'الهوست ما قبل طلبك هالمرة' }));
      return;
    }
    const teams = this.joinableTeams();
    const pick = [teamId, r.teamId].find((id) => teams.some((t) => t.id === id)) || (teams.length ? [...teams].sort((a, b) => a.count - b.count)[0].id : null);
    const p = this.addPlayer(r.name, pick);                             // لو الغرفة امتلت يطلع خطأ للهوست ويبقى الطلب
    this.mergeCareer(p, r.career);
    this.requests.delete(reqId); r.conn.joinReq = null;
    if (this.onAccept) this.onAccept(r.conn, p);
    const t = this.teams.length > 1 ? this.teams.find((x) => x.id === p.teamId) : null;
    this.alert(`${p.name} دخل الجلسة${t ? ` مع ${t.name}` : ''}`, 'ok');
  }

  /* ───────── الألعاب ───────── */
  startGame(gameId) {
    if (this.phase === 'game') throw new Error('فيه لعبة شغالة الحين');
    const mod = registry.get(gameId);
    if (!mod) throw new Error('ما لقينا هذي اللعبة');
    const online = [...this.players.values()].filter((p) => p.online);
    if (online.length < mod.rules.minPlayers) throw new Error(`لازم ${mod.rules.minPlayers} لاعبين متصلين على الأقل`);
    if (typeof mod.canStart === 'function') {
      const msg = mod.canStart({ teams: this.teamMembers(new Set(online.map((p) => p.id))), online: online.map((p) => p.id), teamCount: this.teams.length, solo: this.teams.length <= 1 });
      if (msg) throw new Error(msg);
    }
    this.session = new GameSession(this, mod, online.map((p) => p.id));
    this.phase = 'game';
    this.pick = null;
    this.session.start();
  }
  /** نهاية اللعبة: وقت الجولة نروح لترتيب الجولة، وإلا نرجع لصفحة الألعاب */
  endGame() {
    if (this.session) { this.session.dispose(); this.session = null; }
    if (this.tour) { if (this.phase === 'game') this.tour.advance(); this.phase = 'tour'; } else this.phase = 'lobby';
    this.broadcast();
  }

  /* ───────── لوحة «انضم لفريق»: قبل أي لعبة تحتاج فرق ───────── */
  _snapshot() { return { n: this.teamCount, of: new Map([...this.players.values()].map((p) => [p.id, p.teamId])) }; }
  _restore(s) { this.setTeamCount(s.n); for (const p of this.players.values()) { const t = s.of.get(p.id); p.teamId = this.teams.some((x) => x.id === t) ? t : this._smallestTeam(); } }
  openPick(gameId) {
    const mod = registry.get(gameId);
    if (!mod) throw new Error('ما لقينا هذي اللعبة');
    if (this.phase === 'game') throw new Error('فيه لعبة شغالة الحين');
    const online = [...this.players.values()].filter((p) => p.online).length;
    if (online < mod.rules.minPlayers) throw new Error(`لازم ${mod.rules.minPlayers} لاعبين متصلين على الأقل`);
    const back = this._snapshot();
    if (this.teamCount < 2) this.setTeamCount(2);
    for (const p of this.players.values()) p.teamId = null;
    this.pick = { gameId, free: false, back };
    this.phase = 'pick';
    this.cue('start', { to: 'all' });
  }
  /** اللاعب ينضم لفريق. بعد ما ينضم ما يغير مكانه إلا إذا الهوست سمح */
  joinTeam(p, teamId) {
    if (!this.pick || !this.teams.some((t) => t.id === teamId) || p.teamId === teamId) return;
    if (p.teamId && !this.pick.free) { this.toast(p.id, 'الهوست مقفل تغيير الفرق', 'warn'); return; }
    p.teamId = teamId;
  }
  fillTeams() { for (const p of shuffle([...this.players.values()].filter((x) => !x.teamId))) p.teamId = this._smallestTeam(); }
  startPicked() {
    if (!this.pick) return;
    const left = [...this.players.values()].filter((p) => p.online && !p.teamId).length;
    if (left) throw new Error(`باقي ${left} ما اختاروا فريق. انتظرهم أو وزعهم عشوائي`);
    this.fillTeams();                                                    // المنقطعين فقط
    this.startGame(this.pick.gameId);
  }
  cancelPick() {
    if (!this.pick) return;
    this._restore(this.pick.back);
    this.pick = null;
    this.phase = this.tour ? 'tour' : 'lobby';
  }

  /* ───────── جولة الألعاب ───────── */
  startTour(ids, mix) {
    if (this.phase !== 'lobby') throw new Error('فيه لعبة شغالة الحين');
    const online = [...this.players.values()].filter((p) => p.online).length;
    const games = valid(ids).filter((id) => registry.get(id).rules.minPlayers <= online);
    if (games.length < 2) throw new Error('اختار لعبتين أو أكثر للجولة');
    this.tour = new Tour(this, mix ? shuffle(games) : games);
    this.tourBack = this._snapshot();
    this.phase = 'tour';
    this._tourShow('opener', this.platform.tour.openerSeconds, () => this._tourSpin());
  }
  /** عرض له مدة، وبعده الخطوة الجاية. مدة 0 = على طول */
  _tourShow(stage, secs, then) {
    clearTimeout(this._tourT);
    if (!secs) return then();
    this.tour.show(stage, secs);
    this._tourThen = then;
    this._tourT = setTimeout(() => this._tourStep(), secs * 1000);
    this._tourT.unref();
  }
  /** خلص العرض (أو تخطاه الهوست) */
  _tourStep() {
    clearTimeout(this._tourT);
    const then = this._tourThen;
    this._tourThen = null;
    if (!then || !this.tour || this.phase !== 'tour') return;
    try { then(); } catch (e) { this.tour.stage = 'standing'; this.alert(e.message, 'warn', 'hosts'); }   // مثلا لاعبين طلعوا وقت العرض
    this.broadcast();
  }
  _tourSpin() { this._tourShow('spin', this.platform.tour.spinSeconds, () => this._tourLaunch()); }
  _tourLaunch() {
    const id = this.tour.current();
    this.tour.stage = 'standing';                                        // لو رجع الهوست من لوحة الفرق يلقى ترتيب الجولة
    if (registry.get(id).needsTeams) return this.openPick(id);
    this.setTeamCount(1);                                                // باقي الألعاب كل واحد لحاله
    this.startGame(id);
  }
  /** الهوست: ابدا اللعبة الجاية، أو تخط العرض الشغال */
  nextInTour() {
    if (!this.tour || this.phase !== 'tour') return;
    if (this.tour.stage === 'opener' || this.tour.stage === 'spin') return this._tourStep();
    if (this.tour.stage !== 'standing') return;
    const need = registry.get(this.tour.current()).rules.minPlayers;
    if ([...this.players.values()].filter((p) => p.online).length < need) throw new Error(`لازم ${need} لاعبين متصلين على الأقل`);
    this._tourSpin();
  }
  skipInTour() { if (this.tour && this.tour.stage === 'standing' && this.phase === 'tour') this.tour.advance(); }
  /** ينهي الجولة بدري ويطلع النتيجة، أو يرجع على طول لو ما خلصت ولا لعبة */
  endTour() {
    if (!this.tour) return;
    if (this.session) { this.session.dispose(); this.session = null; }
    this.pick = null; clearTimeout(this._tourT); this._tourThen = null;
    if (!this.tour.results.length) return this.closeTour();
    this.phase = 'tour';
    this.tour.finish();
  }
  closeTour() {
    if (!this.tour) return;
    this.tour = null;
    this.phase = 'lobby';
    this._restore(this.tourBack);
  }

  /* ───────── اللوحة الحية: ألقاب داخل الفريق ───────── */
  board() {
    const dict = this.platform.titles.dictionary;
    const defs = this.platform.titles.teamDefaults.filter((id) => dict[id]).map((id) => ({ id, criterion: dict[id].criterion }));
    const res = computeTitles(defs, this.teamMembers(new Set(this.players.keys())), this.ledger);
    const byPlayer = {};
    for (const list of Object.values(res)) for (const { titleId, playerIds } of list) {
      for (const pid of playerIds) (byPlayer[pid] = byPlayer[pid] || []).push(titleId);
    }
    return byPlayer;
  }
  badgeCounts() {
    const out = {};
    for (const [pid, list] of this.badges) {
      out[pid] = {};
      for (const b of list) out[pid][b.titleId] = (out[pid][b.titleId] || 0) + 1;
    }
    return out;
  }

  achievementCounts() {
    const out = {};
    for (const [pid, m] of this.achievements) out[pid] = Object.fromEntries(m);
    return out;
  }

  /* ───────── البث ───────── */
  _allConns() {
    const a = [...this.hosts, ...this.tvs];
    for (const p of this.players.values()) if (p.conn) a.push(p.conn);
    return a;
  }
  publicState() {
    const players = [...this.players.values()].map((p) => ({
      id: p.id, name: p.name, avatar: p.avatar, teamId: p.teamId, online: p.online, canRename: this.canRename(p), renameOverride: p.canRename, career: career.earned(p.career),
    }));
    return {
      code: this.code, phase: this.phase, teams: this.teams, teamCount: this.teamCount,
      allowRename: this.allowRename, players, board: this.board(), badges: this.badgeCounts(),
      achievements: this.achievementCounts(), pendingJoins: this.requests.size,
      pick: this.pick ? { gameId: this.pick.gameId, free: this.pick.free } : null, tour: this.tour ? this.tour.publicState() : null, voice: voice.view(this),
    };
  }
  broadcast() {
    if (this._pending) return;
    this._pending = true;
    setImmediate(() => { this._pending = false; this._flush(); });
  }
  _flush() {
    voice.sync(this);
    const pub = this.publicState();
    const now = Date.now();
    const send = (c, extra) => c.send(JSON.stringify({ t: 'state', now, room: pub, ...extra }));
    const requests = [...this.requests.values()].map((r) => ({ id: r.id, name: r.name, teamId: r.teamId }));
    const joinTeams = requests.length ? this.joinableTeams().map((t) => t.id) : [];
    const hp = this.hostPid && this.players.get(this.hostPid), mine = hp ? { id: hp.id, name: hp.name, token: hp.token } : null;
    for (const c of this.hosts) send(c, { mine, seat: voice.seat(this, 'host'), asks: voice.asks(this, 'host'), auto: voice.auto(this), call: calls.view(this), requests, joinTeams, game: this.session ? this.session.envelope('host') : null });
    for (const c of this.tvs) send(c, { game: this.session ? this.session.envelope('tv') : null });
    for (const p of this.players.values()) {
      if (!p.conn) continue;
      send(p.conn, {
        me: { id: p.id, teamId: p.teamId, canRename: this.canRename(p), seat: voice.seat(this, voice.ownerOf(this, p)), asks: voice.asks(this, voice.ownerOf(this, p)) },
        game: this.session ? this.session.envelope('player', p.id) : null,
      });
    }
  }
  /** to: 'all' | 'tv' | 'players' | playerId */
  cue(name, opts = {}) {
    const to = opts.to || 'tv';
    const msg = JSON.stringify({ t: 'cue', name });
    if (to === 'all') this._allConns().forEach((c) => c.send(msg));
    else if (to === 'tv') this.tvs.forEach((c) => c.send(msg));
    else if (to === 'players') this.players.forEach((p) => p.conn && p.conn.send(msg));
    else { const p = this.players.get(to); if (p && p.conn) p.conn.send(msg); }
  }
  /** تنبيه كبير وواضح. to: 'all' | 'hosts' | 'tv'. kind: info | ok | warn | join | award | oops */
  alert(msg, kind = 'info', to = 'all') {
    const m = JSON.stringify({ t: 'alert', msg, kind });
    const list = to === 'hosts' ? this.hosts : to === 'tv' ? this.tvs : this._allConns();
    for (const c of list) c.send(m);
  }
  toast(pid, msg, kind = 'info') {
    const p = this.players.get(pid);
    if (p && p.conn) p.conn.send(JSON.stringify({ t: 'toast', msg, kind }));
  }

  /* ───────── اتصالات ───────── */
  attachPlayer(p, conn) {
    if (p.conn && p.conn !== conn) { try { p.conn.send(JSON.stringify({ t: 'replaced' })); p.conn.close(1000); } catch (e) {} }
    p.conn = conn; p.online = true;
    conn.meta = { role: 'player', room: this.code, pid: p.id };
    conn.on('close', () => {
      if (p.conn === conn) {
        p.conn = null; p.online = false;
        if (this.session && this.players.has(p.id)) this.alert(`${p.name} انقطع اتصاله — اللعبة مكملة ويقدر يرجع`, 'warn');
        if (this.session) this.session.onPresence(); else this.broadcast();
      }
    });
    this.sendCareer(p);
    this.cue('join', { to: 'tv' });
    if (this.session) this.session.enqueue(p.id);
    if (this.session) this.session.onPresence(); else this.broadcast();
  }
  attachHost(conn) {
    this.hosts.add(conn); calls.ready(this);
    conn.meta = { role: 'host', room: this.code };
    conn.on('close', () => this.hosts.delete(conn));
    this.broadcast();
  }
  attachTv(conn) {
    this.tvs.add(conn);
    conn.meta = { role: 'tv', room: this.code };
    conn.on('close', () => this.tvs.delete(conn));
    this.broadcast();
  }
  hasConnections() { return this.hosts.size > 0 || this.tvs.size > 0 || [...this.players.values()].some((p) => p.conn); }

  /** الهوست قفل الجلسة: نحذف غرفة ديسكورد ونفتح مايكات الكل، ونبلغ اللاعبين */
  end() {
    voice.close(this); calls.close(this, true);
    if (this.session) this.session.dispose();
    const m = JSON.stringify({ t: 'ended' });
    for (const c of this._allConns()) { try { c.send(m); c.close(1000); } catch (e) { /* مقفول */ } }
  }

  /* ───────── رسائل الهوست ───────── */
  handleHost(msg) {
    switch (msg.t) {
      case 'h:setTeamCount':
        if (this.phase === 'lobby') this.setTeamCount(msg.n);
        else if (this.pick) {                                            // وقت الاختيار: اللي انحذف فريقه يختار من جديد
          const had = new Map([...this.players.values()].map((p) => [p, p.teamId]));
          this.setTeamCount(Math.max(2, Number(msg.n) || 2));
          for (const [p, t] of had) p.teamId = this.teams.some((x) => x.id === t) ? t : null;
        }
        break;
      case 'h:assign': {
        const p = this.players.get(msg.playerId);
        if ((this.phase === 'lobby' || this.pick) && p && this.teams.some((t) => t.id === msg.teamId)) p.teamId = msg.teamId;
        break;
      }
      case 'h:renameTeam': this.renameTeam(msg.teamId, msg.name); break;
      case 'h:joinDecision': this.decideJoin(String(msg.reqId), !!msg.accept, msg.teamId); break;
      case 'h:shuffleTeams': if (this.phase === 'lobby') this.shuffleTeams(); break;
      case 'h:allowRename': this.allowRename = !!msg.value; break;
      case 'h:playerRename': {
        const p = this.players.get(msg.playerId);
        if (p) p.canRename = msg.value === null ? null : !!msg.value;
        break;
      }
      case 'h:play': if (msg.on) this.hostJoin(msg.name); else if (this.hostPid) this.removePlayer(this.hostPid); break;
      case 'h:call': if (msg.on) calls.open(this); else calls.close(this); break;
      case 'h:voice': if (msg.on) voice.open(this); else voice.close(this); break;
      case 'h:autoMic': { const a = voice.auto(this); if (a) this.autoMic[a.id] = !!msg.on; break; }
      case 'h:voiceMe': voice.answer(this, 'host', String(msg.id), !!msg.yes); return;
      case 'h:mic': voice.mic(this, 'host', !!msg.on); return;
      case 'h:kick': this.removePlayer(msg.playerId); break;
      case 'h:startGame': if (this.phase === 'lobby') this.startGame(String(msg.gameId)); else throw new Error('فيه لعبة شغالة الحين'); return;
      case 'h:pickTeams': if (this.phase === 'lobby') this.openPick(String(msg.gameId)); break;
      case 'h:pickFree': if (this.pick) this.pick.free = !!msg.value; break;
      case 'h:pickFill': if (this.pick) this.fillTeams(); break;
      case 'h:pickStart': this.startPicked(); break;
      case 'h:pickCancel': this.cancelPick(); break;
      case 'h:startTour': this.startTour(msg.games, !!msg.mix); break;
      case 'h:tourNext': this.nextInTour(); break;
      case 'h:tourSkip': this.skipInTour(); break;
      case 'h:tourEnd': this.endTour(); break;
      case 'h:tourClose': if (this.tour && this.tour.stage === 'done') this.closeTour(); break;
      case 'h:skipIntro': if (this.session) this.session.skipIntro(); return;
      case 'h:next': if (this.session) this.session.next(); return;
      case 'h:hold': if (this.session) this.session.holdNext(!!msg.on); break;
      case 'h:gameAct': if (this.session) this.session.onHostAction(msg.type, msg.data); return;
      case 'h:forceEnd': if (this.session) this.session.forceEnd(); return;
      case 'h:endGame': this.endGame(); return;
      default: return;
    }
    this.broadcast();
  }

  /* ───────── رسائل اللاعب ───────── */
  handlePlayer(p, msg) {
    switch (msg.t) {
      case 'p:seen': seen.merge(p, String(msg.g), msg.h); return;
      case 'p:rename': {
        if (!this.canRename(p)) { this.toast(p.id, 'الهوست مقفل تعديل الأسماء', 'warn'); break; }
        const cfg = this.platform.players;
        const nm = cleanText(msg.name, cfg.maxNameLength);
        if (nm.length < cfg.minNameLength) { this.toast(p.id, 'الاسم قصير مرة', 'warn'); break; }
        if ([...this.players.values()].some((o) => o.id !== p.id && o.name === nm)) { this.toast(p.id, 'الاسم مأخوذ، جرب غيره', 'warn'); break; }
        p.name = nm;
        break;
      }
      case 'p:avatar':
        p.avatar = this._autoAvatar(p.avatar);                          // دايم تلقائي: اللاعب يطلب شكل جديد فقط
        break;
      case 'p:team': this.joinTeam(p, String(msg.teamId)); break;
      case 'p:boast':                                                    // وافق ننشر لقبه في ديسكورد
        try { boast(p, String(msg.id)); this.toast(p.id, 'انرسل! ثواني وينزل في ديسكورد جلسة'); } catch (e) { this.toast(p.id, e.message, 'warn'); }
        return;
      case 'p:voiceMe': voice.answer(this, voice.ownerOf(this, p), String(msg.id), !!msg.yes); return;
      case 'p:mic': voice.mic(this, voice.ownerOf(this, p), !!msg.on); return;
      case 'p:ready': if (this.session) this.session.markReady(p.id); break;
      case 'p:act':
        if (this.session) this.session.onAction(p.id, msg.type, msg.data);
        return;
      default: return;
    }
    this.broadcast();
  }
}

module.exports = { Room };
