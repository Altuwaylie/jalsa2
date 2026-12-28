/**
 * التحقق من كلمات «عجلة الحروف»: الهمزات والتاء المربوطة والتشكيل والمسافات و«ال» التعريف ما تفرق.
 * الحرف ينحسب من أصل الكلمة: «الرياض» حرفها ر، و«ألمانيا» حرفها ا.
 */
const { normalizeAr } = require('../../server/util');

const LETTERS = [...'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'];
const tail = (s) => (s.length > 3 ? s.replace(/ء/g, '') : s);
/** كل أشكال الكلمة: كما هي، وبدون ال في بدايتها، وبدون ال في الكلمة الثانية */
function forms(text) {
  const n = normalizeAr(text), out = new Set(), noAl = (t) => (t.length > 4 || /^ال..$/.test(t) ? t.replace(/^ال/, '') : t);
  if (!n) return [];
  const parts = n.split(' ');
  const inner = [parts[0], ...parts.slice(1).map(noAl)];
  for (const p of [parts, inner]) { out.add(tail(p.join(''))); out.add(tail([noAl(p[0]), ...p.slice(1)].join(''))); }
  return [...out];
}
/** فرق حرف واحد: زايد أو ناقص أو متبدل أو حرفين متقلبين */
function near(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

function build(R) {
  const split = (c) => c.words.join('، ').split('،').map((w) => w.trim()).filter(Boolean);
  const all = R.categories.map((c) => ({ c, list: split(c) }));
  const cats = new Map();
  for (const { c, list } of all) {
    const words = new Map();                                               // شكل الكلمة → الكلمة كما تنعرض
    const put = (w) => {
      const f = forms(w); words.set(f[0], w);
      for (const x of f.slice(1)) if (x[0] === f[0][0] && !words.has(x)) words.set(x, w);     // ال الداخلية بس، والأولى جزء من الكلمة
    };
    list.forEach(put);
    if (c.id === R.general) for (const o of all) if (o.c !== c) o.list.forEach((w) => { if (!words.has(forms(w)[0])) put(w); });
    const by = {}; for (const [k, w] of words) (by[k[0]] = by[k[0]] || new Set()).add(w);
    const letters = LETTERS.filter((l) => by[l] && by[l].size >= R.minWords);
    const hard = new Set([...letters].sort((a, b) => by[a].size - by[b].size).slice(0, R.hardLetters));
    cats.set(c.id, { id: c.id, name: c.name, icon: c.icon, words, letters, hard, own: Object.fromEntries(letters.map((l) => [l, [...by[l]]])) });
  }

  function lookup(cat, text, letter) {
    const f = forms(text), fit = f.filter((x) => x[0] === letter);
    for (const x of f) if (cat.words.has(x) && (!letter || x[0] === letter)) return cat.words.get(x);
    if (R.plurals.includes(cat.id)) {
      for (const x of fit) for (const y of [x + 'ه', x + 'ات', x.replace(/ه$/, ''), x.replace(/ات$/, ''), x.replace(/ات$/, 'ه'), x.replace(/ين$/, '')]) if (y.length >= 3 && cat.words.has(y)) return cat.words.get(y);
    }
    if (!R.exact.includes(cat.id)) for (const x of fit) if (x.length >= 5) for (const [k, w] of cat.words) if (k.length >= 5 && k[0] === letter && near(x, k)) return w;
    return null;
  }

  /** يرجع { ok, word } أو { ok:false, why, ask } — و ask يعني الكلمة مو عندنا ويقدر صاحبها يعترض */
  function check(catId, letter, text, extra) {
    const cat = cats.get(catId), f = forms(text);
    if (!f.length || f[0].length < 2) return { ok: false, why: 'اكتب كلمة كاملة' };
    if (!/^[\u0621-\u064a0-9 ]+$/.test(normalizeAr(text))) return { ok: false, why: 'اكتبها بالعربي' };
    if (extra && f.some((x) => x[0] === letter && extra.has(x))) return { ok: true, word: text };
    const word = lookup(cat, text, letter);
    if (word) return { ok: true, word };
    const other = f.find((x) => cat.words.has(x));
    if (other) return { ok: false, why: f[0].startsWith('ال') && other[0] !== 'ا' ? `ال التعريف ما تنحسب، حرفها ${other[0]}` : `حرفها ${other[0]} مو ${letter}` };
    if (!f.some((x) => x[0] === letter)) return { ok: false, why: `ما تبدا بحرف ${letter}` };
    const general = cats.get(R.general);
    if (catId !== R.general && f.some((x) => x[0] === letter && general.words.has(x))) return { ok: false, why: 'كلمة صحيحة بس مو من الفئة', ask: true };
    return { ok: false, why: 'ما لقيناها عندنا', ask: true };
  }
  return { cats, check };
}

module.exports = { build, forms, near, LETTERS };
