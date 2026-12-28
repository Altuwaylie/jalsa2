/* «مافيا» — الشخصيات (مشتركة مع الخادم) ثم واجهة اللاعب والهوست والشاشة الكبيرة */
(function () {
  /* team: town مواطنين | mafia مافيا | solo لحاله. basic: من الشخصيات الأساسية */
  const ROLES = [
    { id: 'mafia', name: 'مافيا', team: 'mafia', icon: 'flame', basic: true, hint: 'اتفق مع ربعك على واحد كل ليلة، ولا تنكشف بالنهار.', desc: 'كل ليلة تختار مع ربعك واحد يطلع من اللعبة، وعندكم دردشة سرية. تفوزون لما يصير عددكم مثل الباقين أو أكثر.' },
    { id: 'citizen', name: 'مواطن', team: 'town', icon: 'users', basic: true, hint: 'ما عندك قدرة، بس عندك صوت ولسان. اكشفهم بالكلام.', desc: 'ما عنده قدرة بالليل، سلاحه الكلام والتصويت. يفوز مع المواطنين إذا طلعت كل المافيا.' },
    { id: 'doctor', name: 'الدكتور', team: 'town', icon: 'heart', basic: true, hint: 'احم واحد كل ليلة، وتقدر تحمي نفسك.', desc: 'يحمي واحد كل ليلة من القتل، ويقدر يحمي نفسه. بس ما يحمي نفس الشخص ليلتين ورا بعض.' },
    { id: 'shayeb', name: 'الشايب', team: 'town', icon: 'search', basic: true, hint: 'اسأل عن واحد كل ليلة: هو مافيا أو لا؟', desc: 'خبرة السنين! كل ليلة يسأل عن واحد ويعرف هو مافيا أو لا. بس الزعيم وشغل المحامي يخدعونه.' },
    { id: 'sniper', name: 'القناص', team: 'town', icon: 'target', hint: 'عندك طلقة وحدة طول اللعبة. لو طخيت مواطن تموت من القهر.', desc: 'عنده طلقة وحدة طول اللعبة، يطلقها أي ليلة. لو طلع الضحية مواطن، يموت القناص معه من القهر.' },
    { id: 'guard', name: 'الحارس', team: 'town', icon: 'shield', hint: 'اختار واحد تحرسه، ولو هجموا عليه تفديه بروحك.', desc: 'يحرس واحد كل ليلة. لو أحد هجم على اللي يحرسه، يطلع الحارس بداله. ما يقدر يحرس نفسه.' },
    { id: 'qahwaji', name: 'القهوجي', team: 'town', icon: 'hourglass', hint: 'قهو واحد كل ليلة، ويسهر عندك وما يسوي شي.', desc: 'يعزم واحد كل ليلة على قهوة ويسهره عنده، فما يقدر يستخدم قدرته. لو قهوى واحد من المافيا، صوته بالليل ما ينحسب.' },
    { id: 'malgouf', name: 'الملقوف', team: 'town', icon: 'eye', hint: 'الحق واحد كل ليلة وشف وين يروح.', desc: 'يلحق واحد كل ليلة ويعرف راح لمين. ما يعرف وش سوى، بس يعرف الطريق. الباقي عليه تحليل.' },
    { id: 'mayor', name: 'العمدة', team: 'town', icon: 'crown', hint: 'اكشف نفسك بالنهار متى ما تبي، ويصير صوتك باثنين.', desc: 'يقدر يكشف نفسه للكل وقت النقاش، ومن بعدها صوته ينحسب باثنين. بس المافيا بيعرفونه!' },
    { id: 'lives', name: 'أبو سبع أرواح', team: 'town', icon: 'paw', hint: 'أول محاولة قتل بالليل تنجو منها.', desc: 'أول مرة يحاولون يقتلونه بالليل ينجو. المرة الثانية ما فيه نجاة، والتصويت يطلعه عادي.' },
    { id: 'thar', name: 'راعي الثار', team: 'town', icon: 'bolt', hint: 'لو طلعوك بالتصويت، تاخذ واحد معك.', desc: 'لو طلعوه بالتصويت، يختار واحد ياخذه معه برا اللعبة. فكروا مرتين قبل تصوتون عليه.' },
    { id: 'zaeem', name: 'الزعيم', team: 'mafia', icon: 'diamond', hint: 'الشايب يشوفك بريء، وصوتك يحسم التعادل.', desc: 'كبير المافيا. لو سأل عنه الشايب يطلع له بريء، ولو تعادلت أصوات المافيا بالليل كلمته هي اللي تمشي.' },
    { id: 'khayyat', name: 'الخياط', team: 'mafia', icon: 'volume-off', hint: 'خيط فم واحد كل ليلة: ما يتكلم ولا يصوت بكرة.', desc: 'من المافيا. غير القتل، يخيط فم واحد كل ليلة، فما يتكلم ولا يصوت في النهار اللي بعده.' },
    { id: 'lawyer', name: 'المحامي', team: 'mafia', icon: 'book', hint: 'غط على واحد من ربعك كل ليلة، والشايب يشوفه بريء.', desc: 'من المافيا. كل ليلة يغطي على واحد من ربعه، فلو سأل عنه الشايب يطلع له بريء.' },
    { id: 'ahbal', name: 'الأهبل', team: 'solo', icon: 'gasp', hint: 'خلهم يصوتون عليك! لو طلعوك بالتصويت تفوز.', desc: 'يلعب لحاله، وهدفه الوحيد إنهم يطلعونه بالتصويت. لو صار، فاز واللعبة تكمل بدونه. لو مات بالليل راحت عليه.' },
    { id: 'theeb', name: 'الذيب', team: 'solo', icon: 'moon', hint: 'اصطد واحد كل ليلة، وخلك آخر واحد.', desc: 'يلعب لحاله ضد الكل، ويصيد واحد كل ليلة. الشايب يشوفه «مو مافيا». يفوز إذا ما بقى إلا هو وواحد معه، وما ينتهي اللعب وهو حي.' },
  ];
  if (typeof module === 'object' && module.exports) { module.exports = { ROLES }; return; }

  const J = window.Jalsa, h = J.h;
  const RO = Object.fromEntries(ROLES.map((r) => [r.id, r]));
  const TEAM = { town: 'مع المواطنين', mafia: 'مع المافيا', solo: 'لحاله' };
  const WIN = { town: ['فازوا المواطنين!', 'طلعوا كل المافيا'], mafia: ['فازت المافيا!', 'سيطروا على الحارة'], solo: ['فاز الذيب!', 'أكلهم واحد واحد'], none: ['ما بقى أحد!', 'الحارة فضت'] };
  const name = (id) => J.player(id).name;

  if (!document.getElementById('maf-css')) document.head.append(h('style', { id: 'maf-css' }, `
.maf-card{perspective:900px;min-width:0;width:100%}
.maf-in{position:relative;display:grid;width:100%;height:100%;transform-style:preserve-3d;transition:transform .5s cubic-bezier(.4,0,.2,1)}
.maf-card.flip .maf-in{transform:rotateY(180deg)}
.maf-face{grid-area:1/1;backface-visibility:hidden;-webkit-backface-visibility:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:12px 10px;border-radius:var(--r-lg);border:3px solid var(--mc);background:var(--c-surface);text-align:center;line-height:1.4;min-width:0}
.maf-back{transform:rotateY(180deg);background:var(--mc);color:var(--c-text-inverse);font-weight:600;font-size:15px;line-height:1.5}
.maf-card.flip .maf-front,.maf-card:not(.flip) .maf-back{pointer-events:none}
.maf-t-town{--mc:var(--c-accent)}.maf-t-mafia{--mc:var(--c-danger)}.maf-t-solo{--mc:var(--c-violet)}
.maf-ic{display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:var(--mc);color:var(--c-text-inverse);flex:none}
.maf-ic .ic{width:58%;height:58%}
.maf-name{font-weight:700;font-size:20px;line-height:1.35}
.maf-team{font-size:14px;font-weight:700;color:var(--mc)}
.maf-info{min-height:40px;padding:0 12px;border-radius:99px;border:2px solid currentColor;background:none;color:inherit;font-weight:700;font-size:15px;display:inline-flex;align-items:center;gap:6px;cursor:pointer}
.maf-info .ic{width:18px;height:18px}
.maf-front .maf-info{color:var(--mc)}
.maf-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:12px;width:100%}
.maf-pick{position:relative}
.maf-pick .maf-face{cursor:pointer}
.maf-pick:not(.on) .maf-front{opacity:.6;border-style:dashed;border-color:var(--c-edge)}
.maf-tick{position:absolute;top:8px;inset-inline-end:8px;display:grid;place-items:center;width:28px;height:28px;border-radius:50%;border:2px solid var(--c-edge);background:var(--c-surface);color:transparent}
.maf-tick .ic{width:18px;height:18px}
.on>.maf-in .maf-tick{background:var(--c-success);border-color:var(--c-success);color:var(--c-text-inverse)}
.maf-step{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;font-weight:700}
.maf-step>div{display:flex;align-items:center;gap:12px}
.maf-step b{font-size:34px;min-width:1.4em;text-align:center;line-height:1.2}
.maf-step button{width:54px;height:54px;border-radius:50%;border:0;background:var(--c-primary);color:var(--c-text-inverse);font-size:32px;font-weight:700;line-height:1}
.maf-step button:disabled{opacity:.35}
.maf-sum{display:flex;flex-wrap:wrap;gap:8px}
.maf-chip{display:inline-flex;align-items:center;gap:6px;padding:4px 12px;border-radius:99px;background:var(--mc);color:var(--c-text-inverse);font-weight:700;line-height:1.6}
.maf-chip .ic{width:1.1em;height:1.1em}
.maf-strip{width:100%}
.maf-strip .maf-face{flex-direction:row;justify-content:flex-start;text-align:start;gap:12px;padding:10px 14px;background:var(--mc);color:var(--c-text-inverse)}
.maf-strip .maf-ic{background:var(--c-surface);color:var(--mc);width:54px;height:54px}
.maf-strip .maf-front{flex-wrap:wrap;gap:8px 12px}.maf-row,.maf-strip .maf-mates{width:100%}
.maf-strip .maf-name{font-size:27px}
.maf-strip .maf-hint{font-size:15px;font-weight:600;line-height:1.45}
.maf-strip .maf-front .maf-info{color:inherit}
.maf-mates{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-weight:700}
.maf-mates .out{opacity:.5;text-decoration:line-through}
.maf-q{font-weight:700;font-size:21px;line-height:1.4}
.maf-names{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.maf-n{position:relative;display:flex;align-items:center;gap:8px;min-height:56px;padding:6px 10px;border-radius:var(--r-md);border:2px solid var(--c-edge);background:var(--c-surface-raised);font-weight:700;font-size:17px;line-height:1.3;text-align:start;color:var(--c-text);min-width:0}
.maf-n.on{background:var(--c-primary);border-color:var(--c-primary);color:var(--c-text-inverse)}
.maf-n.kill.on{background:var(--c-danger);border-color:var(--c-danger)}
.maf-n .by{display:flex;margin-inline-start:auto}.maf-n .by .avatar{--sz:24px;margin-inline-start:-7px}
.maf-n:disabled{opacity:.55}
.maf-n.wide{grid-column:1/-1;justify-content:center}
.maf-chat{display:flex;flex-direction:column;gap:8px}
.maf-msgs{height:170px;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:6px;padding:8px;border-radius:var(--r-md);background:var(--c-bg-soft);border:1px solid var(--c-border)}
.maf-msgs>:first-child{margin-top:auto}
.maf-m{max-width:86%;padding:5px 12px;border-radius:var(--r-md);background:var(--c-surface);border:1px solid var(--c-border);line-height:1.5;align-self:flex-start;overflow-wrap:anywhere}
.maf-m b{color:var(--c-danger);font-size:14px;display:block;line-height:1.4}
.maf-m.me{align-self:flex-end;background:var(--c-danger);border-color:var(--c-danger);color:var(--c-text-inverse)}
.maf-chat.ghost .maf-m b{color:var(--c-violet)}.maf-chat.ghost .maf-m.me{background:var(--c-violet);border-color:var(--c-violet)}
.maf-send{display:flex;gap:8px}.maf-send .input{flex:1;min-width:0}
.maf-quick{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}.maf-quick button{flex:none;min-height:40px;padding:0 12px;border-radius:99px;border:1px solid var(--c-edge);background:var(--c-surface);font-weight:600;font-size:15px}
.maf-note{display:flex;gap:10px;align-items:flex-start;padding:8px 12px;border-radius:var(--r-md);background:var(--c-bg-soft);line-height:1.5;font-weight:600}
.maf-note .ic{width:22px;height:22px;flex:none;margin-top:2px;color:var(--c-primary)}.maf-note small{color:var(--c-text-muted);margin-inline-start:auto;white-space:nowrap}
.maf-scene{width:100%;display:flex;flex-direction:column;align-items:center;gap:.35em;padding:.7em 1em;border-radius:var(--r-xl);text-align:center;line-height:1.35;background:var(--c-surface);border:1px solid var(--c-border)}
.maf-scene .big{font-size:1.75em;font-weight:700}.maf-scene>.ic{width:2.6em;height:2.6em}.maf-scene .maf-chip{border:2px solid var(--c-surface)}
.maf-scene.night{background:var(--c-text);color:var(--c-text-inverse);border-color:var(--c-text)}.maf-scene.night>.ic,.maf-scene.night .big{color:var(--c-gold)}
.maf-scene.bad{background:var(--c-danger);color:var(--c-text-inverse)}.maf-scene.good{background:var(--c-success);color:var(--c-text-inverse)}.maf-scene.gold{background:var(--c-gold);border-color:var(--c-gold-edge)}
.maf-out{display:flex;flex-wrap:wrap;justify-content:center;gap:.8em}.maf-out>div{display:flex;flex-direction:column;align-items:center;gap:.2em;font-weight:700;font-size:1.15em}
.maf-ppl{display:grid;grid-template-columns:repeat(auto-fill,minmax(6.2em,1fr));gap:.6em;width:100%}
.maf-p{display:flex;flex-direction:column;align-items:center;gap:.15em;padding:.5em .3em;border-radius:var(--r-md);border:1px solid var(--c-border);background:var(--c-surface);font-weight:700;text-align:center;line-height:1.35;min-width:0}
.maf-p small{display:inline-flex;align-items:center;gap:.25em;font-weight:700;color:var(--mc,var(--c-text-muted))}.maf-p small .ic{width:1.1em;height:1.1em}
.maf-p.out{opacity:.62;background:var(--c-bg-soft)}.maf-p.out .avatar{filter:grayscale(1)}.maf-p.boss{background:var(--c-gold);border-color:var(--c-gold-edge)}
.maf-p.done{border:2px solid var(--c-success)}
.maf-votes{display:grid;gap:.5em;width:100%}.maf-v{display:flex;align-items:center;gap:.5em;flex-wrap:wrap;padding:.4em .7em;border-radius:var(--r-md);background:var(--c-surface);border:1px solid var(--c-border);font-weight:700}
.maf-v.out{border:2px solid var(--c-danger)}.maf-v .from{display:inline-flex;align-items:center;gap:.25em;font-weight:600;color:var(--c-text-muted)}.maf-v .avatar{--sz:1.8em}
.maf-tv{width:100%;display:flex;flex-direction:column;align-items:center;gap:clamp(10px,1.8vh,22px)}
.maf-tv .maf-scene{font-size:1.15em}.maf-tv .maf-ppl{font-size:.72em}.maf-tv .maf-sum{justify-content:center;font-size:.62em}.maf-tv .maf-votes{font-size:.75em;grid-template-columns:repeat(auto-fit,minmax(18em,1fr))}
.maf-tv .maf-grid{grid-template-columns:repeat(auto-fit,minmax(9em,1fr));font-size:.7em}
.maf-log{display:flex;flex-direction:column;gap:6px;max-height:300px;overflow:auto}
`));

  const chip = (id, n) => h('span', { class: 'maf-chip maf-t-' + RO[id].team }, J.icon(RO[id].icon), RO[id].name + (n > 1 ? ` × ${n}` : ''));
  /** بطاقة شخصية تنقلب عند «معلومات». onPick: تصير خيار عند الهوست */
  function roleCard(id, opts = {}) {
    const r = RO[id], flip = (e) => { e.stopPropagation(); J.sfx.play('tap'); el.classList.toggle('flip'); };
    const el = h('div', { class: `maf-card maf-t-${r.team}${opts.onPick ? ' maf-pick' : ''}${opts.on ? ' on' : ''}` }, h('div', { class: 'maf-in' },
      h('div', { class: 'maf-face maf-front', onclick: opts.onPick || null, role: opts.onPick ? 'button' : null, 'aria-pressed': opts.onPick ? String(!!opts.on) : null },
        opts.onPick ? h('span', { class: 'maf-tick' }, J.icon('check')) : null, h('span', { class: 'maf-ic' }, J.icon(r.icon)), h('span', { class: 'maf-name' }, r.name), h('span', { class: 'maf-team' }, opts.sub || TEAM[r.team]),
        h('button', { type: 'button', class: 'maf-info', onclick: flip }, J.icon('info'), 'معلومات')),
      h('div', { class: 'maf-face maf-back' }, h('span', null, r.desc), h('button', { type: 'button', class: 'maf-info', onclick: flip }, J.icon('refresh'), 'رجوع'))));
    return el;
  }
  /** دورك أنت: خط كبير فوق، و«معلومات» تقلبها */
  function strip(me) {
    const r = RO[me.role], flip = () => { J.sfx.play('tap'); el.classList.toggle('flip'); };
    const mates = me.mates && me.mates.length ? h('div', { class: 'maf-mates' }, 'ربعك:', me.mates.map((m) => h('span', { class: 'k-voter' + (m.alive ? '' : ' out') }, J.avatar(J.player(m.id), 'sm', true), name(m.id), m.role !== 'mafia' ? h('small', null, `(${RO[m.role].name})`) : null))) : null;
    const el = h('div', { class: `maf-card maf-strip maf-t-${r.team}` }, h('div', { class: 'maf-in' },
      h('div', { class: 'maf-face maf-front' }, h('span', { class: 'maf-ic' }, J.icon(r.icon)), h('div', { class: 'maf-name grow' }, me.alive ? `أنت ${r.name}` : `كنت ${r.name}`),
        h('button', { type: 'button', class: 'maf-info', onclick: flip, 'aria-label': 'معلومات عن دورك' }, J.icon('info'), 'معلومات'),
        h('div', { class: 'maf-hint maf-row' }, me.alive ? r.hint : 'طلعت من اللعبة، تابع وخلك ساكت'), mates),
      h('div', { class: 'maf-face maf-back' }, h('span', { class: 'grow maf-hint' }, r.desc), h('button', { type: 'button', class: 'maf-info', onclick: flip }, J.icon('refresh'), 'رجوع'))));
    return el;
  }
  const scene = (cls, icon, big, sub, extra) => h('div', { class: 'maf-scene ' + (cls || '') }, icon ? J.icon(icon) : null, h('div', { class: 'big' }, big), sub ? h('div', null, sub) : null, extra || null);
  const outList = (v, ids) => h('div', { class: 'maf-out' }, ids.map((id) => { const d = v.dead.find((x) => x.id === id); return h('div', null, J.avatar(J.player(id)), name(id), d && d.role ? chip(d.role) : null); }));
  const HOW = { vote: 'بالتصويت', thar: 'أخذه الثار', left: 'طلع من الجلسة', night: 'بالليل', mafia: 'قتلته المافيا', theeb: 'أكله الذيب', sniper: 'طلقة القناص', guard: 'فدى غيره', regret: 'مات من القهر' };
  function people(v, known) {
    const done = new Set(v.progress.filter((x) => x.done).map((x) => x.id));
    return h('div', { class: 'maf-ppl' }, v.roster.map((id) => {
      const d = v.dead.find((x) => x.id === id), role = (known && known[id]) || (d && d.role);
      return h('div', { class: `maf-p${d ? ' out' : ''}${v.mayor === id ? ' boss' : ''}${!d && done.has(id) ? ' done' : ''}${role ? ' maf-t-' + RO[role].team : ''}` }, J.avatar(J.player(id), 'sm', true), h('span', null, name(id)),
        role ? h('small', null, J.icon(RO[role].icon), RO[role].name) : v.mayor === id ? h('small', null, J.icon('crown'), 'العمدة') : null,
        d ? h('small', { style: 'color:var(--c-text-muted)' }, HOW[d.how]) : v.muted === id ? h('small', null, J.icon('volume-off'), 'فمه مخيط') : null);
    }));
  }
  function dawnScene(v) {
    const d = v.dawn, mute = d.muted ? h('div', null, `والخياط خيط فم ${name(d.muted)}: لا يتكلم ولا يصوت اليوم`) : null;
    if (!d.out.length) return scene('good', 'sun', d.failed ? 'ما مات أحد!' : 'ليلة هادية', d.failed ? 'صارت محاولة وفشلت، فيه أحد شاطر بينكم' : 'الكل صحى سالم', mute);
    return scene('bad', 'moon', d.out.length > 1 ? 'صحينا وما لقيناهم' : 'صحينا وما لقيناه', null, h('div', { class: 'stack-sm' }, outList(v, d.out), mute));
  }
  function verdictScene(v) {
    const x = v.verdict; if (!x) return null;
    const s = x.out ? scene(x.fool ? 'gold' : 'bad', x.fool ? 'gasp' : 'ballot', x.fool ? `${name(x.out)} ضحك عليكم!` : `طلعتوا ${name(x.out)}`, x.fool ? 'هو الأهبل، وهذا اللي كان يبيه. فاز!' : null, h('div', { class: 'stack-sm' }, outList(v, [x.out]), x.took ? h('div', null, `وراعي الثار أخذ معه ${name(x.took)}`) : null, x.took ? outList(v, [x.took]) : null))
      : scene('', 'ballot', 'ما طلع أحد', x.tie ? 'تعادلت الأصوات' : 'الأغلبية ما تبي تطلع أحد');
    const by = {}; x.votes.forEach((q) => (by[q.to] = by[q.to] || []).push(q));
    const rows = Object.entries(by).sort((a, b) => (x.counts[b[0]] || x.none) - (x.counts[a[0]] || x.none));
    return [s, rows.length ? h('div', { class: 'maf-votes' }, rows.map(([to, l]) => h('div', { class: 'maf-v' + (to === x.out ? ' out' : '') }, to === 'none' ? 'ما نطلع أحد' : [J.avatar(J.player(to), 'sm', true), name(to)], h('b', null, to === 'none' ? x.none : x.counts[to]), J.icon('ballot', 18), l.map((q) => h('span', { class: 'from' }, name(q.id) + (q.w > 1 ? ' (باثنين)' : '')))))) : null];
  }
  function overScene(v) {
    const o = v.over, [t, s] = WIN[o.win], ord = { mafia: 0, solo: 1, town: 2 };
    return [scene(o.win === 'town' ? 'good' : o.win === 'none' ? '' : 'bad', o.win === 'town' ? 'trophy' : o.win === 'solo' ? 'moon' : 'flame', t, s),
      h('div', { class: 'maf-ppl' }, [...o.roles].sort((a, b) => ord[RO[a.role].team] - ord[RO[b.role].team]).map((x) => h('div', { class: `maf-p maf-t-${RO[x.role].team}${x.alive ? '' : ' out'}` }, J.avatar(J.player(x.id), 'sm', true), h('span', null, name(x.id)), h('small', null, J.icon(RO[x.role].icon), RO[x.role].name))))];
  }
  const revealBody = (v) => [v.over ? overScene(v) : null, v.verdict ? verdictScene(v) : v.dawn && v.dawn.out.length ? dawnScene(v) : null].flat().filter(Boolean);
  const deckRow = (v) => h('div', { class: 'maf-sum' }, v.deck.map((x) => chip(x.id, x.count)));
  const timerBox = (v, big) => (v.timer ? J.ui.timer(v.timer, big) : null);

  /** دردشة تبقى نفسها طول الجولة عشان ما يضيع اللي تكتبه */
  function chatBox(ghost) {
    const msgs = h('div', { class: 'maf-msgs' }), inp = h('input', { class: 'input', maxlength: 120, placeholder: ghost ? 'سولف مع الأموات…' : 'اكتب لربعك…', autocomplete: 'off', enterkeyhint: 'send' });
    const send = (t) => { const x = (t || inp.value).trim(); if (!x) return; J.act('chat', { text: x }); if (!t) inp.value = ''; };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } });
    const el = h('div', { class: 'card maf-chat' + (ghost ? ' ghost' : '') }, h('h3', null, J.icon(ghost ? 'ghost' : 'flame'), ghost ? 'دردشة الأموات' : 'دردشة المافيا', h('small', { class: 'muted', style: 'font-weight:600' }, ghost ? 'الأحياء ما يشوفونها' : 'سرية بينكم')), msgs,
      ghost ? null : h('div', { class: 'maf-quick' }, ['مين نطلع؟', 'موافق عليه', 'لا، غيره', 'خلونا نشكك فيه', 'لا تدافعون عني'].map((t) => h('button', { type: 'button', onclick: () => send(t) }, t))),
      h('div', { class: 'maf-send' }, inp, h('button', { type: 'button', class: 'btn btn--primary', 'aria-label': 'أرسل', onclick: () => { send(); inp.focus(); } }, J.icon('send'))));
    let sig = '';
    el.sync = (list, meId) => {
      const k = JSON.stringify(list); if (k === sig) return; sig = k;
      const stick = msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight < 60;
      msgs.textContent = '';
      msgs.append(...(list.length ? list.map((m) => h('div', { class: 'maf-m' + (m.id === meId ? ' me' : '') }, m.id === meId ? null : h('b', null, name(m.id)), m.t)) : [h('div', { class: 'muted center' }, ghost ? 'محد تكلم للحين' : 'اتفقوا هنا على ضحية الليلة')]));
      if (stick) msgs.scrollTop = msgs.scrollHeight;
    };
    return el;
  }
  const ASK = { save: ['مين تحمي الليلة؟', 'heart'], ask: ['عن مين تسأل؟', 'search'], shoot: ['تطلق طلقتك الوحيدة؟', 'target'], block: ['مين تقهويه الليلة؟', 'hourglass'], follow: ['مين تلحق الليلة؟', 'eye'], guard: ['مين تحرس الليلة؟', 'shield'], hunt: ['مين تصيد الليلة؟', 'moon'], mute: ['فم مين تخيط؟', 'volume-off'], disguise: ['على مين تغطي من ربعك؟', 'book'], suspect: ['مين تشك فيه؟', 'users'] };
  const SKIP = { shoot: 'احتفظ بالطلقة', mute: 'مو الليلة', disguise: 'مو الليلة' };
  const SUB = { suspect: 'اختيارك سري وما يأثر، بس الكل لازم يختار عشان ما ينعرف مين له قدرة', shoot: 'لو طلع مواطن بتموت معه', save: 'ما تقدر تحمي نفس الشخص ليلتين ورا بعض' };
  const names = (ids, cur, on, cls, extra) => ids.map((id) => h('button', { type: 'button', class: `maf-n ${cls || ''}${cur === id ? ' on' : ''}`, onclick: () => { J.sfx.play('vote'); on(id); } }, J.avatar(J.player(id), 'sm', true), name(id), extra ? extra(id) : null));

  J.games.mafia = {
    hostLive: false,
    hostSafe: true,
    guide: {
      goal: 'بينكم مافيا متخفين. بالليل يطلعون واحد، وبالنهار تتناقشون وتصوتون عشان تكشفونهم.',
      steps: [
        { icon: 'eye', text: 'كل واحد تجيه بطاقة سرية فيها دوره. اضغط «معلومات» تنقلب وتشرح لك.' },
        { icon: 'moon', text: 'الليل: الكل يختار اسم من جواله. المافيا يتفقون في دردشة سرية، والباقين كل واحد بقدرته.' },
        { icon: 'users', text: 'النهار: نعرف مين راح، وتتناقشون، وتصوتون على واحد يطلع.' },
      ],
      win: 'المواطنين يفوزون إذا طلعت كل المافيا، والمافيا تفوز إذا صار عددها مثل الباقين.',
    },
    coach(v, role) {
      const m = v.me || {}, c = (text, sub, icon, mine) => ({ text, sub, icon, mine });
      if (v.stage === 'setup') return role === 'host' ? c('اختار الشخصيات ووزع البطاقات', null, 'users', true) : c('الهوست يجهز الشخصيات', role === 'player' ? 'اضغط «معلومات» وتعرف عليها' : null, 'hourglass');
      if (v.stage === 'reveal') return v.over ? c('انكشفت كل البطاقات!', null, 'trophy') : null;
      if (role === 'player' && m.alive === false && !m.take) return c('أنت برا اللعبة', 'تابعهم، ولا تقول شي للأحياء', 'ghost');
      switch (v.stage) {
        case 'deal': return role === 'player' ? (m.seen ? c('تمام، ننتظر الباقين', null, 'check-circle') : c('شوف دورك ولا توري أحد', null, 'eye', true)) : c('كل واحد يشوف بطاقته من جواله', 'لا أحد يناظر جوال أحد', 'eye');
        case 'night': {
          if (role !== 'player') return c('الليل نزل، الكل يختار من جواله', 'بدون كلام', 'moon');
          if (m.kill && !m.kill.mine) return c('اتفقوا على ضحية الليلة', null, 'flame', true);
          return m.power && !m.picked ? c(ASK[m.power.kind][0], null, ASK[m.power.kind][1], true) : c('تم، ننتظر الصبح', 'تقدر تغير اختيارك لين يخلص الليل', 'moon');
        }
        case 'dawn': return c('طلع الصبح، شوفوا وش صار', null, 'sun');
        case 'day': return m.muted ? c('فمك مخيط! لا تتكلم اليوم', 'وما تقدر تصوت', 'volume-off', true) : c('تناقشوا: مين المافيا؟', role === 'host' ? 'ابدا التصويت متى ما تبي' : null, 'users');
        case 'vote': return role === 'player' ? (m.muted ? c('فمك مخيط، ما تصوت اليوم', null, 'volume-off') : m.vote ? c('وصل صوتك', 'تقدر تغيره لين يخلص الوقت', 'check-circle') : c('صوت: مين يطلع؟', null, 'ballot', true)) : c('صوتوا من جوالاتكم', null, 'ballot');
        case 'revenge': return m.take ? c('خذ ثارك! اختار واحد يطلع معك', null, 'bolt', true) : c(`${name(v.avenger)} راعي ثار!`, 'بيختار واحد ياخذه معه', 'bolt');
        default: return null;
      }
    },

    player(root, ctx) {
      const v = ctx.view; if (!v) return;
      if (v.stage === 'setup') {
        J.mountKeyed(root, 'setup', () => {
          const box = h('div', { class: 'maf-grid' }), n = h('h3'); let sig = '';
          root.append(h('div', { class: 'card stack' }, n, box));
          return (c) => { const s = c.view.setup, k = s.on.join() + s.mafia; if (k === sig) return; sig = k; n.textContent = `الشخصيات اللي بتلعبون فيها، ومعها ${s.mafia} مافيا`; box.textContent = ''; box.append(...ROLES.filter((r) => r.id === 'mafia' || r.id === 'citizen' || s.on.includes(r.id)).map((r) => roleCard(r.id))); };
        }, ctx); return;
      }
      if (!v.me) return;
      if (v.stage === 'reveal') { J.mountKeyed(root, 'reveal', () => { root.append(strip(v.me), h('div', { class: 'card stack' }, revealBody(v))); return () => {}; }, ctx); return; }
      J.mountKeyed(root, 'play', () => {
        const top = h('div'), act = h('div'), timer = h('div'), notes = h('div'), ppl = h('div'), chatSlot = h('div');
        const S = {}, put = (el, k, build) => { const s = JSON.stringify(k); if (S[el.dataset.k] === s) return; S[el.dataset.k] = s; el.textContent = ''; const x = build(); if (x) el.append(...[x].flat(Infinity).filter(Boolean)); };
        [top, act, timer, notes, ppl, chatSlot].forEach((e, i) => { e.dataset.k = i; e.className = 'stack-sm'; });
        root.append(top, timer, act, chatSlot, notes, ppl);
        let chat = null, chatKind = '';
        return (c) => {
          const vv = c.view, m = vv.me; if (!m || vv.stage === 'reveal') return;
          put(top, [m.role, m.alive, m.mates], () => strip(m));
          put(timer, [vv.stage === 'deal' ? 0 : vv.timer], () => (vv.stage === 'deal' || !vv.timer ? null : h('div', { class: 'pbar', 'data-deadline': vv.timer.endsAt, 'data-total': vv.timer.total }, h('i'))));
          put(act, [vv.stage, m.power, m.picked, m.kill, m.vote, m.canVote, m.canMayor, m.take, m.seen, m.alive, vv.alive, vv.mayor, vv.dawn], () => {
            if (vv.stage === 'deal') return m.seen ? null : h('button', { type: 'button', class: 'btn btn--primary btn--lg btn--block', onclick: () => J.act('seen') }, J.icon('check'), 'عرفت دوري');
            if (vv.stage === 'dawn') return dawnScene(vv);
            if (vv.stage === 'revenge') return m.take ? h('div', { class: 'card stack' }, h('div', { class: 'maf-q' }, 'مين تاخذ معك؟'), h('div', { class: 'maf-names' }, names(vv.alive, null, (id) => J.act('take', { id }), 'kill'), h('button', { type: 'button', class: 'maf-n wide', onclick: () => J.act('take', { id: 'none' }) }, 'مسامحكم'))) : null;
            if (!m.alive) return null;
            if (vv.stage === 'night') return [
              m.kill ? h('div', { class: 'card stack' }, h('div', { class: 'maf-q' }, 'مين تطلعون الليلة؟'), h('div', { class: 'maf-names' }, names(m.kill.ids, m.kill.mine, (id) => J.act('kill', { id }), 'kill', (id) => { const by = m.kill.all.filter((x) => x.to === id && x.id !== m.id); return by.length ? h('span', { class: 'by' }, by.map((x) => J.avatar(J.player(x.id), 'sm', true))) : null; }))) : null,
              m.power ? h('div', { class: 'card stack' }, h('div', null, h('div', { class: 'maf-q' }, ASK[m.power.kind][0]), SUB[m.power.kind] ? h('div', { class: 'muted' }, SUB[m.power.kind]) : null),
                h('div', { class: 'maf-names' }, names(m.power.ids, m.picked, (id) => J.act('power', { id })), m.power.skip ? h('button', { type: 'button', class: 'maf-n wide' + (m.picked === 'none' ? ' on' : ''), onclick: () => J.act('power', { id: 'none' }) }, SKIP[m.power.kind]) : null)) : null];
            if (vv.stage === 'day') return [m.canMayor ? h('button', { type: 'button', class: 'btn btn--gold btn--lg btn--block', onclick: async () => { if (await J.dialog({ title: 'تكشف نفسك؟', text: 'الكل بيعرف إنك العمدة، وصوتك يصير باثنين.', ok: 'اكشفني' })) J.act('mayor'); } }, J.icon('crown'), 'اكشف إنك العمدة') : null];
            if (vv.stage === 'vote' && m.canVote) return h('div', { class: 'card stack' }, h('div', { class: 'maf-q' }, 'مين يطلع اليوم؟'), h('div', { class: 'maf-names' }, names(vv.alive.filter((x) => x !== m.id), m.vote, (id) => J.act('vote', { id }), 'kill'), h('button', { type: 'button', class: 'maf-n wide' + (m.vote === 'none' ? ' on' : ''), onclick: () => J.act('vote', { id: 'none' }) }, 'ما نطلع أحد')));
            return null;
          });
          const kind = m.ghosts ? 'g' : m.chat ? 'm' : '';
          if (kind !== chatKind) { chatKind = kind; chatSlot.textContent = ''; chat = kind ? chatBox(kind === 'g') : null; if (chat) chatSlot.append(chat); }
          if (chat) chat.sync(m.ghosts || m.chat, m.id);
          put(notes, m.notes, () => (m.notes.length ? h('div', { class: 'card stack-sm' }, h('h3', null, J.icon('book'), 'دفترك السري'), [...m.notes].reverse().map((x) => h('div', { class: 'maf-note' }, J.icon(x.icon), h('span', null, x.text), h('small', null, `ليلة ${x.n}`)))) : null));
          put(ppl, [vv.stage === 'deal' ? 0 : [vv.alive, vv.dead, vv.muted, vv.mayor]], () => (vv.stage === 'deal' ? null : h('div', { class: 'card stack-sm' }, h('h3', null, J.icon('users'), `باقي ${vv.alive.length} من ${vv.roster.length}`), people({ ...vv, progress: [] }), h('details', { class: 'fold' }, h('summary', null, J.icon('info'), 'الشخصيات اللي معنا'), deckRow(vv)))));
        };
      }, ctx);
    },

    host(root, ctx) {
      const v = ctx.view; if (!v || v.stage === 'reveal') return;
      if (v.stage === 'setup') {
        J.mountKeyed(root, 'setup', () => {
          const cards = new Map(), step = h('div', { class: 'maf-step' }), sum = h('div', { class: 'maf-sum' }), err = h('div', { class: 'note note--warn' }, J.icon('alert'), h('span')), sw = h('button', { class: 'switch', role: 'switch' }, h('i'), h('span', null, 'اكشف دور اللي يطلع'));
          const group = (title, list) => h('div', { class: 'stack-sm' }, h('h3', null, title), h('div', { class: 'maf-grid' }, list.map((r) => { const c = roleCard(r.id, { onPick: () => { J.sfx.play('tap'); J.hostAct('role', { id: r.id }); } }); cards.set(r.id, c); return c; })));
          let on = true; sw.addEventListener('click', () => J.hostAct('reveal', { on: !on }));
          root.append(h('div', { class: 'card stack' }, step, err, sum, sw, group('الأساسية', ROLES.filter((r) => r.basic && r.id !== 'mafia' && r.id !== 'citizen')),
            group('ثانوية مع المواطنين', ROLES.filter((r) => !r.basic && r.team === 'town')), group('ثانوية مع المافيا (من ضمن عددهم)', ROLES.filter((r) => !r.basic && r.team === 'mafia')), group('يلعبون لحالهم', ROLES.filter((r) => r.team === 'solo')),
            h('div', { class: 'maf-grid' }, roleCard('mafia'), roleCard('citizen'))));
          return (c) => {
            const s = c.view.setup; on = s.reveal;
            const go = (n) => () => { J.sfx.play('tap'); J.hostAct('mafia', { n }); };
            step.textContent = ''; step.append(h('span', { class: 'maf-q' }, `كم مافيا؟ (اللاعبين ${s.n})`), h('div', null, h('button', { type: 'button', 'aria-label': 'نقص المافيا', disabled: s.mafia <= 1, onclick: go(s.mafia - 1) }, '−'), h('b', null, s.mafia), h('button', { type: 'button', 'aria-label': 'زد المافيا', disabled: s.mafia >= s.max, onclick: go(s.mafia + 1) }, '+')));
            err.classList.toggle('hidden', !s.error); err.lastChild.textContent = s.error || '';
            sum.textContent = ''; sum.append(...ROLES.map((r) => { const n = r.id === 'mafia' ? s.plain : r.id === 'citizen' ? s.citizens : s.on.includes(r.id) ? 1 : 0; return n ? chip(r.id, n) : null; }).filter(Boolean));
            sw.classList.toggle('on', s.reveal); sw.setAttribute('aria-checked', String(s.reveal));
            cards.forEach((el, id) => { const x = s.on.includes(id); el.classList.toggle('on', x); el.querySelector('.maf-front').setAttribute('aria-pressed', String(x)); });
          };
        }, ctx); return;
      }
      J.mountKeyed(root, 'host', () => {
        const box = h('div', { class: 'card stack' }); root.append(box); let sig = '';
        return (c) => {
          const vv = c.view, k = JSON.stringify([vv.stage, vv.timer, vv.progress, vv.dead, vv.log, vv.peek, vv.picks, vv.chat, vv.mayor, vv.muted, vv.noPeek]);
          if (k === sig || vv.stage === 'reveal') return; sig = k;
          const nm = (x) => (x === 'none' ? 'ولا أحد' : name(x)), done = vv.progress.filter((x) => x.done).length;
          box.textContent = '';
          box.append(...[h('div', { class: 'row between' }, h('h3', null, J.icon(vv.stage === 'night' ? 'moon' : 'sun'), `اليوم ${vv.n}: ${vv.phaseLabel}`), vv.progress.length ? h('span', { class: 'badge badge--auto' }, `${done} من ${vv.progress.length} ${vv.stage === 'vote' ? 'صوتوا' : 'خلصوا'}`) : null),
            timerBox(vv, false), vv.stage === 'day' ? h('button', { type: 'button', class: 'btn btn--block', onclick: () => J.hostAct('more') }, J.icon('clock'), 'زيد 30 ثانية') : null,
            vv.stage === 'dawn' ? dawnScene(vv) : null, people(vv, vv.roles),
            vv.noPeek ? h('div', { class: 'muted' }, 'أنت تلعب معهم، فالأسرار مخفية عنك هنا') : h('button', { type: 'button', class: 'switch' + (vv.peek ? ' on' : ''), role: 'switch', 'aria-checked': String(vv.peek), onclick: () => J.hostAct('peek', { on: !vv.peek }) }, h('i'), h('span', null, 'اعرض لي الأدوار وكل الأسرار')), vv.peek || vv.noPeek ? null : h('div', { class: 'muted' }, 'لا تفتحها لو شاشتك قدامهم'),
            vv.peek && vv.picks.length ? h('div', { class: 'stack-sm' }, h('h3', null, vv.stage === 'vote' ? 'الأصوات' : 'اختيارات الليلة'), vv.picks.map((p) => h('div', { class: 'maf-note' }, J.icon(RO[vv.roles[p.id]].icon), h('span', null, `${name(p.id)}: ${[p.kill ? `يبي يطلع ${nm(p.kill)}` : '', p.power ? nm(p.power) : ''].filter(Boolean).join('، و')}`)))) : null,
            vv.peek && vv.chat.length ? h('div', { class: 'stack-sm' }, h('h3', null, 'دردشة المافيا'), h('div', { class: 'maf-log' }, vv.chat.slice(-12).map((x) => h('div', { class: 'maf-note' }, J.icon('flame'), h('span', null, `${name(x.id)}: ${x.t}`))))) : null,
            vv.log.length ? h('div', { class: 'stack-sm' }, h('h3', null, J.icon('book'), 'وش صار للحين'), h('div', { class: 'maf-log' }, [...vv.log].reverse().map((x) => h('div', { class: 'maf-note' }, J.icon(x.icon), h('span', null, x.text), h('small', null, `يوم ${x.n}`))))) : null].filter(Boolean));
        };
      }, ctx);
    },

    tv(root, ctx) {
      const v = ctx.view; if (!v) return;
      if (v.stage === 'setup') { J.mountKeyed(root, 'setup', () => { const box = h('div', { class: 'maf-sum' }), t = h('div', { class: 'maf-tv', 'data-fit': '1' }, scene('night', 'moon', 'مافيا', 'الهوست يجهز الشخصيات'), box); root.append(t); return (c) => { const s = c.view.setup; box.textContent = ''; box.append(...ROLES.map((r) => { const n = r.id === 'mafia' ? s.plain : r.id === 'citizen' ? s.citizens : s.on.includes(r.id) ? 1 : 0; return n ? chip(r.id, n) : null; }).filter(Boolean)); }; }, ctx); return; }
      J.mountKeyed(root, v.stage, () => {
        const box = h('div', { class: 'maf-tv', 'data-fit': '1' }); root.append(box); let sig = '';
        return (c) => {
          const vv = c.view, k = JSON.stringify([vv.stage, vv.timer, vv.progress, vv.dead, vv.mayor]); if (k === sig) return; sig = k;
          const done = vv.progress.filter((x) => x.done).length, cnt = `${done} من ${vv.progress.length}`;
          box.textContent = '';
          const main = { deal: () => [scene('night', 'eye', 'شوفوا بطاقاتكم', `عرفوا أدوارهم ${cnt}`), deckRow(vv), people(vv)], night: () => [scene('night', 'moon', 'الليل نزل', `اختاروا ${cnt}`), timerBox(vv, true), people({ ...vv, progress: [] })], dawn: () => [dawnScene(vv), people(vv)],
            day: () => [scene('', 'users', 'مين المافيا بينكم؟', vv.muted ? `${name(vv.muted)} فمه مخيط اليوم` : 'تناقشوا قبل التصويت'), timerBox(vv, true), people(vv)], vote: () => [scene('gold', 'ballot', 'صوتوا: مين يطلع؟', `صوتوا ${cnt}`), timerBox(vv, true), people(vv)],
            revenge: () => [scene('bad', 'bolt', `${name(vv.avenger)} راعي ثار!`, 'يختار واحد ياخذه معه'), timerBox(vv, true)], reveal: () => revealBody(vv) }[vv.stage];
          box.append(...main().flat().filter(Boolean));
        };
      }, ctx);
    },
  };
})();
