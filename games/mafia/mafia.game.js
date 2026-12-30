/**
 * مافيا — منطق الخادم. كل جولة = ليلة ونهارها:
 *   [أول جولة: setup (الهوست يختار الشخصيات) → deal (كل واحد يشوف بطاقته)]
 *   night → dawn (وش صار بالليل) → day (نقاش) → vote → [revenge لو طلع راعي الثار] → reveal
 * في الليل كل الأحياء يختارون اسم، حتى المواطن (مين تشك فيه؟)، عشان ما ينعرف مين له قدرة من حركة جواله.
 * ترتيب الليل: القهوجي ← الخياط والمحامي ← الحماية ← القتل ← الشايب والملقوف.
 */
const rules = require('./mafia.rules');

module.exports = {
  id: 'mafia',
  name: 'مافيا',
  icon: 'moon',
  tagline: 'بينكم مافيا، والليل طويل',
  clientScript: 'mafia.client.js',
  rules,
  lateJoin: false,
  autoMic: 'المايك ينفتح وقت النقاش والتصويت بس، واللي طلع يبقى مكتوم لين تخلص اللعبة',
  hostSafe: true,                  // لوحة الهوست تشتغل حتى لو هو يلعب، بس بدون أسرار (ctx.hostPlays)
  sideWinners: ({ pids, stat }) => pids.filter((id) => ['wonTown', 'wonMafia', 'wonSolo', 'fool'].some((k) => stat(id, k) > 0)),

  createInstance(ctx) {
    const R = ctx.rules, RO = Object.fromEntries(R.roles.map((r) => [r.id, r]));
    const shuffled = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(ctx.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const name = (id) => ctx.player(id).name;
    const online = (id) => ctx.active().includes(id);
    let G = null, S = null, peek = false;
    let cfg = null;                                                                       // { mafia, on:Set, reveal }

    const team = (id) => RO[G.role.get(id)].team;
    const isM = (id) => team(id) === 'mafia';
    const alive = () => G.roster.filter((id) => G.alive.has(id));
    const byRole = (r) => alive().find((id) => G.role.get(id) === r) || null;
    const note = (pid, icon, text) => { const l = G.notes.get(pid) || []; l.push({ n: S.n, icon, text }); G.notes.set(pid, l); };
    /** نقاط القدرات تتأجل لآخر اللعبة: لو طلعت في نتيجة اليوم انكشف مين الدكتور ومين الشايب */
    const bonus = (pid, n) => G.bonus.set(pid, (G.bonus.get(pid) || 0) + n);
    const log = (icon, text, secret) => G.log.push({ n: S.n, icon, text, secret: !!secret });

    /* ───────── تجهيز الهوست ───────── */
    const headcount = () => ctx.active().length;
    function plan() {
      const n = headcount(), on = [...cfg.on].map((id) => RO[id]), special = on.filter((r) => r.team === 'mafia').length, others = on.length - special;
      const max = Math.max(1, Math.floor((n - 1) / 2));
      let error = null;
      if (n < R.minPlayers) error = `لازم ${R.minPlayers} لاعبين متصلين على الأقل`;
      else if (cfg.mafia > max) error = `المافيا كثير على ${n} لاعبين، أقصى شي ${max}`;
      else if (special > cfg.mafia) error = `اخترت ${special} من شخصيات المافيا وعددهم ${cfg.mafia} بس. زد المافيا أو شيل شخصية`;
      else if (others > n - cfg.mafia) error = 'الشخصيات أكثر من اللاعبين، شيل وحدة أو أكثر';
      return { n, max, plain: Math.max(0, cfg.mafia - special), citizens: Math.max(0, n - cfg.mafia - others), error };
    }
    function deal() {
      const p = plan();
      if (S.stage !== 'setup' || p.error) return;
      const deck = [...cfg.on, ...Array(p.plain).fill('mafia'), ...Array(p.citizens).fill('citizen')];
      const roster = shuffled(ctx.active()), cards = shuffled(deck);
      G = {
        roster, role: new Map(roster.map((id, i) => [id, cards[i]])), alive: new Set(roster), dead: [], notes: new Map(), log: [], chat: [], ghosts: [],
        bullet: true, life: true, lastSave: null, muted: null, mayor: null, over: null, talk: new Map(), bonus: new Map(), reveal: cfg.reveal,
        deck: R.roles.map((r) => ({ id: r.id, count: deck.filter((x) => x === r.id).length })).filter((x) => x.count),
      };
      S.seen = new Set();
      phase('deal', R.dealSeconds, night);
      ctx.cue('fanfare', { to: 'tv' });
    }

    function phase(stage, secs, next) {
      ctx.clearTimer(S.h);
      S.stage = stage; S.next = next;
      S.total = secs * 1000; S.endsAt = ctx.now() + S.total;
      S.h = ctx.setTimer(() => { if (S.stage === stage) next(); }, S.total);
      ctx.update();
    }

    /* ───────── الليل ───────── */
    function night() {
      S.acts = new Map(); S.minAt = ctx.now() + R.nightMinSeconds * 1000; S.quick = null;
      G.muted = null; G.disguised = null;
      phase('night', R.nightSeconds, dawn);
      ctx.cue('whoosh', { to: 'all' });
    }
    /** قدرة اللاعب الليلة: نوعها والأسماء المتاحة. kill للمافيا منفصلة لأنها تصويت مشترك */
    function power(pid) {
      const r = G.role.get(pid), all = alive(), rest = all.filter((x) => x !== pid);
      if (r === 'doctor') return { kind: 'save', ids: all.filter((x) => x !== G.lastSave) };
      if (r === 'shayeb') return { kind: 'ask', ids: rest };
      if (r === 'sniper' && G.bullet) return { kind: 'shoot', ids: rest, skip: true };
      if (r === 'qahwaji') return { kind: 'block', ids: rest };
      if (r === 'malgouf') return { kind: 'follow', ids: rest };
      if (r === 'guard') return { kind: 'guard', ids: rest };
      if (r === 'theeb') return { kind: 'hunt', ids: rest };
      if (r === 'khayyat') return { kind: 'mute', ids: rest.filter((x) => !isM(x)), skip: true };
      if (r === 'lawyer') return { kind: 'disguise', ids: all.filter(isM), skip: true };
      if (isM(pid)) return null;
      return { kind: 'suspect', ids: rest };
    }
    const acted = (pid) => { const a = S.acts.get(pid) || {}; return (!isM(pid) || !!a.kill) && (!power(pid) || !!a.power); };
    /** ينتهي الليل بدري لو الكل خلص والمافيا متفقين على اسم واحد */
    function checkNight() {
      const on = alive().filter(online);
      if (!on.length || !on.every(acted)) { if (S.quick) { ctx.clearTimer(S.quick); S.quick = null; } return; }
      const kills = new Set(on.filter(isM).map((id) => S.acts.get(id).kill));
      if (kills.size > 1) { if (S.quick) { ctx.clearTimer(S.quick); S.quick = null; } return; }
      if (!S.quick) S.quick = ctx.setTimer(() => { if (S.stage === 'night') dawn(); }, Math.max(1500, S.minAt - ctx.now()));
    }
    function kill(id, how) {
      if (!G.alive.has(id)) return;
      G.alive.delete(id);
      G.dead.push({ id, how, n: S.n });
      if (G.dead.length === 1) ctx.stat(id, 'firstOut', 1);
    }
    function dawn() {
      if (S.stage !== 'night') return;
      if (S.quick) { ctx.clearTimer(S.quick); S.quick = null; }
      const act = (r, k = 'power') => { const id = byRole(r), a = id && S.acts.get(id); return a && a[k] && a[k] !== 'none' ? { id, to: a[k] } : null; };
      const brew = act('qahwaji'), blocked = brew && brew.to;
      const use = (r) => { const a = act(r); return a && a.id !== blocked ? a : null; };
      if (blocked) { note(blocked, 'hourglass', 'القهوجي سهرك عنده، فما قدرت تسوي شي'); log('hourglass', `القهوجي قهوى ${name(blocked)}`, true); }
      const mute = use('khayyat'), law = use('lawyer'), save = use('doctor'), guard = use('guard'), shot = use('sniper'), hunt = use('theeb');
      if (mute) { G.muted = mute.to; log('volume-off', `الخياط خيط فم ${name(mute.to)}`, true); }
      if (law) G.disguised = law.to;
      G.lastSave = save ? save.to : null;
      if (save) log('heart', `الدكتور حمى ${name(save.to)}`, true);
      // تصويت المافيا: الأكثر، والتعادل يحسمه الزعيم ثم الحظ
      const votes = alive().filter((id) => isM(id) && id !== blocked && (S.acts.get(id) || {}).kill).map((id) => ({ id, to: S.acts.get(id).kill }));
      let target = null;
      if (votes.length) {
        const c = {}; votes.forEach((v) => { c[v.to] = (c[v.to] || 0) + 1; });
        const top = Math.max(...Object.values(c)), best = Object.keys(c).filter((k) => c[k] === top), boss = votes.find((v) => G.role.get(v.id) === 'zaeem');
        target = best.length === 1 ? best[0] : boss && best.includes(boss.to) ? boss.to : shuffled(best)[0];
      }
      const out = []; let failed = 0;
      const strike = (to, how, by) => {
        if (!to || !G.alive.has(to)) return false;
        if (save && save.to === to) { failed++; ctx.stat(save.id, 'saved', 1); bonus(save.id, R.points.save); note(save.id, 'heart', `أنقذت ${name(to)} الليلة!`); log('heart', `الدكتور أنقذ ${name(to)}`, true); return false; }
        if (guard && guard.to === to && G.alive.has(guard.id) && by !== guard.id) { kill(guard.id, 'guard'); out.push(guard.id); failed++; log('shield', `الحارس ${name(guard.id)} فدى ${name(to)}`, true); return false; }
        if (G.role.get(to) === 'lives' && G.life) { G.life = false; failed++; note(to, 'paw', 'حاولوا يقتلونك ونجيت! راحت وحدة من أرواحك، والجاية ما تنجو'); log('paw', `${name(to)} نجا بروحه الثانية`, true); return false; }
        kill(to, how); out.push(to); return true;
      };
      if (target) { log('flame', `المافيا اختاروا ${name(target)}`, true); strike(target, 'mafia'); }
      if (hunt) { log('moon', `الذيب راح لـ ${name(hunt.to)}`, true); strike(hunt.to, 'theeb', hunt.id); }
      if (shot) {
        G.bullet = false; log('target', `القناص طخ ${name(shot.to)}`, true);
        const good = team(shot.to) === 'town', hit = strike(shot.to, 'sniper', shot.id);
        if (hit && good) { ctx.stat(shot.id, 'regret', 1); if (G.alive.has(shot.id)) { kill(shot.id, 'regret'); out.push(shot.id); } } else if (hit) { ctx.stat(shot.id, 'shot', 1); bonus(shot.id, R.points.shot); }
      }
      const ask = use('shayeb');
      if (ask) {
        const real = isM(ask.to), seen = real && G.role.get(ask.to) !== 'zaeem' && G.disguised !== ask.to;
        if (seen) { ctx.stat(ask.id, 'found', 1); bonus(ask.id, R.points.find); }
        note(ask.id, 'search', `${name(ask.to)}: ${seen ? 'مافيا!' : 'مو مافيا'}`); log('search', `الشايب سأل عن ${name(ask.to)} وطلع له ${seen ? 'مافيا' : 'مو مافيا'}`, true);
      }
      const follow = use('malgouf');
      if (follow) {
        const a = S.acts.get(follow.to) || {}, p = power(follow.to), to = follow.to === blocked ? null : isM(follow.to) && a.kill ? a.kill : p && p.kind !== 'suspect' && a.power && a.power !== 'none' ? a.power : null;
        note(follow.id, 'eye', to ? `${name(follow.to)} طلع بالليل وراح لـ ${name(to)}` : `${name(follow.to)} ما طلع من بيته`);
        if (to) ctx.stat(follow.id, 'sniffed', 1);
      }
      alive().forEach((id) => { const a = S.acts.get(id), p = power(id); if (p && p.kind === 'suspect' && a && a.power && a.power !== 'none' && isM(a.power)) ctx.stat(id, 'hunch', 1); });
      out.forEach((id) => log('x-circle', `طلع ${name(id)}`));
      if (!out.length) log('check-circle', failed ? 'فيه محاولة فشلت' : 'ليلة هادية');
      S.dawn = { out, failed: !out.length && failed > 0, muted: G.muted && G.alive.has(G.muted) ? G.muted : null };
      ctx.cue(out.length ? 'boom' : 'correct', { to: 'all' });
      phase('dawn', R.dawnSeconds + out.length * 2, afterDawn);
    }
    function afterDawn() { if (checkOver()) return finish(); return phase('day', R.daySeconds, vote); }

    /* ───────── النهار والتصويت ───────── */
    const voters = () => alive().filter((id) => id !== G.muted);
    function vote() {
      S.votes = new Map();
      phase('vote', R.voteSeconds, verdict);
      ctx.cue('warn', { to: 'all' });
    }
    function verdict() {
      if (S.stage !== 'vote') return undefined;
      const c = {}; let none = 0;
      const list = [...S.votes].filter(([id]) => G.alive.has(id)).map(([id, to]) => ({ id, to, w: G.mayor === id ? 2 : 1 }));
      list.forEach((v) => { if (v.to === 'none') none += v.w; else { c[v.to] = (c[v.to] || 0) + v.w; ctx.stat(v.to, 'votesAgainst', v.w); } });
      const top = Math.max(0, ...Object.values(c)), best = Object.keys(c).filter((k) => c[k] === top);
      const out = top > none && best.length === 1 ? best[0] : null;
      S.verdict = { out, votes: list, counts: c, none, tie: !out && top > 0 && top >= none, took: null };
      if (!out) { log('ballot', 'ما اتفقوا على أحد'); return close(); }
      list.filter((v) => v.to === out).forEach((v) => ctx.stat(v.id, isM(out) ? 'goodVote' : team(out) === 'town' ? 'badVote' : 'neutralVote', 1));
      if (isM(out) && S.n === 1) ctx.stat(out, 'caughtEarly', 1);
      log('ballot', `طلعوا ${name(out)} بالتصويت`);
      kill(out, 'vote');
      const r = G.role.get(out);
      if (r === 'ahbal') { ctx.stat(out, 'fool', 1); bonus(out, R.points.fool); S.verdict.fool = true; log('gasp', `${name(out)} هو الأهبل، وهذا اللي يبيه!`, !G.reveal); }
      if (r === 'thar' && !checkOver() && online(out)) { ctx.cue('warn', { to: 'all' }); return phase('revenge', R.revengeSeconds, close); }
      return close();
    }
    function close() { checkOver(); return finish(); }

    /* ───────── النهاية ───────── */
    function checkOver() {
      if (G.over) return true;
      const a = alive(), m = a.filter(isM).length, wolf = byRole('theeb');
      const win = !a.length ? 'none' : wolf ? (a.length <= 2 ? 'solo' : null) : !m ? 'town' : m >= a.length - m ? 'mafia' : null;
      if (win) end(win);
      return !!win;
    }
    function end(win) {
      G.over = { win };
      for (const [id, n] of G.bonus) ctx.award(id, n);
      for (const id of G.roster) {
        const t = team(id), won = win === 'solo' ? G.role.get(id) === 'theeb' : t === win;
        if (won) { ctx.award(id, R.points.win); ctx.stat(id, { town: 'wonTown', mafia: 'wonMafia', solo: 'wonSolo' }[win], 1); }
        if (G.alive.has(id)) { ctx.award(id, R.points.survive); ctx.stat(id, 'survived', 1); }
      }
      ctx.setTotalRounds(S.n);
      ctx.cue('fanfare', { to: 'all' });
    }
    function finish() {
      if (S.stage === 'reveal') return;
      ctx.clearTimer(S.h);
      if (!G.over && S.n >= R.rounds) end(byRole('theeb') && !alive().some(isM) ? 'solo' : 'mafia');       // صمدوا لين خلصت الأيام
      S.stage = 'reveal'; S.endsAt = null;
      ctx.finishRound();
    }

    const say = (list, pid, text) => {
      const t = String(text || '').replace(/\s+/g, ' ').trim().slice(0, R.chatMax), last = G.talk.get(pid) || 0;
      if (!t || ctx.now() - last < 500) return false;
      G.talk.set(pid, ctx.now());
      list.push({ id: pid, t }); if (list.length > R.chatKeep) list.shift();
      return true;
    };

    return {
      startRound(n) {
        S = { n, stage: 'setup', acts: new Map(), votes: new Map(), h: null, endsAt: null };
        if (!G) { if (!cfg) cfg = { mafia: R.mafiaCount(headcount()), on: new Set(['doctor', 'shayeb']), reveal: false }; return; }
        night();
      },

      onHostAction(type, d) {
        if (type === 'peek') { peek = !!d.on && !ctx.hostPlays; return; }
        if (!S) return;
        if (S.stage === 'setup') {
          if (type === 'mafia') cfg.mafia = Math.max(1, Math.min(plan().max, Math.round(Number(d.n)) || 1));
          if (type === 'role' && RO[d.id] && !['mafia', 'citizen'].includes(d.id)) { if (cfg.on.has(d.id)) cfg.on.delete(d.id); else cfg.on.add(d.id); }
          if (type === 'reveal') cfg.reveal = !!d.on;
          if (type === 'deal') deal();
        } else if (type === 'more' && S.stage === 'day') { const left = Math.max(0, S.endsAt - ctx.now()); phase('day', left / 1000 + R.moreSeconds, vote); }
      },

      onAction(pid, type, d) {
        if (!G || !S || S.stage === 'reveal' || !G.roster.includes(pid)) return;
        const live = G.alive.has(pid);
        if (type === 'chat') {
          if (!live) say(G.ghosts, pid, d.text);
          else if (isM(pid) && say(G.chat, pid, d.text)) G.roster.filter((x) => x !== pid && isM(x) && G.alive.has(x)).forEach((x) => ctx.cue('pop', { to: x }));
          return;
        }
        if (type === 'seen' && S.stage === 'deal') { S.seen.add(pid); if (alive().filter(online).every((id) => S.seen.has(id))) night(); return; }
        if (type === 'take' && S.stage === 'revenge' && S.verdict.out === pid) {
          if (d.id !== 'none') { if (!G.alive.has(d.id)) return; S.verdict.took = d.id; log('bolt', `${name(pid)} أخذ معه ${name(d.id)}`); if (isM(d.id)) ctx.stat(pid, 'goodVote', 1); kill(d.id, 'thar'); }
          close(); return;
        }
        if (!live) return;
        if (S.stage === 'night') {
          const a = S.acts.get(pid) || {};
          if (type === 'kill' && isM(pid) && G.alive.has(d.id) && !isM(d.id)) a.kill = d.id;
          else if (type === 'power') { const p = power(pid); if (!p || !(p.ids.includes(d.id) || (p.skip && d.id === 'none'))) return; a.power = d.id; } else return;
          S.acts.set(pid, a); checkNight();
        } else if (S.stage === 'day' && type === 'mayor' && G.role.get(pid) === 'mayor' && !G.mayor) { G.mayor = pid; log('crown', `${name(pid)} كشف نفسه: هو العمدة`); ctx.cue('award', { to: 'all' });
        } else if (S.stage === 'vote' && type === 'vote' && pid !== G.muted && (d.id === 'none' || (G.alive.has(d.id) && d.id !== pid))) {
          S.votes.set(pid, d.id);
          if (voters().filter(online).every((id) => S.votes.has(id))) verdict();
        }
      },

      onPresence() {
        if (!G || !S || S.stage === 'reveal') return;
        const here = new Set(ctx.participants());                                          // اللي طلعه الهوست من الجلسة يطلع من اللعبة
        alive().filter((id) => !here.has(id)).forEach((id) => { G.alive.delete(id); G.dead.push({ id, how: 'left', n: S.n }); });
        if (S.stage !== 'deal' && checkOver()) { finish(); return; }
        if (S.stage === 'deal' && alive().filter(online).length && alive().filter(online).every((id) => S.seen.has(id))) night();
        else if (S.stage === 'night') checkNight();
        else if (S.stage === 'vote' && voters().some(online) && voters().filter(online).every((id) => S.votes.has(id))) verdict();
      },
      forceEnd() { if (!S) return; if (S.stage === 'setup') deal(); else if (S.stage !== 'reveal' && S.next) S.next(); },

      /** المايك التلقائي: مفتوح للأحياء وقت النقاش والتصويت بس */
      hush(pid) { return !!G && !!S && !G.over && !(['day', 'vote'].includes(S.stage) && G.alive.has(pid) && pid !== G.muted); },

      view(role, pid) {
        if (!S) return null;
        const st = S.stage, v = { stage: st, n: S.n, phaseLabel: { setup: 'الهوست يجهز الشخصيات', deal: 'شوفوا بطاقاتكم', night: 'الليل', dawn: 'طلع الصبح', day: 'النقاش', vote: 'التصويت', revenge: 'راعي الثار', reveal: 'نهاية اليوم' }[st], timer: S.endsAt ? { endsAt: S.endsAt, total: S.total } : null };
        v.skipLabel = { setup: 'وزع البطاقات', deal: 'ابدا الليل', night: 'أنه الليل', dawn: 'ابدا النقاش', day: 'ابدا التصويت', vote: 'أنه التصويت', revenge: 'كمل' }[st];
        if (st === 'setup') { const p = plan(); v.setup = { mafia: cfg.mafia, on: [...cfg.on], reveal: cfg.reveal, ...p }; v.noSkip = !!p.error; v.progress = []; return v; }
        const pub = (x) => (G.reveal || G.over ? G.role.get(x) : null);
        const need = { deal: alive(), night: alive(), vote: voters() }[st] || [];
        Object.assign(v, {
          roster: G.roster, alive: alive(), dead: G.dead.map((x) => ({ id: x.id, n: x.n, how: G.over || ['vote', 'thar', 'left'].includes(x.how) ? x.how : 'night', role: pub(x.id) })), deck: G.deck, muted: ['dawn', 'day', 'vote'].includes(st) ? G.muted : null, mayor: G.mayor,
          progress: need.map((id) => ({ id, done: st === 'deal' ? S.seen.has(id) : st === 'night' ? acted(id) : S.votes.has(id) })),
          dawn: S.dawn || null, avenger: st === 'revenge' ? S.verdict.out : null,
        });
        if ((st === 'reveal' || st === 'revenge') && S.verdict) v.verdict = { ...S.verdict, fool: !!S.verdict.fool && (G.reveal || !!G.over) };     // الأهبل ما ينفضح لين تخلص اللعبة
        if (G.over) v.over = { win: G.over.win, roles: G.roster.map((id) => ({ id, role: G.role.get(id), alive: G.alive.has(id) })) };
        if (role === 'player' && G.roster.includes(pid)) {
          const live = G.alive.has(pid), r = G.role.get(pid), a = S.acts.get(pid) || {}, m = isM(pid);
          v.me = { id: pid, role: r, alive: live, notes: G.notes.get(pid) || [], seen: st === 'deal' && S.seen.has(pid), muted: live && v.muted === pid };
          if (m) { v.me.mates = G.roster.filter((x) => isM(x) && x !== pid).map((id) => ({ id, role: G.role.get(id), alive: G.alive.has(id) })); if (live) v.me.chat = G.chat; }
          if (!live) v.me.ghosts = G.ghosts;
          if (st === 'night' && live) {
            v.me.power = power(pid); v.me.picked = a.power || null;
            if (m) { v.me.kill = { ids: alive().filter((x) => !isM(x)), mine: a.kill || null, all: alive().filter((x) => isM(x) && (S.acts.get(x) || {}).kill).map((x) => ({ id: x, to: S.acts.get(x).kill })) }; }
          }
          if (st === 'vote' && live) { v.me.vote = S.votes.get(pid) || null; v.me.canVote = pid !== G.muted; }
          if (st === 'day' && live) v.me.canMayor = r === 'mayor' && !G.mayor;
          if (st === 'revenge') v.me.take = S.verdict.out === pid;
        }
        if (role === 'host') {
          if (ctx.hostPlays) peek = false;
          v.peek = peek; v.noPeek = !!ctx.hostPlays; v.log = G.log.filter((x) => peek || !x.secret);
          if (peek) { v.roles = Object.fromEntries(G.role); v.chat = G.chat; v.picks = st === 'night' ? [...S.acts].map(([id, a]) => ({ id, kill: a.kill || null, power: a.power || null })) : st === 'vote' ? [...S.votes].map(([id, to]) => ({ id, power: to })) : []; }
        }
        if (st === 'reveal') {
          v.review = (S.verdict ? S.verdict.votes : []).map((x) => ({ id: x.id, ok: null, text: x.to === 'none' ? 'ما يبي يطلع أحد' : `صوت على ${name(x.to)}`, reason: x.w > 1 ? 'صوت العمدة باثنين' : '' }));
        }
        return v;
      },

      dispose() { if (S) { ctx.clearTimer(S.h); if (S.quick) ctx.clearTimer(S.quick); } },
    };
  },
};
