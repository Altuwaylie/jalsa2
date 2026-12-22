/**
 * رتبها — منطق الخادم.
 * كل الأرقام والأزمنة والمحتوى تأتي من ratibha.rules.js (لا قيم ثابتة هنا).
 *
 * التحقق من الإجابة (انظر rules.validation):
 *   تطبيع عربي → مطابقة word / acceptedAnswers / قاموس الكلمات بمجموعة الأحرف (anagram).
 * التعادل: من أنهى في نفس اللحظة (بالملي ثانية) يتشاركان المركز والنقاط.
 */
const rules = require('./ratibha.rules');
const { shuffle, normalizeAr } = require('../../server/util');

const REASONS = {
  target: 'هي نفسها كلمة الجولة',
  listed: 'كلمة ثانية صحيحة من نفس الحروف',
  anagram: 'كلمة صحيحة من نفس الحروف',
  rejected: 'ليست كلمة مقبولة من هذي الحروف',
};

/** توقيع مجموعة الأحرف بعد التطبيع */
const sig = (w) => [...normalizeAr(w).replace(/\s/g, '')].sort().join('');

/** يبني خريطة الإجابات المقبولة: نص مطبع → { text, kind } */
function buildAccepted(item, R) {
  const s = sig(item.word);
  const map = new Map();
  const add = (w, kind) => {
    if (sig(w) !== s) return false;                 // لا بد أن تستخدم كل الأحرف بالضبط
    const k = normalizeAr(w);
    if (!map.has(k)) map.set(k, { text: w, kind });
    return true;
  };
  add(item.word, 'target');
  (item.acceptedAnswers || []).forEach((w) => add(w, 'listed'));
  if (!R.validation || R.validation.useDictionaryAnagrams !== false) (R.dictionary || []).forEach((w) => add(w, 'anagram'));
  return map;
}

/** تقييم تخمين: يرجع { ok, kind, text, reason } */
function judge(accepted, guess) {
  const hit = accepted.get(normalizeAr(guess));
  if (hit) return { ok: true, kind: hit.kind, text: guess, reason: REASONS[hit.kind] };
  return { ok: false, kind: 'rejected', text: guess, reason: REASONS.rejected };
}

module.exports = {
  id: 'ratibha',
  name: 'رتبها',
  icon: 'tiles',
  tagline: 'حروف ملخبطة، رتبها قبل الكل',
  clientScript: 'ratibha.client.js',
  rules,
  helpers: { buildAccepted, judge, sig, REASONS },

  createInstance(ctx) {
    const R = ctx.rules;
    let S = null;

    function scramble(word) {
      const chars = [...word];
      let order;
      for (let i = 0; i < 30; i++) {
        order = shuffle(chars.map((_, k) => k));
        if (order.map((k) => chars[k]).join('') !== word) break;
      }
      return order.map((k, pos) => ({ i: pos, ch: chars[k] }));
    }

    function checkEnd() {
      if (!S || S.stage !== 'play') return;
      const active = ctx.active().filter((id) => S.roster.includes(id));
      const doneActive = active.filter((id) => S.done.has(id)).length;
      if (active.length > 0 && doneActive >= Math.max(1, active.length - 1)) end();
    }

    function end() {
      if (S.stage !== 'play') return;
      S.stage = 'reveal';
      const n = S.roster.length;
      const sorted = [...S.order].sort((a, b) => a.ms - b.ms);      // التعادل بالزمن نفسه
      let place = 0;
      S.ranking = sorted.map((o, idx) => {
        place = idx > 0 && o.ms === sorted[idx - 1].ms ? place : idx + 1;
        const pts = place >= n ? 0 : (R.pointsByRank[place - 1] != null ? R.pointsByRank[place - 1] : R.pointsAfterList);
        ctx.award(o.id, pts);
        ctx.stat(o.id, 'place', place);
        ctx.stat(o.id, 'time', o.ms / 1000);
        ctx.stat(o.id, 'solved', 1);
        if (place === 1) ctx.stat(o.id, 'first', 1);
        if (o.ms < R.hintAfterSeconds * 1000) ctx.stat(o.id, 'noHint', 1);
        o.place = place;
        return { id: o.id, place, ms: o.ms, points: pts, tie: false };
      });
      S.ranking.forEach((r, i) => { r.tie = S.ranking.some((x, j) => j !== i && x.place === r.place); });
      S.unfinished = S.roster.filter((id) => !S.done.has(id));
      S.unfinished.forEach((id) => { ctx.stat(id, 'place', n); ctx.stat(id, 'unfinished', 1); });
      ctx.finishRound();
    }

    return {
      startRound() {
        const item = ctx.takeItems(R.words, 1, (w) => w.word)[0];
        S = {
          item, stage: 'play', tiles: scramble(item.word), accepted: buildAccepted(item, R),
          roster: ctx.active(), done: new Set(), order: [], attempts: new Map(), log: new Map(),
          startedAt: ctx.now(), hintShown: false,
          hintAt: ctx.now() + R.hintAfterSeconds * 1000,
          limitAt: ctx.now() + R.roundTimeLimitSeconds * 1000,
          ranking: null, unfinished: [],
        };
        S.roster.forEach((id) => S.log.set(id, { accepted: null, rejected: [] }));
        ctx.setTimer(() => { S.hintShown = true; ctx.cue('hint', { to: 'all' }); ctx.update(); }, R.hintAfterSeconds * 1000);
        ctx.setTimer(() => end(), R.roundTimeLimitSeconds * 1000);
      },

      onAction(pid, type, data) {
        if (!S || S.stage !== 'play' || type !== 'submit') return;
        if (!S.roster.includes(pid) || S.done.has(pid)) return;
        const order = data.order;
        const len = S.tiles.length;
        if (!Array.isArray(order) || order.length !== len) return;
        const seen = new Set();
        for (const k of order) { if (!Number.isInteger(k) || k < 0 || k >= len || seen.has(k)) return; seen.add(k); }
        const guess = order.map((k) => S.tiles[k].ch).join('');
        const verdict = judge(S.accepted, guess);
        S.attempts.set(pid, (S.attempts.get(pid) || 0) + 1);
        ctx.stat(pid, 'answers', 1);
        const lg = S.log.get(pid);
        if (verdict.ok) {
          S.done.add(pid);
          lg.accepted = { text: guess, kind: verdict.kind, reason: verdict.reason };
          S.order.push({ id: pid, ms: ctx.now() - S.startedAt });
          ctx.cue('correct', { to: pid });
          ctx.cue('tick', { to: 'tv' });
          checkEnd();
        } else {
          lg.rejected.push({ text: guess, reason: verdict.reason });
          ctx.stat(pid, 'wrong', 1);
          ctx.cue('wrong', { to: pid });
        }
      },

      onPresence() { checkEnd(); },
      forceEnd() { if (S && S.stage === 'play') end(); },

      view(role, pid) {
        if (!S) return null;
        const v = {
          stage: S.stage,
          phaseLabel: S.stage === 'play' ? 'رتبوا الحروف' : 'هذي الكلمة',
          tiles: S.tiles, length: S.tiles.length,
          hintAt: S.hintAt, limitAt: S.limitAt,
          progress: S.roster.map((id) => ({ id, done: S.done.has(id) })),
        };
        const mine = role === 'player' && S.roster.includes(pid);
        if (S.hintShown && (role === 'tv' || !S.done.has(pid))) v.hint = S.item.hint;
        if (mine) v.me = { done: S.done.has(pid), attempts: S.attempts.get(pid) || 0 };
        if (S.stage === 'reveal') {
          v.word = S.item.word;
          v.hint = S.item.hint;
          v.ranking = S.ranking;
          v.unfinished = S.unfinished;
          v.acceptedWords = [...S.accepted.values()].map((a) => ({ text: a.text, kind: a.kind }));
          // مراجعة القبول/الرفض لكل لاعب
          v.review = S.roster.map((id) => {
            const lg = S.log.get(id);
            const rk = S.ranking.find((r) => r.id === id);
            return { id, accepted: lg.accepted, rejected: lg.rejected, place: rk ? rk.place : null, points: rk ? rk.points : 0, tie: rk ? rk.tie : false, unfinished: !rk };
          });
        }
        return v;
      },
    };
  },
};
