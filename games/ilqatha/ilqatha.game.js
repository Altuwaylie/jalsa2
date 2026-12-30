/**
 * إلقطها — منطق الخادم. كل جولة = كلمة سرية. الأدوار بين الفرق (بادئ عشوائي):
 *   clue   : ملمح الفريق يكتب كلمة واحدة خلال مهلة. عند الإرسال يتوقف العداد ويحفظ المتبقي بدقة (ms).
 *   review : الهوست يقبل/يرفض. القبول يكشف التلميح للجميع ويبدأ مؤقت التخمين. الرفض يستأنف مؤقت التلميح بما تبقى دون كشف.
 *   الكلمة تستمر بين الفرق لين أحد يلقطها. الشاشات ما يطلع فيها إلا التلميحات المعتمدة والتخمينات الغلط.
 *   guess  : زملاء الملمح يخمنون بكلمة واحدة. الصحيح = نقاط وإنهاء الجولة. الفشل = الدور للفريق التالي والتلميحات تتراكم.
 * انتهاء المهلة قبل أي تلميح معتمد = خصم نقاط من الملمح وخسارة الدور.
 * عزل الأسرار: الكلمة تراها الشاشة الرئيسية؟ لا. الكلمة للملمح والهوست فقط، والتلميح المعلق للملمح والهوست فقط.
 */
const rules = require('./ilqatha.rules');
const { shuffle, sameAnswer, normalizeAr, cleanText } = require('../../server/util');

/** يتحقق أن المدخل كلمة واحدة فقط */
function parseOneWord(raw, max) {
  const t = cleanText(raw, max + 10);
  if (!t) return { ok: false, reason: 'اكتب كلمة أول' };
  if (/\s/.test(t)) return { ok: false, reason: 'كلمة وحدة بس' };
  if (!/^[\p{L}\p{M}]+$/u.test(t)) return { ok: false, reason: 'حروف بس، بدون أرقام ولا رموز' };
  if (t.length > max) return { ok: false, reason: `طويلة، أقصى شي ${max} حرف` };
  return { ok: true, text: t };
}
const stripAl = (s) => s.replace(/^ال/, '');
const latinDigits = (t) => String(t).replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x0660).replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 0x06F0);

/** تخمين الأسئلة الرقمية/المتقاربة: كلمة واحدة تسمح بالأرقام (٣ أو 3 أو «ثلاثة») */
function parseGuess(raw, max, numeric) {
  if (!numeric) return parseOneWord(raw, max);
  const t = latinDigits(cleanText(raw, max + 10) || '');
  if (!t) return { ok: false, reason: 'اكتب جوابك أول' };
  if (/\s/.test(t)) return { ok: false, reason: 'جواب واحد بس' };
  if (!/^[\p{L}\p{M}\d]+$/u.test(t)) return { ok: false, reason: 'حروف أو أرقام بس' };
  if (t.length > max) return { ok: false, reason: `طويلة، أقصى شي ${max} حرف` };
  return { ok: true, text: t };
}

/** نفس الكلمة بغلطة كتابة بسيطة: حرف علة زايد أو ناقص، حرف مكرر، حرفين متقلبين، أو حروف تتشابه (ض ظ، ذ ز، س ص، ت ط) */
const ALIKE = ['ضظ', 'ذز', 'سص', 'تط', 'ثس', 'اوي'];
function typo(a, b) {
  if (a.length < 5 || b.length < 5 || a[0] !== b[0] || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  if (a.length === b.length) return (a.slice(i + 1) === b.slice(i + 1) && ALIKE.some((s) => s.includes(a[i]) && s.includes(b[i]))) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  const [x, y] = a.length > b.length ? [a, b] : [b, a];
  return x.slice(i + 1) === y.slice(i) && ('اويء'.includes(x[i]) || x[i] === x[i - 1]);
}
const key = (s) => stripAl(normalizeAr(s)).replace(/\s/g, '').replace(/(.{2})ء$/, '$1');
const known = new Set(rules.words.filter((w) => w.type === 'word').flatMap((w) => [w.word, ...(w.acceptedAnswers || [])]).map(key));

/** هل التخمين صحيح لهذا العنصر؟ word/convergent: مطابقة نصية؛ numeric_estimate: قيمة ضمن ± tolerance */
function isCorrect(item, text) {
  const answers = [item.word, ...(item.acceptedAnswers || [])];
  if (answers.some((a) => sameAnswer(latinDigits(a), latinDigits(text)))) return true;
  if (item.type === 'word') {
    const g = key(text), ks = answers.map(key);
    if (ks.includes(g) || ks.some((k) => k.endsWith('ه') && g === k.slice(0, -1) + 'ات')) return true;
    return !known.has(g) && ks.some((k) => typo(k, g));                    // كلمة ثانية معروفة ما تنحسب غلطة كتابة (طيارة وسيارة)
  }
  if (item.type === 'numeric_estimate' && /^\d+(\.\d+)?$/.test(latinDigits(text))) {
    return Math.abs(Number(latinDigits(text)) - Number(item.answer)) <= (item.tolerance || 0);
  }
  return false;
}

module.exports = {
  id: 'ilqatha',
  name: 'إلقطها',
  icon: 'target',
  tagline: 'لمح بكلمة وحدة، وفريقك يلقطها',
  clientScript: 'ilqatha.client.js',
  rules,
  needsTeams: true,
  autoMic: 'اللي يلمح ينكتم لين تنكشف الكلمة، عشان ما تطلع منه بالغلط',
  helpers: { parseOneWord, parseGuess, isCorrect },

  /** شرط بدء اللعبة: فريقان على الأقل ولا فريق أقل من لاعبين */
  canStart({ teams, solo }) {
    const T = rules.teams;
    if (solo) return 'إلقطها تحتاج فرق: خل عدد الفرق من 2 إلى ' + T.max;
    const filled = teams.filter((t) => t.members.length > 0);
    if (filled.length < T.min) return `إلقطها تحتاج ${T.min} فرق على الأقل وفيها لاعبين`;
    if (filled.length > T.max) return `أقصى شي ${T.max} فرق`;
    if (filled.some((t) => t.members.length < T.minPlayersPerTeam)) return `كل فريق لازم فيه ${T.minPlayersPerTeam} لاعبين على الأقل`;
    return null;
  },

  createInstance(ctx) {
    const R = ctx.rules;
    const TR = R.turnRules;
    const G = { given: {} };   // given: كم جولة جا فيها دور كل فريق (يحدد مين يلمح)
           // حالة اللعبة كلها (معزولة داخل هذا الكائن فقط)
    let S = null;                         // حالة الجولة
    let C = null;                         // الدور الحالي

    const online = (id) => ctx.active().includes(id);

    /** قائد الفريق (الملمح): ثابت طوال الجولة، ويدور للعضو اللي بعده في أول جولة ثانية يجي فيها دور الفريق.
     *  الجولة اللي ما وصل فيها الدور للفريق ما تنحسب، عشان ما يضيع على أحد دوره في التلميح */
    function nextGiver(t) {
      if (!S.came.has(t.id)) { S.came.add(t.id); G.given[t.id] = (G.given[t.id] || 0) + 1; }
      const g = t.members[(G.given[t.id] - 1) % t.members.length];
      return online(g) ? g : null;
    }

    function clearTurnTimer() { if (C && C.handle) { ctx.clearTimer(C.handle); C.handle = null; } }

    function startTurn() {
      clearTurnTimer();
      C = null;
      while (S.idle < S.order.length * TR.idleCycles) {
        const t = S.order[(S.startIdx + S.turnNo) % S.order.length];
        const giver = nextGiver(t);
        const guessers = t.members.filter((id) => id !== giver);
        if (giver && guessers.some(online)) {
          C = {
            teamId: t.id, giverId: giver, guesserIds: guessers, phase: 'clue', no: S.turnNo + 1,
            clueRemainingMs: TR.cluePhase.timeLimit * 1000, clueEndsAt: null, guessEndsAt: null,
            pending: null, rejects: 0, guesses: new Map(), guessLockedBy: null, handle: null,
          };
          S.knows.add(giver);
          if (!S.starterId) ctx.memory.lastStarter = S.starterId = t.id;   // اللي بدا فعلا (مو المجدول لو انقطع)
          armClue(C.clueRemainingMs);
          ctx.cue('start', { to: 'all' });
          return;
        }
        S.log.push({ id: giver || t.members[0], ok: null, text: 'راح دور الفريق', reason: 'ما فيه لاعبين متصلين كفاية' });
        S.turnNo++; S.idle++;
      }
      endRound('exhausted');
    }

    function armClue(ms) {
      C.clueEndsAt = ctx.now() + ms;
      C.handle = ctx.setTimer(onClueTimeout, ms);
    }

    function nextTurn() { S.turnNo++; startTurn(); }

    function onClueTimeout() {
      if (!C || C.phase !== 'clue') return;
      const pen = TR.timeoutPenalty.points;
      ctx.award(C.giverId, -pen);
      ctx.stat(C.giverId, 'wrong', 1);
      ctx.stat(C.giverId, 'clueTimeout', 1);
      S.log.push({ id: C.giverId, ok: false, text: 'خلص وقته بدون تلميح', reason: `نقص ${pen} من نقاطه وراح الدور للفريق الثاني` });
      ctx.notify(C.giverId, `خلص وقتك! نقصت ${pen} وراح دور فريقك`, 'warn');
      ctx.cue('wrong', { to: 'all' });
      S.idle++;
      nextTurn();
    }

    function onGuessTimeout() {
      if (!C || C.phase !== 'guess') return;
      fail('خلص وقت التخمين');
    }

    function fail(reason) {
      S.log.push({ id: C.giverId, ok: false, text: `ما لقطوها من «${S.clues[S.clues.length - 1].text}»`, reason: `${reason}، والدور راح للفريق الثاني` });
      ctx.cue('wrong', { to: 'all' });
      nextTurn();
    }

    const guessersOnline = () => C.guesserIds.filter(online);

    function endRound(reason) {
      clearTurnTimer();
      if (C) C.phase = 'done';
      if (!S.result) S.result = { success: false, reason };
      S.stage = 'reveal';
      ctx.finishRound();
    }

    function validClue(text) {
      const w = S.item.word;
      const answers = [w, ...(S.item.acceptedAnswers || [])];
      if (answers.some((a) => sameAnswer(a, text))) return 'ما يصير تقول الكلمة نفسها';
      const nt = normalizeAr(text);
      for (const a of answers) {
        let na = stripAl(normalizeAr(a));
        if (na.length > 3 && na.endsWith('ه')) na = na.slice(0, -1);      // ‏تاء مربوطة: «قهوة» → «قهو» لالتقاط «قهوتي»
        if (na.length >= 3 && (nt.includes(na) || (nt.length >= 3 && na.includes(stripAl(nt))))) return 'تلميحك قريب مرة من الكلمة، غيره';
      }
      if (S.clues.some((c) => sameAnswer(c.text, text))) return 'هذا التلميح انقال قبل';
      return null;
    }

    /** حروف الكلمة الأصلية بدون حروف العلة: «كتاب» و«مكتبة» و«كاتب» كلها من كتب */
    const bones = (w) => stripAl(normalizeAr(w)).replace(/[اويهء]/g, '');
    /** فحص أشد لما ما يكون فيه هوست يراجع التلميح */
    function strictClue(text) {
      if (!/^[ء-ي\u064B-\u0652]+$/.test(text)) return 'اكتب كلمة عربية بس، بدون أرقام ولا إنجليزي';
      if (new Set(normalizeAr(text)).size < 2) return 'هذي مو كلمة، اكتب غيرها';
      const b = bones(text);
      if ([S.item.word, ...(S.item.acceptedAnswers || [])].some((a) => { const x = bones(a); return x.length >= 3 && b.includes(x); })) return 'تلميحك من نفس أصل الكلمة، غيره';
      return null;
    }
    function approve(reason) {
      S.clues.push({ n: S.clues.length + 1, teamId: C.teamId, giverId: C.giverId, text: C.pending.text });
      S.log.push({ id: C.giverId, ok: true, text: `لمح بـ «${C.pending.text}»`, reason });
      C.pending = null;
      S.idle = 0; S.appeal = null;
      C.phase = 'guess';
      C.guessEndsAt = ctx.now() + TR.guessingPhase.timeLimit * 1000;
      C.handle = ctx.setTimer(onGuessTimeout, TR.guessingPhase.timeLimit * 1000);
      ctx.cue('hint', { to: 'all' });
    }

    return {
      startRound() {
        const item = ctx.takeItems(R.words.filter((x) => R.playTypes.includes(x.type)), 1, (x) => x.word)[0];
        const teams = ctx.teams().map((t) => ({ id: t.id, members: t.members })).filter((t) => t.members.length > 0);
        const order = teams.map((t) => t);                     // ترتيب الفرق ثابت، والبادئ يتغير كل جولة
        const startIdx = 0;
        S = {
          item, stage: 'play', teams, order: order.length ? order : teams, startIdx,
          turnNo: 0, idle: 0,                       // idle: كم دور ورا بعض مر بدون ولا تلميح
          wrong: [], appeal: null,                  // wrong: كل التخمينات الغلط في الجولة، appeal: آخر تخمين غلط يقدر الهوست يحسبه صح
          clues: [], log: [], result: null, came: new Set(), knows: new Set(), starterId: null,
        };
        // أول جولة يبدا فريق عشوائي، وبعدها كل جولة يبدا الفريق اللي بعد آخر فريق بدا (ويكمل حتى لو بدت لعبة جديدة في نفس الغرفة)
        const last = S.order.findIndex((t) => t.id === ctx.memory.lastStarter);
        S.startIdx = last >= 0 ? (last + 1) % S.order.length : Math.floor(ctx.random() * S.order.length) % S.order.length;
        startTurn();
      },

      onAction(pid, type, data) {
        if (!S || S.stage !== 'play' || !C) return;
        if (type === 'clue') {
          if (C.phase !== 'clue' || pid !== C.giverId) return;
          const p = parseOneWord(data.text, R.maxWordLength);
          if (!p.ok) return ctx.notify(pid, p.reason, 'warn');
          const bad = validClue(p.text) || (ctx.hostPlays ? strictClue(p.text) : null);
          if (bad) return ctx.notify(pid, bad, 'warn');
          const left = C.clueEndsAt - ctx.now();
          if (left <= 0) return;                               // انتهى الوقت فعليا (المؤقت على وشك الإطلاق)
          clearTurnTimer();
          C.clueRemainingMs = left;                            // حفظ المتبقي بدقة
          C.clueEndsAt = null;
          C.pending = { text: p.text };
          C.phase = 'review';
          ctx.cue('vote', { to: 'all' });
          if (ctx.hostPlays) approve('التلميح نظامي والفريق بدا يخمن');             // الهوست يلعب معهم: الفحص التلقائي هو الحكم
        } else if (type === 'guess') {
          if (C.phase !== 'guess' || !C.guesserIds.includes(pid)) return;
          // قفل التخمين الجماعي: أول إرسال من أي عضو يقفل الباب على بقية الفريق (يحسم على الخادم)
          if (C.guessLockedBy) return ctx.notify(pid, 'زميلك سبقك وخمن', 'warn');
          const p = parseGuess(data.text, R.maxWordLength, S.item.type !== 'word');
          if (!p.ok && isCorrect(S.item, cleanText(data.text, R.maxWordLength))) { p.ok = true; p.text = cleanText(data.text, R.maxWordLength); }      // «آيس كريم» كلمتين وهي صح
          if (!p.ok) return ctx.notify(pid, p.reason, 'warn');
          if (S.wrong.some((w) => key(w.text) === key(p.text))) return ctx.notify(pid, 'هذي انقالت قبل وطلعت غلط، غيرها', 'warn');
          C.guessLockedBy = pid;
          C.guesses.set(pid, [p.text]);
          ctx.stat(pid, 'answers', 1);
          if (isCorrect(S.item, p.text)) return success(pid, p.text);
          ctx.stat(pid, 'wrong', 1);
          ctx.stat(pid, 'guessWrong', 1);
          S.log.push({ id: pid, ok: false, text: `خمن «${p.text}»`, reason: 'مو هي، وللفريق تخمين واحد بس' });
          S.wrong.push({ id: pid, text: p.text, n: S.clues.length });
          S.appeal = { pid, text: p.text, teamId: C.teamId, giverId: C.giverId, from: C.guessEndsAt - TR.guessingPhase.timeLimit * 1000, at: ctx.now() };
          ctx.cue('wrong', { to: 'all' });
          fail('التخمين طلع غلط');
        }
      },

      /** قرارات الهوست: approve | reject */
      onHostAction(type) {
        if (type === 'count' && S && S.stage === 'play' && S.appeal) {      // الهوست يشوف التخمين صح: تنحسب للفريق اللي قاله
          const a = S.appeal;
          S.wrong = S.wrong.filter((w) => w.text !== a.text);
          ctx.stat(a.pid, 'wrong', -1); ctx.stat(a.pid, 'guessWrong', -1);
          return success(a.pid, a.text, a);
        }
        if (!S || S.stage !== 'play' || !C || C.phase !== 'review' || !C.pending) return;
        if (type === 'approve') {
          approve('الهوست وافق والفريق بدا يخمن');
          ctx.notify(C.giverId, 'الهوست وافق على تلميحك', 'ok');
        } else if (type === 'reject') {
          S.log.push({ id: C.giverId, ok: false, text: `الهوست رفض «${C.pending.text}»`, reason: 'كمل بالوقت الباقي وكتب غيره' });
          C.pending = null;
          C.rejects++;
          ctx.stat(C.giverId, 'clueRejected', 1);
          C.phase = 'clue';
          armClue(C.clueRemainingMs);                          // استكمال المؤقت القديم من حيث توقف
          ctx.notify(C.giverId, `الهوست رفض تلميحك، اكتب غيره (باقي ${Math.ceil(C.clueRemainingMs / 1000)} ثانية)`, 'warn');
          ctx.cue('wrong', { to: C.giverId });
        }
      },

      onPresence() {
        if (!S || S.stage !== 'play' || !C) return;
        if (C.phase === 'clue' && !online(C.giverId)) {
          S.log.push({ id: C.giverId, ok: null, text: 'انقطع اللي يلمح', reason: 'راح الدور بدون خصم' });
          return nextTurn();
        }
        if (C.phase === 'guess' && !guessersOnline().length) fail('ما فيه أحد متصل يخمن');
      },

      forceEnd() {
        if (!S || S.stage !== 'play') return;
        S.result = { success: false, reason: 'forced' };
        S.log.push({ id: C ? C.giverId : null, ok: null, text: 'الهوست أنهى الجولة', reason: 'ما فيه نقاط هالجولة' });
        endRound('forced');
      },

      /** المايك التلقائي: كل من لمح في هذي الجولة يعرف الكلمة، فيبقى مكتوم لين تنكشف */
      hush(pid) { return !!S && S.stage === 'play' && S.knows.has(pid); },

      view(role, pid) {
        if (!S) return null;
        const reveal = S.stage === 'reveal';
        const phase = C ? C.phase : 'done';
        const isGiver = !!C && role === 'player' && pid === C.giverId;
        const isHost = role === 'host';
        const v = {
          stage: S.stage, phase,
          phaseLabel: reveal ? 'هذا الجواب' : phase === 'clue' ? 'ننتظر التلميح' : phase === 'review' ? 'التلميح عند الهوست' : 'الفريق يخمن',
          teamId: C ? C.teamId : null, giverId: C ? C.giverId : null, guesserIds: C ? C.guesserIds : [],
          turn: C ? C.no : 0, skipLabel: 'أنه هذي الكلمة',
          kind: S.item.type || 'word', prompt: S.item.type !== 'word' ? S.item.prompt : null,   // نص السؤال علني؛ الإجابة سرية
          clues: S.clues.map((c) => ({ n: c.n, teamId: c.teamId, giverId: c.giverId, text: c.text })),   // المعتمدة فقط
          timer: null,
          progress: C ? [{ id: C.giverId, done: C.phase !== 'clue' }, ...C.guesserIds.map((id) => ({ id, done: (C.guesses.get(id) || []).length > 0 }))] : [],
        };
        if (C && !reveal) {
          if (C.phase === 'clue') v.timer = { kind: 'clue', endsAt: C.clueEndsAt, total: TR.cluePhase.timeLimit * 1000 };
          else if (C.phase === 'review') v.timer = { kind: 'clue', paused: true, remainingMs: C.clueRemainingMs, total: TR.cluePhase.timeLimit * 1000 };
          else if (C.phase === 'guess') v.timer = { kind: 'guess', endsAt: C.guessEndsAt, total: TR.guessingPhase.timeLimit * 1000 };
          v.reviewing = C.phase === 'review';                  // علم فقط — بلا نص التلميح
          v.rejects = C.rejects;
          v.guessLockedBy = C.guessLockedBy || null;
          // التخمينات الخاطئة لا تكشف الكلمة، وهي مفيدة للجميع
          v.wrongGuesses = S.wrong;
        }
        if (!reveal) {
          if (isGiver || isHost) v.word = S.item.word;         // الأسرار: الملمح والهوست فقط
          if ((isGiver || isHost) && C && C.pending) v.pending = C.pending.text;
          if (isHost && S.appeal) v.appeal = { id: S.appeal.pid, text: S.appeal.text };
        } else {
          v.word = S.item.word;
          v.result = S.result;
          v.review = S.log.map((l) => ({ id: l.id, ok: l.ok, text: l.text, reason: l.reason }));
        }
        return v;
      },

      dispose() { clearTurnTimer(); },
    };

    /** late: تخمين حسبه الهوست بعد ما راح الدور { teamId, giverId, from, at } */
    function success(pid, text, late) {
      const t = late || { teamId: C.teamId, giverId: C.giverId, from: C.guessEndsAt - TR.guessingPhase.timeLimit * 1000, at: ctx.now() };
      const arr = R.points.successByClue;
      const pts = arr[Math.min(Math.max(S.clues.length, 1) - 1, arr.length - 1)];
      ctx.award(t.giverId, pts);
      ctx.award(pid, pts);
      ctx.stat(pid, 'time', Math.max(1, t.at - t.from) / 1000);   // بالثواني مثل بقية الألعاب
      ctx.stat(pid, 'guessOk', 1);
      if (S.clues.length === 1) ctx.stat(t.giverId, 'oneClue', 1);
      if (S.clues.some((c) => c.teamId !== t.teamId)) ctx.stat(pid, 'steal', 1);
      S.log.push({ id: pid, ok: true, text: `قال «${text}» ولقطها`, reason: `${late ? 'الهوست حسبها صح. ' : ''}+${pts} له وللي لمح (التلميح رقم ${S.clues.length})` });
      S.result = { success: true, teamId: t.teamId, giverId: t.giverId, guesserId: pid, points: pts, clues: S.clues.length };
      ctx.cue('correct', { to: 'all' });
      endRound('success');
    }
  },
};
