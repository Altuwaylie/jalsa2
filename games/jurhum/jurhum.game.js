/**
 * جرهم — منطق الخادم. كل الحالة داخل هذا الكائن (معزولة عن بقية الألعاب والجلسات).
 *
 * الجولة = حكومة واحدة تقر بطاقة:
 *   [عقوبة معلقة من الجولة السابقة: peek | kill | expel | skip]
 *   announce («الآن تحديد الرئيس ونائبه») → nominate → vote (أوافق/أعترض)
 *     رفض ← rejected («مرفوضة») ← announce («جاري تحديد رئيس جديد ونائبه») ← رئيس جديد
 *     بعد الرفض الثاني: الرئيس الجديد يختار نائبه فتعتمد الحكومة بلا تصويت.
 *   → discard1 (الرئيس: 3→2) → discard2 (النائب: 2→1) → reveal (إعلان البطاقة ثم نقاش 120 ث، والهوست يبدأ الجولة التالية)
 * المحاولة الأولى يمنع فيها نائب الجولة السابقة فقط؛ المحاولات التالية القائمة كاملة بلا منع.
 */
const rules = require('./jurhum.rules');

/** عدد المجرمين لعدد لاعبين معين، مع إبقائه أقل من عدد اللاعبين */
function criminalCountFor(n) {
  return Math.max(1, Math.min(n - 1, rules.criminalCount(n)));
}

module.exports = {
  id: 'jurhum',
  name: 'جرهم',
  icon: 'shield',
  tagline: 'مواطنين ومجرمين، ومين يمسك الحكومة؟',
  clientScript: 'jurhum.client.js',
  rules,
  lateJoin: false,
  /** اللعبة فريقين بالسر (مواطنين ومجرمين): كل أعضاء الفريق اللي فاز فايزين */
  sideWinners: ({ pids, stat }) => pids.filter((id) => stat(id, 'wonCriminal') + stat(id, 'wonCitizen') > 0),                 // الأدوار تتوزع مرة وحدة أول اللعبة، فاللي يدخل بالنص ينتظر اللعبة الجاية
  helpers: { criminalCountFor },

  createInstance(ctx) {
    const R = ctx.rules;
    const rnd = () => ctx.random();
    const pickRand = (arr) => arr[Math.min(arr.length - 1, Math.floor(rnd() * arr.length))];
    const shuffled = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const online = (id) => ctx.active().includes(id);

    let G = null;   // حالة اللعبة
    let S = null;   // حالة الجولة

    /* ───── تهيئة اللعبة: تحسب الأدوار عند بدء الجولة الأولى من اللاعبين المتصلين فعلا ───── */
    function initGame() {
      const part = ctx.participants();
      const act = part.filter(online);
      const roster = shuffled(act.length >= 3 ? act : part);            // من خرج قبل البدء لا يحسب ولا يوزع له دور
      const roles = new Map(roster.map((id) => [id, 'citizen']));
      const k = criminalCountFor(roster.length);
      shuffled(roster).slice(0, k).forEach((id) => roles.set(id, 'criminal'));
      const deck = [];
      for (let i = 0; i < R.deck.citizen; i++) deck.push('citizen');
      for (let i = 0; i < R.deck.criminal; i++) deck.push('criminal');
      G = {
        roster, roles, alive: new Set(roster), dead: [],
        presIdx: Math.floor(rnd() * roster.length) - 1,                // يزاد قبل أول استعمال
        deck: shuffled(deck), discard: [], board: { citizen: 0, criminal: 0 },
        prevAssistantId: null, pending: null, penaltyBag: [], revealed: new Map(), seen: new Map(), over: null,
      };
    }

    const isCrim = (id) => G.roles.get(id) === 'criminal';
    const aliveList = () => G.roster.filter((id) => G.alive.has(id));

    function drawCards(n) {
      if (G.deck.length < n) { G.deck = shuffled([...G.deck, ...G.discard]); G.discard = []; }
      return G.deck.splice(0, n);
    }

    function setPhase(stage, seconds) {
      if (S.handle) ctx.clearTimer(S.handle);
      S.stage = stage;
      S.endsAt = seconds ? ctx.now() + seconds * 1000 : null;
      S.totalMs = seconds ? seconds * 1000 : 0;
      S.handle = seconds ? ctx.setTimer(() => { if (S && S.stage === stage) resolve(stage, true); }, seconds * 1000) : null;
    }
    /** كيس عقوبات: ترتيب عشوائي وكل عقوبة تطلع مرة وحدة، وما يتعبى من جديد إلا إذا خلصت كلها.
     *  أول عقوبة في الكيس ما تكون نفس آخر عقوبة طلعت (حتى من اللعبة اللي قبلها في نفس الغرفة). */
    function drawPenalty() {
      if (!G.penaltyBag.length) {
        const bag = shuffled(R.penalties.filter((p) => p.weight > 0).map((p) => p.id));
        if (bag.length > 1 && bag[0] === ctx.memory.lastPenalty) bag.push(bag.shift());
        G.penaltyBag = bag;
      }
      return (ctx.memory.lastPenalty = G.penaltyBag.shift());
    }
    const say = (text, id) => S.log.push({ id: id || null, ok: null, text, reason: '' });

    /* ───── بدء الجولة ───── */
    function nextPresident() {
      do { G.presIdx = (G.presIdx + 1) % G.roster.length; } while (!G.alive.has(G.roster[G.presIdx]));
      S.presidentId = G.roster[G.presIdx];
    }

    function startRound(n) {
      if (n === 1 || !G) initGame();
      S = {
        n, stage: 'nominate', handle: null, endsAt: null, totalMs: 0, presidentId: null, assistantId: null,
        rejections: 0, forceAccept: false, announceKind: 'select', votes: new Map(), lastVote: null, hand1: null, hand2: null,
        enacted: null, penalty: null, expelTarget: null, expelVotes: new Map(), revealUntil: null, log: [],
      };
      nextPresident();
      const pen = G.pending; G.pending = null;
      if (pen === 'skip') {
        const skipped = S.presidentId;
        say('عقوبة: راح دور الرئيس', skipped);
        S.penalty = { type: 'skip', skipped };
        nextPresident();
        return startSelect('select');
      }
      if (pen) {
        S.penalty = { type: pen };
        if (pen === 'peek') return setPhase('pen_peek', R.seconds.penalty), check();
        if (pen === 'kill') return setPhase('pen_kill', R.seconds.penalty), check();
        if (pen === 'expel') return setPhase('pen_expel', R.seconds.penalty), check();
      }
      startSelect('select');
    }

    /** المحاولة الأولى: يمنع نائب الجولة السابقة فقط. المحاولات التالية: القائمة كاملة (عدا الرئيس نفسه) */
    function nominees() {
      const base = aliveList().filter((id) => id !== S.presidentId);
      if (S.rejections === 0 && R.government.banPreviousDeputyFirstAttempt && G.prevAssistantId) {
        const ok = base.filter((id) => id !== G.prevAssistantId);
        return ok.length ? ok : base;                                  // لا مرشحين غيره (لاعبان فقط): يرفع الحظر
      }
      return base;
    }
    /** شاشة منتصف للجميع قبل الترشيح (kind: select | reselect) */
    function startSelect(kind) { S.announceKind = kind; setPhase('announce', R.seconds.announce); }
    function startNominate() { setPhase('nominate', R.seconds.nominate); check(); }

    function voters() { return aliveList().filter((id) => id !== S.presidentId && id !== S.assistantId); }

    function startVote() {
      S.votes = new Map();
      setPhase('vote', R.seconds.vote);
      ctx.cue('vote', { to: 'all' });
      check();
    }

    function acceptGovernment(byForce) {
      S.hand1 = drawCards(R.draw.president);
      G.prevAssistantId = S.assistantId;                               // يمنع في المحاولة الأولى من الجولة التالية فقط
      S.lastVote = byForce ? { forced: true, accepted: true, votes: [], yes: 0, no: 0 } : S.lastVote;
      say(byForce ? `مشت الحكومة بدون تصويت (بعد ${R.government.maxRejections} مرات رفض)` : 'انقبلت الحكومة', S.assistantId);
      setPhase('discard1', R.seconds.discard);
      check();
    }

    /* ───── الحسم ───── */
    function resolve(stage, byTimeout) {
      if (!S || S.stage !== stage) return;
      if (stage === 'announce') return startNominate();
      if (stage === 'rejected') return startSelect('reselect');
      if (stage === 'nominate') {
        if (!S.assistantId) S.assistantId = pickRand(nominees());
        say(`الرئيس ${nameOf(S.presidentId)} اختار نائبه ${nameOf(S.assistantId)}`, S.assistantId);
        if (S.forceAccept) { S.forceAccept = false; return acceptGovernment(true); }
        return startVote();
      }
      if (stage === 'vote') return resolveVote();
      if (stage === 'discard1') {
        if (S.discard1 == null) S.discard1 = Math.floor(rnd() * S.hand1.length);
        const [gone] = S.hand1.splice(S.discard1, 1); G.discard.push(gone);
        S.hand2 = S.hand1; S.hand1 = null;
        setPhase('discard2', R.seconds.discard); return check();
      }
      if (stage === 'discard2') {
        if (S.discard2 == null) S.discard2 = Math.floor(rnd() * S.hand2.length);
        const [gone] = S.hand2.splice(S.discard2, 1); G.discard.push(gone);
        return enact(S.hand2[0]);
      }
      if (stage === 'pen_peek') {
        const a = aliveList();
        let { viewer, target } = S.peekChoice || {};
        if (!viewer || !target) { viewer = S.presidentId; target = pickRand(a.filter((x) => x !== viewer)); }
        G.seen.set(viewer, [...(G.seen.get(viewer) || []), { target, role: G.roles.get(target), round: S.n }]);
        S.penalty.viewer = viewer; S.penalty.target = target;
        say(`${nameOf(viewer)} شاف كرت ${nameOf(target)}`, viewer);         // الاسمان فقط دون الصفة
        ctx.notify(viewer, `كرت ${nameOf(target)}: ${G.roles.get(target) === 'criminal' ? 'مجرم' : 'مواطن'}`, 'info');
        return startSelect('select');
      }
      if (stage === 'pen_kill') {
        const t = S.killChoice || pickRand(aliveList().filter((x) => x !== S.presidentId));
        S.penalty.target = t;
        say(`الرئيس طلع ${nameOf(t)} برا`, t);
        eliminate(t, S.presidentId);
        if (G.over) return finish();
        return startSelect('select');
      }
      if (stage === 'pen_expel') {
        S.expelTarget = S.expelChoice || pickRand(aliveList().filter((x) => x !== S.presidentId));
        S.penalty.target = S.expelTarget;
        S.expelVotes = new Map();
        S.revealUntil = ctx.now() + R.seconds.revealButton * 1000;
        say(`تصويت على طرد ${nameOf(S.expelTarget)}`, S.expelTarget);
        setPhase('expel_vote', R.seconds.expelVote);
        return check();
      }
      if (stage === 'expel_vote') {
        let yes = 0, no = 0;
        for (const v of S.expelVotes.values()) v ? yes++ : no++;
        const expelled = yes > no;                                         // التعادل = لا طرد
        S.penalty.expelled = expelled; S.penalty.yes = yes; S.penalty.no = no;
        say(expelled ? `انطرد ${nameOf(S.expelTarget)} (${yes} ضد ${no})` : `ما انطرد ${nameOf(S.expelTarget)} (${yes} ضد ${no})`, S.expelTarget);
        S.revealUntil = null;
        if (expelled) eliminate(S.expelTarget, S.presidentId);
        if (G.over) return finish();
        return startSelect('select');
      }
    }
    const nameOf = (id) => (ctx.player(id) || {}).name || '؟';

    function resolveVote() {
      let yes = 0, no = 0;
      const votes = [];
      for (const [id, accept] of S.votes) { accept ? yes++ : no++; votes.push({ id, accept }); }
      const accepted = no > yes ? false : true;                            // التعادل (ومنه صفر أصوات) = قبول فوري
      S.lastVote = { votes, yes, no, accepted, tieAccept: yes === no, presidentId: S.presidentId, assistantId: S.assistantId };
      if (accepted) return acceptGovernment(false);
      S.rejections++;
      ctx.stat(S.presidentId, 'rejectedGov', 1);
      say(`انرفضت الحكومة (${no} ضد ${yes})، الرفض رقم ${S.rejections}`, S.assistantId);
      ctx.cue('wrong', { to: 'all' });
      S.assistantId = null;
      if (S.rejections >= R.government.maxRejections) S.forceAccept = true;   // الرئيس القادم يختار نائبه بلا تصويت
      nextPresident();
      setPhase('rejected', R.seconds.rejected);                           // «مرفوضة» بخط كبير ثم «جاري تحديد رئيس جديد ونائبه»
    }

    function eliminate(id, by) {
      if (!G.dead.length) ctx.stat(id, 'firstOut', 1);
      ctx.stat(id, 'out', 1);
      if (isCrim(id) === isCrim(by)) ctx.stat(by, 'friendly', 1);
      else if (isCrim(id)) ctx.stat(by, 'caught', 1);
      G.alive.delete(id);
      G.dead.push({ id, round: S.n });
      ctx.cue('wrong', { to: 'all' });
      if (!aliveList().some(isCrim)) setOver('citizens', 'eliminated');
      else if (!aliveList().some((x) => !isCrim(x))) setOver('criminals', 'eliminated');
    }

    function setOver(winner, how) {
      G.over = { winner, how };
      for (const id of G.roster) {
        if ((winner === 'criminals') !== isCrim(id)) continue;
        ctx.award(id, R.points.winFaction);
        ctx.stat(id, isCrim(id) ? 'wonCriminal' : 'wonCitizen', 1);
      }
      ctx.setTotalRounds(S.n);
      ctx.cue('fanfare', { to: 'all' });
    }

    function enact(card) {
      S.enacted = card;
      G.board[card]++;
      for (const id of [S.presidentId, S.assistantId]) {
        if (G.roles.get(id) !== card) continue;
        ctx.award(id, R.points.cardOwnGovernment);
        ctx.stat(id, card === 'criminal' ? 'govOwn' : 'govCitizen', 1);
      }
      say(`طلع كرت ${card === 'criminal' ? 'مجرم' : 'مواطن'}`, S.assistantId);
      ctx.cue(card === 'citizen' ? 'correct' : 'reveal', { to: 'all' });
      if (G.board[card] >= R.winCards) setOver(card === 'citizen' ? 'citizens' : 'criminals', 'cards');
      else if (S.n >= R.rounds) setOver(G.board.citizen >= G.board.criminal ? 'citizens' : 'criminals', 'cards');
      if (card === 'criminal' && !G.over) {
        G.pending = drawPenalty();
      }
      finish();
    }

    function finish() {
      if (S.handle) ctx.clearTimer(S.handle);
      S.handle = null; S.endsAt = null; S.stage = 'reveal';
      if (S.enacted && !G.over) {                                         // نقاش 120 ث ثم صوت انتهاء الوقت؛ الهوست يبدأ الجولة التالية
        const ms = R.seconds.discussion * 1000;
        S.discussEndsAt = ctx.now() + ms; S.discussTotal = ms; S.discussDone = false;
        S.handle = ctx.setTimer(() => { if (S && S.stage === 'reveal') { S.discussDone = true; S.discussEndsAt = null; ctx.cue("timeup", { to: "all" }); } }, ms);
      }
      ctx.finishRound();
    }

    /* ───── اكتمال المراحل مبكرا ───── */
    function check() {
      if (!S) return;
      const st = S.stage;
      if (st === 'nominate' || st === 'pen_peek' || st === 'pen_kill' || st === 'pen_expel') { if (!online(S.presidentId)) resolve(st, true); }
      else if (st === 'vote') {
        const a = voters().filter(online);
        if (!a.length || a.every((id) => S.votes.has(id))) resolve('vote');
      } else if (st === 'discard1') { if (!online(S.presidentId)) resolve(st, true); }
      else if (st === 'discard2') { if (!online(S.assistantId)) resolve(st, true); }
      else if (st === 'expel_vote') {
        const a = aliveList().filter((id) => id !== S.expelTarget && online(id));
        if (!a.length || a.every((id) => S.expelVotes.has(id))) resolve('expel_vote');
      }
    }

    /** إعلان العقوبة: تعرضه المنصة لحاله على كل الشاشات قبل ما تبدا الجولة ويمشي وقت الاختيار */
    function notice() {
      if (!G || !G.pending || G.over) return null;
      const after = (i) => { do { i = (i + 1) % G.roster.length; } while (!G.alive.has(G.roster[i])); return i; };
      const i = after(G.presIdx), P = nameOf(G.roster[i]);
      const text = {
        peek: `الرئيس الجديد ${P} يختار لاعب يشوف كرت لاعب ثاني بالسر. الكل يعرف مين شاف كرت مين، بس الدور ما يعرفه إلا اللي شافه.`,
        kill: `الرئيس الجديد ${P} لازم يختار لاعب يطلع من اللعبة على طول، وبدون تصويت.`,
        expel: `الرئيس الجديد ${P} يختار لاعب، وكلكم تصوتون: ينطرد أو يبقى؟ يطلع بالأغلبية، والتعادل يخليه.`,
        skip: `الدور كان على ${P} يصير الرئيس، بس راح عليه! الرئيس الحين ${nameOf(G.roster[after(i)])}.`,
      }[G.pending];
      return { icon: { peek: 'eye', kill: 'x-circle', expel: 'exit', skip: 'skip' }[G.pending], kicker: 'عقوبة كرت المجرمين', title: { peek: 'كشف كرت', kill: 'واحد يطلع من اللعبة', expel: 'تصويت طرد', skip: 'راح دور الرئيس' }[G.pending], text };
    }

    return {
      startRound,
      notice,

      onAction(pid, type, d) {
        if (!S || !G.alive.has(pid) || S.stage === 'reveal') return;
        const st = S.stage;
        const isPres = pid === S.presidentId;
        if (st === 'nominate' && type === 'nominate') {
          if (!isPres) return;
          if (!nominees().includes(d.id)) return ctx.notify(pid, 'ما يصير تختاره، كان نائب الجولة اللي راحت', 'warn');
          S.assistantId = d.id; resolve('nominate');
        } else if (st === 'vote' && type === 'vote') {
          if (!voters().includes(pid) || S.votes.has(pid)) return;        // الرئيس والنائب لا يصوتان
          S.votes.set(pid, !!d.accept); check();
        } else if ((st === 'discard1' && isPres) || (st === 'discard2' && pid === S.assistantId)) {
          if (type !== 'discard') return;
          const hand = st === 'discard1' ? S.hand1 : S.hand2;
          const i = Number(d.index);
          if (!Number.isInteger(i) || i < 0 || i >= hand.length) return;
          if (st === 'discard1') S.discard1 = i; else S.discard2 = i;
          resolve(st);
        } else if (st === 'pen_peek' && type === 'peek' && isPres) {
          if (!G.alive.has(d.viewer) || !G.alive.has(d.target) || d.viewer === d.target) return ctx.notify(pid, 'اختار شخصين مختلفين', 'warn');
          S.peekChoice = { viewer: d.viewer, target: d.target }; resolve(st);
        } else if (st === 'pen_kill' && type === 'kill' && isPres) {
          if (!G.alive.has(d.id) || d.id === pid) return ctx.notify(pid, 'ما يصير تختار هذا', 'warn');
          S.killChoice = d.id; resolve(st);
        } else if (st === 'pen_expel' && type === 'expel' && isPres) {
          if (!G.alive.has(d.id) || d.id === pid) return ctx.notify(pid, 'ما يصير تختار هذا', 'warn');
          S.expelChoice = d.id; resolve(st);
        } else if (st === 'expel_vote') {
          if (type === 'expelVote') {
            if (pid === S.expelTarget || S.expelVotes.has(pid)) return;
            S.expelVotes.set(pid, !!d.yes); check();
          }
        }
      },

      /** زر «اكشف البطاقة» للهوست فقط، لمدة revealButton ثوان من بدء تصويت الطرد: تظهر بطاقة المستهدف في الجوالات والشاشة */
      onHostAction(type) {
        if (type !== 'revealCard' || !S || S.stage !== 'expel_vote') return;
        if (S.revealUntil == null || ctx.now() > S.revealUntil || G.revealed.has(S.expelTarget)) return;
        G.revealed.set(S.expelTarget, G.roles.get(S.expelTarget));
        S.penalty.revealed = true;
        say(`الهوست كشف كرت ${nameOf(S.expelTarget)} للكل`, S.expelTarget);
        ctx.cue('reveal', { to: 'all' });
      },

      onPresence() { check(); },

      forceEnd() {
        if (!S || S.stage === 'reveal') return;
        resolve(S.stage, true);
      },

      view(role, pid) {
        if (!G || !S) return null;
        const reveal = S.stage === 'reveal';
        const label = {
          announce: S.announceKind === 'reselect' ? 'جاري تحديد رئيس جديد ونائبه' : 'الآن تحديد الرئيس ونائبه', rejected: 'مرفوضة',
          nominate: 'الرئيس يختار نائبه', vote: 'تصويت على الحكومة', discard1: 'الرئيس يرمي كرت', discard2: 'النائب يرمي كرت',
          pen_peek: 'عقوبة: كشف كرت', pen_kill: 'عقوبة: لازم واحد يطلع', pen_expel: 'عقوبة: اختيار واحد للطرد', expel_vote: 'تصويت الطرد', reveal: 'الكرت اللي طلع',
        }[S.stage];
        const me = role === 'player' && G.roster.includes(pid) ? pid : null;
        const alive = me ? G.alive.has(me) : false;
        const v = {
          stage: S.stage, phaseLabel: label, round: S.n, attempt: S.rejections + 1, announceKind: S.announceKind, maxRejections: R.government.maxRejections,
          rejectedGov: S.stage === 'rejected' && S.lastVote ? { presidentId: S.lastVote.presidentId, assistantId: S.lastVote.assistantId } : null,
          presidentId: S.presidentId, assistantId: S.assistantId, rejections: S.rejections, forceNext: S.forceAccept,
          roster: G.roster, alive: aliveList(), dead: G.dead.map((d) => d.id),
          board: { ...G.board, win: R.winCards },
          revealedCards: [...G.revealed.entries()].map(([id, r]) => ({ id, role: r })),
          penalty: S.penalty ? { type: S.penalty.type, viewer: S.penalty.viewer || null, target: S.penalty.target || null, skipped: S.penalty.skipped || null, expelled: S.penalty.expelled, yes: S.penalty.yes, no: S.penalty.no } : null,
          expelTarget: S.expelTarget, revealButtonUntil: S.revealUntil, lastVote: S.lastVote, pendingPenalty: !!G.pending && reveal,
          timer: S.endsAt ? { endsAt: S.endsAt, total: S.totalMs } : null,
          progress: [],
        };
        if (S.stage === 'vote') v.progress = voters().filter(online).map((id) => ({ id, done: S.votes.has(id) }));
        if (S.stage === 'expel_vote') v.progress = aliveList().filter((id) => id !== S.expelTarget && online(id)).map((id) => ({ id, done: S.expelVotes.has(id) }));
        if (['nominate', 'pen_peek', 'pen_kill', 'pen_expel', 'discard1'].includes(S.stage)) v.progress = [{ id: S.presidentId, done: false }];
        if (S.stage === 'discard2') v.progress = [{ id: S.assistantId, done: false }];
        if (role === 'host') v.hostCanReveal = S.stage === 'expel_vote' && S.revealUntil != null && ctx.now() <= S.revealUntil && !G.revealed.has(S.expelTarget);
        if (me) {
          const r = G.roles.get(me);
          const isPres = me === S.presidentId, isAsst = me === S.assistantId;
          v.me = {
            id: me, role: r, alive, isPresident: isPres, isAssistant: isAsst,
            mates: r === 'criminal' ? G.roster.filter(isCrim) : null,
            seen: G.seen.get(me) || [],
            canNominate: S.stage === 'nominate' && isPres, nominees: S.stage === 'nominate' && isPres ? nominees() : [],
            canVote: S.stage === 'vote' && alive && voters().includes(me) && !S.votes.has(me), myVote: S.votes.has(me) ? S.votes.get(me) : null,
            hand: S.stage === 'discard1' && isPres ? S.hand1 : S.stage === 'discard2' && isAsst ? S.hand2 : null,
            pen: ['pen_peek', 'pen_kill', 'pen_expel'].includes(S.stage) && isPres ? S.stage : null,
            canExpelVote: S.stage === 'expel_vote' && alive && me !== S.expelTarget && !S.expelVotes.has(me),
            myExpelVote: S.expelVotes.has(me) ? S.expelVotes.get(me) : null,
          };
        }
        if (reveal) {
          v.result = {
            enacted: S.enacted, board: { ...G.board }, presidentId: S.presidentId, assistantId: S.assistantId,
            over: G.over ? { ...G.over, roles: G.roster.map((id) => ({ id, role: G.roles.get(id) })) } : null,
          };
          v.review = S.log;
          v.discussion = S.discussTotal ? { endsAt: S.discussEndsAt, total: S.discussTotal, done: !!S.discussDone } : null;
        }
        return v;
      },

      dispose() { if (S && S.handle) ctx.clearTimer(S.handle); },
    };
  },
};
