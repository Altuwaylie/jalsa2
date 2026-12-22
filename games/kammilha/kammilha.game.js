/**
 * كملها — منطق الخادم. مراحل الجولة: write (تضليل) → vote (تصويت) → reveal.
 * القواعد الحاسمة:
 *  - الجولة لا تنتهي إلا بعد انتهاء جميع اللاعبين المتصلين من كل مرحلة (أو بقرار الهوست / حد زمني اختياري).
 *  - المنقطع لا يعطل المرحلة؛ وإن عاد قبل انتهائها يكمل دوره. وتصويت من صوت ثم انقطع يحتسب.
 *  - إجابة التضليل المطابقة للصحيحة (بعد التطبيع) ترفض، والمتطابقة بين لاعبين تدمج ويتشاركون نقاط الفخ.
 *  - يمنع اختيار إجابتك الخاصة (أو المدموجة معك).
 */
const rules = require('./kammilha.rules');
const { shuffle, sameAnswer, normalizeAr, cleanText, uid } = require('../../server/util');

module.exports = {
  id: 'kammilha',
  name: 'كملها',
  icon: 'quill',
  tagline: 'اكتب جواب يخدعهم، واصطاد الصح',
  clientScript: 'kammilha.client.js',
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
      if (S.stage === 'write' && allIn(S.fakes)) startVote();
      else if (S.stage === 'vote' && allIn(S.votes)) reveal();
    }

    function startVote() {
      if (S.stage !== 'write') return;
      S.stage = 'vote';
      S.voteStartedAt = ctx.now();
      ctx.clearTimer(S.timer); S.timer = null;
      // دمج الإجابات المتطابقة في خيار واحد (يشترك أصحابها في نقاط الفخ)
      const groups = new Map();
      for (const [pid, text] of S.fakes) {
        const k = normalizeAr(text).replace(/^ال/, '');
        if (!groups.has(k)) groups.set(k, { text, authors: [] });
        groups.get(k).authors.push(pid);
      }
      S.merged = [...groups.values()].filter((g) => g.authors.length > 1);
      const opts = [{ text: S.item.answer, isTruth: true, authors: [] }, ...[...groups.values()].map((g) => ({ ...g, isTruth: false }))];
      S.options = shuffle(opts).map((o) => ({ ...o, id: 'o' + uid(4) }));
      S.voteLimitAt = R.voteTimeLimitSeconds ? ctx.now() + R.voteTimeLimitSeconds * 1000 : null;
      if (R.voteTimeLimitSeconds) S.timer = ctx.setTimer(() => reveal(), R.voteTimeLimitSeconds * 1000);
      ctx.cue('vote', { to: 'all' });
      check();
    }

    function reveal() {
      if (S.stage !== 'vote') return;
      S.stage = 'reveal';
      ctx.clearTimer(S.timer); S.timer = null;
      for (const [voter, optId] of S.votes) {
        const o = S.options.find((x) => x.id === optId);
        if (!o) continue;
        if (o.isTruth) {
          ctx.award(voter, R.points.correctPick);
          ctx.stat(voter, 'correct', 1);
        } else {
          ctx.stat(voter, 'wrong', 1);
          for (const a of o.authors) { ctx.award(a, R.points.foolPerPlayer); ctx.stat(a, 'fooled', 1); }
        }
      }
      ctx.finishRound();
    }

    function buildReview() {
      const name = (id) => (ctx.player(id) || { name: '—' }).name;
      const items = [];
      for (const r of S.rejects) items.push({ id: r.id, ok: false, text: `«${r.text}»`, reason: r.reason });
      for (const m of S.merged) items.push({ id: m.authors[0], ok: true, text: `«${m.text}»`, reason: `نفس الجواب من ${m.authors.map(name).join(' و ')}، د\u064Fمجتا في خيار واحد وكل واحد ياخذ نقاط الفخ` });
      for (const id of S.roster) {
        if (!S.fakes.has(id)) items.push({ id, ok: null, text: 'لم يكتب شي', reason: 'خلص الوقت قبل يرسل' });
        const optId = S.votes.get(id);
        if (!optId) { items.push({ id, ok: null, text: 'لم يصو\u0651ت', reason: 'ما أخذ نقاط' }); continue; }
        const o = S.options.find((x) => x.id === optId);
        if (o.isTruth) items.push({ id, ok: true, text: 'اختار الجواب الصح', reason: `+${R.points.correctPick} نقطة` });
        else items.push({ id, ok: false, text: `صدق «${o.text}»`, reason: `كذبة كتبها ${o.authors.map(name).join(' و ')} وأخذ نقطة الفخ` });
      }
      return items;
    }

    return {
      startRound() {
        const item = ctx.takeItems(R.items, 1, (x) => x.text)[0];
        S = {
          item, stage: 'write', roster: ctx.active(), fakes: new Map(), options: [], votes: new Map(), rejects: [], merged: [], knew: new Set(),
          startedAt: ctx.now(), voteStartedAt: null, timer: null,
          writeLimitAt: R.writeTimeLimitSeconds ? ctx.now() + R.writeTimeLimitSeconds * 1000 : null, voteLimitAt: null,
        };
        if (R.writeTimeLimitSeconds) S.timer = ctx.setTimer(() => startVote(), R.writeTimeLimitSeconds * 1000);
      },

      onAction(pid, type, data) {
        if (!S || !S.roster.includes(pid)) return;
        if (type === 'write' && S.stage === 'write') {
          if (S.fakes.has(pid)) return;                       // مقفلة بعد الإرسال
          const text = cleanText(data.text, R.maxAnswerLength);
          if (!text) return;
          const accepted = [S.item.answer, ...(S.item.acceptedAnswers || S.item.accept || [])];
          if (accepted.some((a) => sameAnswer(a, text))) {
            S.rejects.push({ id: pid, text, reason: 'انرفضت لأنها هي الجواب الصح' });
            if (!S.knew.has(pid)) { S.knew.add(pid); ctx.stat(pid, 'truthTyped', 1); }
            ctx.cue('wrong', { to: pid });
            ctx.notify(pid, 'هذا هو الجواب الصح! اكتب شي غلط يخدعهم', 'warn');
            return;
          }
          S.fakes.set(pid, text);
          ctx.stat(pid, 'wrote', 1);
          ctx.cue('tap', { to: pid });
          check();
        } else if (type === 'vote' && S.stage === 'vote') {
          if (S.votes.has(pid)) return;
          const o = S.options.find((x) => x.id === data.optionId);
          if (!o) return;
          if (o.authors.includes(pid)) {                       // يمنع اختيار إجابتك
            S.rejects.push({ id: pid, text: o.text, reason: 'لا يجوز اختيار إجابتك الخاصة' });
            ctx.cue('wrong', { to: pid });
            return;
          }
          S.votes.set(pid, o.id);
          ctx.stat(pid, 'answers', 1);
          ctx.stat(pid, 'time', (ctx.now() - S.voteStartedAt) / 1000);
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
        const map = S.stage === 'write' ? S.fakes : S.votes;
        const v = {
          stage: S.stage,
          phaseLabel: S.stage === 'write' ? 'اكتبوا جواب يخدع الباقين' : S.stage === 'vote' ? 'اختاروا الجواب الصح' : 'هذا الجواب الصح',
          prompt: S.item.text,
          progress: S.roster.map((id) => ({ id, done: S.stage === 'reveal' ? true : map.has(id) })),
          deadline: S.stage === 'write' ? S.writeLimitAt : S.voteLimitAt,
        };
        const mine = role === 'player' && S.roster.includes(pid);
        if (mine) v.me = { wrote: S.fakes.has(pid), myText: S.fakes.get(pid) || null, voted: S.votes.get(pid) || null };
        if (S.stage === 'vote') {
          v.options = S.options.map((o) => ({ id: o.id, text: o.text, mine: mine && o.authors.includes(pid) }));
        }
        if (S.stage === 'reveal') {
          const votersOf = (id) => [...S.votes].filter(([, oid]) => oid === id).map(([vid]) => vid);
          const truth = S.options.find((o) => o.isTruth);
          v.answer = S.item.answer;
          v.truth = { text: truth.text, voters: votersOf(truth.id), pointsEach: R.points.correctPick };
          v.decoys = S.options.filter((o) => !o.isTruth).map((o) => {
            const voters = votersOf(o.id);
            return { id: o.id, text: o.text, authors: o.authors, voters, pointsEach: voters.length * R.points.foolPerPlayer };
          }).sort((a, b) => b.voters.length - a.voters.length);
          v.review = buildReview();
        }
        return v;
      },
    };
  },
};
