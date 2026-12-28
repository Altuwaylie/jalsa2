/* «اسبقهم» — المطابقة (مشتركة مع الخادم) ثم واجهة اللاعب والشاشة الكبيرة */
(function () {
  /* ───────── مطابقة الحروف: التشكيل ما ينحسب، والهمزة والتاء المربوطة والألف المقصورة مرنة ───────── */
  const SKIP = /[\u0610-\u061A\u064B-\u065F\u0670\u0640\u200B-\u200F\u202A-\u202E\u2066-\u2069]/;
  const MAP = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ة': 'ه', 'ہ': 'ه', 'ھ': 'ه', 'ى': 'ي', 'ئ': 'ي', 'ی': 'ي', 'ؤ': 'و', 'ک': 'ك', '\n': ' ', '\u00A0': ' ' };
  const fold = (c) => MAP[c] || c;
  const HAMZA = 'أإآؤئ';
  const match = {
    fold,
    /** حرف واحد: يرجع المكان الجديد، أو نفس المكان لو الحرف ما ينحسب، أو -1 لو غلط */
    step(text, pos, ch) {
      if (SKIP.test(ch)) return pos;
      const c = fold(ch), t = text[pos];
      if (t === undefined) return pos;
      if (fold(t) === c || (c === 'ء' && HAMZA.includes(t))) pos += 1;
      else if (t === 'ء' && text[pos + 1] !== undefined && fold(text[pos + 1]) === c) pos += 2;      // «ماء» تنكتب «ما»
      else if (c === ' ' && (pos === 0 || text[pos - 1] === ' ')) return pos;                         // مسافة زايدة
      else return -1;
      return text.slice(pos) === 'ء' ? text.length : pos;
    },
    /** مجموعة حروف: يوقف عند أول غلط */
    feed(text, pos, str) {
      for (const ch of String(str).normalize('NFKC')) { const n = match.step(text, pos, ch); if (n < 0) return { pos, wrong: true }; pos = n; }
      return { pos, wrong: false };
    },
    /** إدخال من الكيبورد. لو الكيبورد استبدل الكلمة كلها (تصحيح أو اقتراح) نتجاوز الجزء اللي انكتب قبل */
    insert(text, pos, str) {
      const s = String(str).normalize('NFKC'), r = match.feed(text, pos, s);
      if (!r.wrong || s.length < 2) return r;
      const key = (x) => [...x].map(fold).join('');
      for (let k = Math.min(s.length, pos); k > 0; k--) if (key(text.slice(pos - k, pos)) === key(s.slice(0, k))) { const q = match.feed(text, pos, s.slice(k)); if (q.pos > r.pos || !q.wrong) return q; }
      return r;
    },
    /** الجزء الجديد في الحقل مقارنة باللي قبله */
    added(prev, now) {
      let a = 0, b = 0;
      while (a < prev.length && a < now.length && prev[a] === now[a]) a++;
      while (b < prev.length - a && b < now.length - a && prev[prev.length - 1 - b] === now[now.length - 1 - b]) b++;
      return now.slice(a, now.length - b);
    },
  };
  if (typeof module === 'object' && module.exports) { module.exports = match; return; }

  const J = window.Jalsa, h = J.h;

  /* شكل خاص باللعبة، كله من ألوان الهوية */
  if (!document.getElementById('asb-css')) document.head.append(h('style', { id: 'asb-css' }, `
.asb-pad{position:relative;padding:22px 18px}
.asb-text{font-weight:700;font-size:27px;line-height:1.95;text-align:center;color:color-mix(in srgb,var(--c-text-muted) 52%,var(--c-surface))}
.asb-w{display:inline-block;white-space:pre}
.asb-text .on{color:var(--c-primary)}
.asb-text .lit{animation:asbLit .35s ease-out}
.asb-text .nx{color:var(--c-text);background:var(--c-gold);border-radius:6px}
.asb-text .sp{display:inline-block;width:.7em;height:1.15em;vertical-align:-.2em}
.asb-text.bad .nx{background:var(--c-danger);color:var(--c-text-inverse)}
.asb-in{position:absolute;inset:0;width:100%;height:100%;opacity:0;font-size:18px;border:0;cursor:text;z-index:2}
.asb-tap{display:flex;align-items:center;justify-content:center;gap:10px;min-height:52px;margin-top:12px;border-radius:var(--r-md);background:var(--c-primary);color:var(--c-text-inverse);font-weight:700;font-size:19px}
.asb-pad.focus .asb-tap{visibility:hidden}
.asb-pad.focus{outline:3px solid var(--c-primary)}
.asb-count{font-size:84px;line-height:1.2;font-weight:700;color:var(--c-primary);text-align:center}
.asb-lanes{display:grid;gap:clamp(6px,.8vw,14px) clamp(18px,2.4vw,44px);width:100%}
.asb-lanes.two{grid-template-columns:1fr 1fr}
.asb-lane{display:grid;grid-template-columns:7.5em 1fr 2.6em;align-items:center;gap:.6em;font-size:.8em;font-weight:700}
.asb-lane>b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:start}
.asb-track{position:relative;height:2.5em;border-radius:99px;background:var(--c-bg-soft);border:1px solid var(--c-edge)}
.asb-fill{position:absolute;inset-block:0;inset-inline-start:0;min-width:2.5em;border-radius:99px;background:var(--tc);transition:width .5s linear;display:flex;justify-content:flex-end;align-items:center;padding-inline-end:.15em}
.asb-fill .avatar{--sz:2.1em}
.asb-lane.done .asb-fill{background:var(--c-success)}
.asb-pl{display:grid;place-items:center;width:2.1em;height:2.1em;border-radius:50%;background:var(--c-gold);color:var(--c-text);animation:pop .4s var(--m-spring) both}
@keyframes asbLit{0%{color:var(--c-gold-edge);text-shadow:0 0 14px var(--c-gold)}100%{text-shadow:none}}
`));

  /* الحروف العربية تتشبك، فلو انقسمت الكلمة بين لونين نحط واصل خفي على طرفي القسمة عشان ما ينفك شكلها */
  const ZWJ = '\u200D', NOJOIN = 'اأإآدذرزوؤةىء ';
  const cut = (a, b) => (a && b && !NOJOIN.includes(a) && b !== ' ' && b !== 'ء' ? ZWJ : '');

  /** يرسم الجملة: اللي انكتب مضيء، والحرف المطلوب مميز، والباقي باهت */
  function drawText(box, text, pos, lit) {
    box.textContent = '';
    let at = 0;
    const words = text.split(' ');
    words.forEach((w, i) => {
      const s = at, e = at + w.length, el = h('span', { class: 'asb-w' });
      at = e + 1;
      if (pos >= e) el.append(h('span', { class: 'on' + (lit && pos === e ? ' lit' : '') }, w));
      else if (pos < s) el.append(w);
      else {
        const k = pos - s, a = w.slice(0, k), n = w[k], b = w.slice(k + 1), j1 = cut(a.slice(-1), n), j2 = cut(n, b[0]);
        if (a) el.append(h('span', { class: 'on' + (lit ? ' lit' : '') }, a + j1));
        el.append(h('span', { class: 'nx' }, j1 + n + j2));
        if (b) el.append(j2 + b);
      }
      box.append(el);
      if (i < words.length - 1) box.append(pos === e ? h('span', { class: 'nx sp' }) : ' ');
    });
  }

  function results(v, tv) {
    const box = h('div', { class: 'stack-sm', style: 'width:100%' + (tv ? ';font-size:.72em' : '') });
    v.ranking.forEach((r, i) => box.append(h('div', { class: 'rank-row', style: `animation-delay:${i * 90}ms` }, h('span', { class: 'pl' }, r.place), J.avatar(J.player(r.id), 'sm'),
      h('div', { class: 'grow', style: 'text-align:start' }, h('b', null, J.player(r.id).name), h('div', { class: 'muted', style: 'font-size:.85em' }, `${r.wpm} كلمة بالدقيقة، ${r.wrong ? `${r.wrong} غلط` : 'بدون غلط'}`)),
      h('b', null, (r.ms / 1000).toFixed(1) + ' ثانية'))));
    v.unfinished.forEach((r) => box.append(h('div', { class: 'rank-row' }, h('span', { class: 'pl' }, J.icon('x')), J.avatar(J.player(r.id), 'sm'), h('b', { class: 'grow', style: 'text-align:start' }, J.player(r.id).name), h('span', { class: 'muted' }, `وصل ${r.pct}%`))));
    return box;
  }

  J.games.asbiqhum = {
    guide: {
      goal: 'تطلع جملة وحدة للكل بلون باهت، وأسرع واحد يكتبها صح يفوز.',
      steps: [
        { icon: 'pencil', text: 'اضغط على الجملة عشان يطلع الكيبورد، واكتب. كل حرف صح يضيء.' },
        { icon: 'x-circle', text: 'غلطت بحرف؟ ما ينحسب ولا تحتاج تمسح، بس اكتب الحرف الصح وكمل.' },
        { icon: 'check-circle', text: 'لا تشيل هم الهمزات: «أ» مثل «ا»، و«ة» مثل «ه»، وبدون تشكيل.' },
      ],
      win: 'الأول ياخذ 100 نقطة، والثاني 80، والثالث 65. واللي ما يكمل ما ياخذ شي.',
    },
    coach(v, role) {
      if (v.stage === 'reveal') return null;
      if (v.stage === 'ready') return role === 'player' ? { text: 'اضغط المربع وجهز الكيبورد', sub: 'الجملة بتطلع بعد ثواني', icon: 'pencil', mine: true } : { text: 'جهزوا الكيبورد، الجملة جاية', icon: 'pencil' };
      if (role === 'player' && v.me) return v.me.done ? { text: `خلصت! مركزك ${v.me.place}`, sub: 'ننتظر الباقين', icon: 'check-circle' } : { text: 'اكتب الجملة بسرعة!', icon: 'rocket', mine: true };
      return { text: 'اكتبوا الجملة، الأسرع يفوز!', icon: 'rocket' };
    },

    player(root, ctx) {
      const v = ctx.view; if (!v || !v.me) return;
      if (v.stage === 'reveal') {
        J.mountKeyed(root, 'reveal', () => {
          root.append(h('div', { class: 'card center' }, h('div', { class: 'muted' }, 'الجملة كانت'), h('div', { class: 'h3' }, v.text)), h('div', { class: 'card' }, results(v)));
          return () => {};
        }, ctx);
        return;
      }
      /* نفس الحقل يبقى من التجهيز للسباق عشان ما يتقفل الكيبورد */
      J.mountKeyed(root, 'race', () => {
        let text = null, pos = 0, wrong = 0, prev = '', resets = v.me.resets, sentPos = 0, sendT = null, finished = false;
        const box = h('div', { class: 'asb-text' }), count = h('div', { class: 'asb-count', 'data-deadline': v.readyAt });
        const input = h('input', { class: 'asb-in', type: 'text', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', dir: 'rtl', lang: 'ar', enterkeyhint: 'done', 'aria-label': 'اكتب الجملة هنا' });
        const tap = h('div', { class: 'asb-tap' }, J.icon('pencil'), 'اضغط هنا عشان تكتب');
        const pad = h('div', { class: 'card asb-pad' }, count, box, tap, input);
        const bar = h('div', { class: 'pbar' }, h('i'));
        const stat = h('div', { class: 'muted center', style: 'font-weight:700' });
        const done = h('div', { class: 'card wait-card hidden' });
        root.append(bar, pad, done, stat);

        const send = () => { clearTimeout(sendT); sendT = null; sentPos = pos; J.act('typed', { text: text.slice(0, pos), wrong }); };
        const queue = () => { if (!sendT) sendT = setTimeout(() => { sendT = null; if (!finished && input.isConnected) send(); }, 450); };
        const miss = () => {
          wrong++; J.sfx.play('wrong');
          box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake', 'bad');
          if (navigator.vibrate) { try { navigator.vibrate(40); } catch (e) { /* تجاهل */ } }
        };
        const toEnd = () => { try { input.setSelectionRange(input.value.length, input.value.length); } catch (e) { /* تجاهل */ } };
        input.addEventListener('focus', () => { pad.classList.add('focus'); toEnd(); });
        input.addEventListener('blur', () => pad.classList.remove('focus'));
        input.addEventListener('click', toEnd);
        for (const ev of ['paste', 'drop']) input.addEventListener(ev, (e) => { e.preventDefault(); J.toast('النسخ واللصق ما يمشي هنا', 'warn'); });
        input.addEventListener('input', () => {
          const add = match.added(prev, input.value);
          prev = input.value;
          if (text === null || finished || !add) return;
          if (add.trim().split(/\s+/).length > 3) { J.toast('اكتبها بيدك، كلمة كلمة', 'warn'); return; }      // إملاء صوتي أو لصق
          const r = match.insert(text, pos, add), moved = r.pos > pos;
          pos = r.pos;
          if (moved) box.classList.remove('bad');
          if (r.wrong) miss();
          drawText(box, text, pos, moved);
          if (pos >= text.length) { finished = true; send(); input.blur(); } else if (moved || r.wrong) queue();
        });
        setTimeout(() => { try { input.focus({ preventScroll: true }); } catch (e) { /* الآيفون يحتاج ضغطة */ } }, 50);

        return (c) => {
          const vv = c.view, m = vv.me;
          if (vv.text && text === null) {                                   // بدا السباق (أو رجع بعد انقطاع)
            text = vv.text; pos = sentPos = m.pos; wrong = m.wrong; finished = m.done;
            count.remove(); drawText(box, text, pos);
          }
          if (m.resets > resets) { resets = m.resets; pos = sentPos = 0; finished = false; drawText(box, text, 0); }
          else if (finished && !m.done && !sendT) sendT = setTimeout(() => { sendT = null; if (finished && input.isConnected) send(); }, 1500);   // ما وصلت النهاية (انقطاع): نعيد إرسالها
          bar.dataset.deadline = vv.limitAt || vv.readyAt; bar.dataset.total = vv.limitAt ? vv.total : 5000;
          pad.classList.toggle('hidden', m.done);
          if (m.done && done.classList.contains('hidden')) { clearTimeout(sendT); done.append(h('div', { class: 'ic-badge' }, J.icon(m.place === 1 ? 'trophy' : 'check-circle')), h('div', { class: 'h2' }, m.place === 1 ? 'سبقتهم كلهم!' : `كفو! مركزك ${m.place}`)); done.classList.remove('hidden'); }
          stat.textContent = vv.text ? `خلص ${vv.progress.filter((x) => x.done).length} من ${vv.progress.length}` : '';
        };
      }, ctx);
    },

    tv(root, ctx) {
      const v = ctx.view; if (!v) return;
      if (v.stage === 'reveal') {
        J.mountKeyed(root, 'reveal', () => { root.append(h('div', { class: 'tv-q' }, v.text), results(v, true)); return () => {}; }, ctx);
        return;
      }
      if (v.stage === 'ready') {
        J.mountKeyed(root, 'ready', () => { root.append(h('div', { class: 'tv-hero' }, 'استعدوا'), h('div', { class: 'big-timer', 'data-deadline': v.readyAt, 'data-tick': '1' })); return () => {}; }, ctx);
        return;
      }
      J.mountKeyed(root, 'race', () => {
        const timer = h('div', { class: 'big-timer', style: 'font-size:clamp(40px,4.4vw,84px)', 'data-tick': '1' });
        const lanes = h('div', { class: 'asb-lanes' + (v.race.length > 7 ? ' two' : '') }), rows = {};
        v.race.forEach((r) => {
          const p = J.player(r.id), fill = h('div', { class: 'asb-fill' }, J.avatar(p, 'sm')), pl = h('span'), el = h('div', { class: 'asb-lane', vars: { '--tc': J.teamColor(p.teamId) } }, h('b', null, p.name), h('div', { class: 'asb-track' }, fill), pl);
          rows[r.id] = { el, fill, pl }; lanes.append(el);
        });
        root.append(h('div', { class: 'tv-q' }, v.text), timer, lanes);
        return (c) => {
          timer.dataset.deadline = c.view.limitAt;
          c.view.race.forEach((r) => {
            const x = rows[r.id]; if (!x) return;
            x.fill.style.width = `${Math.round(r.pct * 100)}%`;
            if (r.place && !x.done) { x.done = true; x.el.classList.add('done'); x.pl.className = 'asb-pl'; x.pl.textContent = r.place; }
          });
        };
      }, ctx);
    },
  };
})();
