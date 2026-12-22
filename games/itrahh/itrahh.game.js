/**
 * اطرحه — منطق الخادم. مراحل الجولة: write → vote → reveal.
 * سرية «الشخص المختلف»: سؤاله لا يظهر لأحد غيره، والشاشة الكبيرة لا تعرض أي سؤال أثناء الكتابة
 * (حتى لا يلاحظ المختلف أن سؤاله يخالف المعروض).
 * القواعد الحاسمة:
 *  - لا يصوت أحد لنفسه. المنقطع لا يعطل المرحلة. تصويت المختلف لا يغير أي نقاط.
 *  - نقاط المختلف = عدد اللاعبين العاديين الذين صوتوا لغيره (من لم يصوت لا يحتسب لصالحه).
 *  - تدوير عادل: يختار المختلف ممن كان مختلفا أقل عدد مرات (عشوائي عند التساوي).
 */
const rules = require('./itrahh.rules');
const { shuffle, cleanText } = require('../../server/util');

module.exports = {
  id: 'itrahh',
  name: 'اطرحه',
  icon: 'search',
  tagline: 'واحد منكم سؤاله غير، اكشفوه',
  clientScript: 'itrahh.client.js',
  rules,

  createInstance(ctx) {
    const R = ctx.rules;
    let S = null;

    function allIn(map) {
      const active = ctx.active().filter((id) => S.roster.includes(id));
      return active.length > 0 && active.every((id) => map.has(id));
    }
    function check() {
      if (!S) return;
      if (S.stage === 'write' && allIn(S.answers)) startVote();
      else if (S.stage === 'vote' && allIn(S.votes)) reveal();
    }
    function startVote() {
      if (S.stage !== 'write') return;
      S.stage = 'vote';
      S.voteStartedAt = ctx.now();
      ctx.clearTimer(S.timer); S.timer = null;
      S.voteLimitAt = R.voteTimeLimitSeconds ? ctx.now() + R.voteTimeLimitSeconds * 1000 : null;
      if (R.voteTimeLimitSeconds) S.timer = ctx.setTimer(() => reveal(), R.voteTimeLimitSeconds * 1000);
      ctx.cue('vote', { to: 'all' });
      check();
    }
    function reveal() {
      if (S.stage !== 'vote') return;
      S.stage = 'reveal';
      ctx.clearTimer(S.timer); S.timer = null;
      S.fooled = 0;
      for (const voter of S.roster.filter((id) => id !== S.oddId)) {
        if (!S.votes.has(voter)) continue;
        if (S.votes.get(voter) === S.oddId) {
          ctx.award(voter, R.points.correctVote);
          ctx.stat(voter, 'correct', 1);
          ctx.stat(voter, 'correctTime', S.voteSecs.get(voter));
        } else {
          ctx.stat(voter, 'wrong', 1);
          ctx.award(S.oddId, R.points.foolPerPlayer);         // نجح في تضليل هذا اللاعب
          ctx.stat(S.votes.get(voter), 'accused', 1);
          S.fooled++;
        }
      }
      const voted = S.roster.filter((id) => id !== S.oddId && S.votes.has(id)).length;
      if (voted >= 3 && S.fooled === voted) ctx.stat(S.oddId, 'escaped', 1);
      if (voted >= 3 && S.fooled === 0) ctx.stat(S.oddId, 'busted', 1);
      ctx.finishRound();
    }

    function buildReview() {
      const name = (id) => (ctx.player(id) || { name: '—' }).name;
      const items = [...S.rejects];
      for (const id of S.roster) {
        if (id === S.oddId) {
          items.push({ id, ok: true, text: 'هو صاحب السؤال المختلف', reason: S.fooled ? `نال ${S.fooled * R.points.foolPerPlayer} نقطة لأن ${S.fooled} ما كشفوه` : 'الكل كشفه' });
          if (!S.answers.has(id)) items.push({ id, ok: null, text: 'لم يكتب جواب', reason: 'خلص الوقت قبل يرسل' });
          continue;
        }
        if (!S.answers.has(id)) items.push({ id, ok: null, text: 'لم يكتب جواب', reason: 'خلص الوقت قبل يرسل' });
        const t = S.votes.get(id);
        if (!t) items.push({ id, ok: null, text: 'لم يصو\u0651ت', reason: 'ما أخذ نقاط' });
        else if (t === S.oddId) items.push({ id, ok: true, text: `صوت على ${name(t)} وطلع هو المختلف`, reason: `+${R.points.correctVote} نقطة` });
        else items.push({ id, ok: false, text: `صوت على ${name(t)} وهو بريء`, reason: 'ما أخذ شي، والمختلف زاد نقطة' });
      }
      return items;
    }

    /** اختيار المختلف: الأقل مرات سابقة (تدوير عادل) ثم عشوائي */
    function chooseOdd(roster) {
      const hist = ctx.memory.oddCounts || (ctx.memory.oddCounts = {});
      const min = Math.min(...roster.map((id) => hist[id] || 0));
      const pool = roster.filter((id) => (hist[id] || 0) === min);
      const id = shuffle(pool)[0];
      hist[id] = (hist[id] || 0) + 1;
      return id;
    }

    return {
      startRound() {
        const roster = ctx.active();
        const pair = ctx.takeItems(R.pairs, 1, (p) => p.main)[0];
        S = {
          pair, roster, oddId: chooseOdd(roster), stage: 'write', rejects: [], fooled: 0,
          answers: new Map(), votes: new Map(), voteSecs: new Map(), startedAt: ctx.now(), voteStartedAt: null, timer: null,
          writeLimitAt: R.writeTimeLimitSeconds ? ctx.now() + R.writeTimeLimitSeconds * 1000 : null, voteLimitAt: null,
        };
        if (R.writeTimeLimitSeconds) S.timer = ctx.setTimer(() => startVote(), R.writeTimeLimitSeconds * 1000);
      },

      onAction(pid, type, data) {
        if (!S || !S.roster.includes(pid)) return;
        if (type === 'write' && S.stage === 'write') {
          if (S.answers.has(pid)) return;
          const text = cleanText(data.text, R.maxAnswerLength);
          if (!text) return;
          S.answers.set(pid, text);
          ctx.cue('tap', { to: pid });
          check();
        } else if (type === 'vote' && S.stage === 'vote') {
          if (S.votes.has(pid)) return;
          const target = String(data.playerId || '');
          if (target === pid) {                                      // يمنع التصويت لنفسك
            S.rejects.push({ id: pid, ok: false, text: 'حاول يصوت لنفسه', reason: 'لا يجوز التصويت لنفسك' });
            ctx.cue('wrong', { to: pid });
            return;
          }
          if (!S.roster.includes(target)) return;
          S.votes.set(pid, target);
          S.voteSecs.set(pid, (ctx.now() - S.voteStartedAt) / 1000);
          if (pid !== S.oddId) {
            ctx.stat(pid, 'answers', 1);
            ctx.stat(pid, 'time', (ctx.now() - S.voteStartedAt) / 1000);
          }
          ctx.cue('tap', { to: pid });
          check();
        }
      },

      onPresence() { check(); },
      forceEnd() {
        if (!S) return;
        if (S.stage === 'write') startVote();
        else if (S.stage === 'vote') reveal();
      },

      view(role, pid) {
        if (!S) return null;
        const map = S.stage === 'write' ? S.answers : S.votes;
        const v = {
          stage: S.stage,
          phaseLabel: S.stage === 'write' ? 'اكتبوا جوابكم بالسر' : S.stage === 'vote' ? 'مين صاحب السؤال المختلف؟' : 'هذا المختلف',
          progress: S.roster.map((id) => ({ id, done: S.stage === 'reveal' ? true : map.has(id) })),
          deadline: S.stage === 'write' ? S.writeLimitAt : S.voteLimitAt,
        };
        const mine = role === 'player' && S.roster.includes(pid);
        if (mine) {
          v.me = { wrote: S.answers.has(pid), myText: S.answers.get(pid) || null, voted: S.votes.get(pid) || null };
          if (S.stage === 'write') v.question = pid === S.oddId ? S.pair.odd : S.pair.main;   // كل يرى سؤاله فقط
        }
        if (S.stage === 'vote' || S.stage === 'reveal') {
          v.mainQuestion = S.pair.main;
          v.answers = S.roster.map((id) => ({ id, text: S.answers.get(id) || null }));
        }
        if (S.stage === 'reveal') {
          v.oddId = S.oddId;
          v.oddQuestion = S.pair.odd;
          v.votes = [...S.votes].map(([voter, target]) => ({ voter, target }));
          v.review = buildReview();
        }
        return v;
      },
    };
  },
};
