/* اختبارات إعادة التصميم: التباين، البنوك (العدد والدقة والتشكيل)، الإنجازات، أسماء الفرق، الرموز التلقائية، الباركود */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const theme = require('../config/theme.config');
const platform = require('../config/platform.config');
const { normalizeAr, plain } = require('../server/util');
const { Ledger } = require('../server/ledger');
const { evaluate } = require('../server/achievements');
const registry = require('../server/registry');
const { Room } = require('../server/room');
const qr = require('../public/js/qr');
registry.load();
const ROOT = path.join(__dirname, '..');
const TASHKEEL = /[\u064B-\u0652\u0670]/;
const tests = [];
const T = (n, f) => tests.push([n, f]);
const rules = (id) => registry.get(id).rules;
const uniq = (a, what) => { const s = new Set(); a.forEach((x) => { assert.ok(!s.has(x), `مكرر في ${what}: ${x}`); s.add(x); }); };

T('الهوية: خلفية فاتحة وتباين النصوص والأزرار 4.5:1 أو أعلى', () => {
  const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const c = theme.colors;
  assert.ok(lum(c.bg) > 0.6 && lum(c.surface) > 0.8);
  const pairs = [];
  for (const bg of [c.bg, c.bgSoft, c.surface]) for (const t of [c.text, c.textMuted, c.primary, c.danger]) pairs.push([t, bg]);
  for (const t of ['accent', 'violet', 'pink', 'info', 'success', 'warning']) pairs.push([c[t], c.surface]);
  for (const bg of [c.primary, c.primaryHover, c.danger, c.success, c.warning, c.accent, c.pink, ...theme.teamColors, theme.soloTeamColor, ...theme.avatarColors]) pairs.push([c.textInverse, bg]);
  for (const t of [...theme.teamColors, ...Object.values(platform.titles.dictionary).map((x) => x.color)]) pairs.push([t, c.surface]);
  pairs.push([c.text, c.gold]);
  for (const [a, b] of pairs) assert.ok(ratio(a, b) >= 4.5, `${a} على ${b} = ${ratio(a, b).toFixed(2)}`);
});

T('البنوك: 100 عنصر أو أكثر لكل لعبة أسئلة، بدون تكرار ولا تشكيل', () => {
  const banks = { ratibha: rules('ratibha').words, kammilha: rules('kammilha').items, itrahh: rules('itrahh').pairs, ilqatha: rules('ilqatha').words };
  for (const [id, b] of Object.entries(banks)) { assert.ok(b.length >= 100, `${id}: ${b.length}`); assert.ok(!TASHKEEL.test(JSON.stringify(b)), 'تشكيل في ' + id); }
  uniq(banks.kammilha.map((x) => x.text), 'كملها'); uniq(banks.itrahh.map((x) => x.main), 'اطرحه');
  uniq(banks.ilqatha.map((x) => x.prompt || normalizeAr(x.word)), 'إلقطها'); uniq(banks.ratibha.map((x) => x.word), 'رتبها');
});

T('كملها: كل سؤال فيه فراغ واحد وجواب ما ينذكر في السؤال', () => {
  for (const i of rules('kammilha').items) { assert.strictEqual(i.text.split('____').length, 2, i.text); assert.ok(i.answer && i.answer.length <= 24); assert.ok(!normalizeAr(i.text).split(' ').includes(normalizeAr(i.answer)), i.text); }
});
T('اطرحه: السؤالين مختلفين دايم', () => rules('itrahh').pairs.forEach((p) => assert.notStrictEqual(p.main, p.odd)));
T('رتبها: الكلمات البديلة بنفس الحروف بالضبط، وما فيه كلمتين بنفس الحروف', () => {
  const { sig } = registry.get('ratibha').helpers;
  uniq(rules('ratibha').words.map((w) => sig(w.word)), 'حروف رتبها');
  for (const w of rules('ratibha').words) { assert.ok(w.hint && !/\s/.test(w.word)); w.acceptedAnswers.forEach((a) => assert.strictEqual(sig(a), sig(w.word), `${w.word} / ${a}`)); }
});
T('إلقطها: كل إجابة ينقبل إدخالها ككلمة وحدة وتطلع صح', () => {
  const { parseGuess, isCorrect } = registry.get('ilqatha').helpers;
  for (const i of rules('ilqatha').words) for (const a of [i.word, ...i.acceptedAnswers]) { const p = parseGuess(a, rules('ilqatha').maxWordLength, i.type !== 'word'); assert.ok(p.ok, a); assert.ok(isCorrect(i, p.text), a); }
});

T('لا تشكيل في أي نص يطلع للاعبين (واجهات، ألعاب، إعدادات)', () => {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
  for (const f of ['public', 'games', 'config', 'server'].flatMap((d) => walk(path.join(ROOT, d)))) {
    if (/\.(js|json|html|css)$/.test(f)) assert.ok(!TASHKEEL.test(fs.readFileSync(f, 'utf8')), f);
  }
  assert.strictEqual(plain('لم يصو\u0651ت'), 'ما صوت');
});

T('كل لعبة عندها شرح وتوجيه، وإنجازات قوية وساخرة، وكل أيقونة موجودة', () => {
  const icons = fs.readFileSync(path.join(ROOT, 'public/js/icons.js'), 'utf8');
  for (const g of registry.list()) {
    const src = fs.readFileSync(path.join(ROOT, g.client), 'utf8');
    assert.ok(/guide: \{/.test(src) && /coach\(v, role/.test(src), g.id);
    const a = rules(g.id).achievements;
    assert.ok(a.filter((x) => x.tone === 'pro').length >= 3 && a.filter((x) => x.tone === 'oops').length >= 3, g.id);
    uniq(a.map((x) => x.id), g.id);
    const names = [...a.map((x) => x.icon), ...[...src.matchAll(/icon: '([a-z0-9-]+)'/g)].map((m) => m[1])];
    names.forEach((n) => assert.ok(new RegExp(`^\\s+'?${n}'?: '<`, 'm').test(icons), `أيقونة ناقصة: ${n}`));
  }
});

T('الإنجازات: الشروط تتحقق صح (مجموع، أقل، أعلى، صفر، عدد لاعبين)', () => {
  const L = new Ledger();
  for (let i = 0; i < 5; i++) { L.addStat('a', 'solved'); L.addStat('b', 'solved'); }
  L.addStat('b', 'wrong'); L.addStat('a', 'time', 5.5); L.addStat('a', 'time', 40);
  const R = rules('ratibha').achievements;
  assert.deepStrictEqual(evaluate(R, 'game', ['a', 'b'], L), [{ pid: 'a', id: 'clean' }]);
  assert.deepStrictEqual(evaluate(R, 'round', ['a', 'b'], L), [{ pid: 'a', id: 'rocket' }]);
  L.addStat('b', 'first', 5);
  assert.ok(!evaluate(R, 'game', ['a', 'b'], L).some((x) => x.id === 'sweep'), 'يحتاج 3 لاعبين');
  assert.ok(evaluate(R, 'game', ['a', 'b', 'c'], L).some((x) => x.id === 'sweep'));
});
T('جرهم: كل الإنجازات آخر اللعبة عشان ما تكشف الأدوار', () => assert.ok(rules('jurhum').achievements.every((a) => a.when !== 'round')));

T('الفرق: أسماء بالترتيب، والهوست يغيرها وترجع بعد تغيير العدد', () => {
  const r = new Room('1', platform);
  r.setTeamCount(4);
  assert.deepStrictEqual(r.teams.map((t) => t.name), ['الفريق الأول', 'الفريق الثاني', 'الفريق الثالث', 'الفريق الرابع']);
  r.renameTeam('t2', '  الكشتة <b> '); assert.strictEqual(r.teams[1].name, 'الكشتة b');
  assert.throws(() => r.renameTeam('t1', 'الكشتة b'));
  r.setTeamCount(1); r.setTeamCount(3); assert.strictEqual(r.teams[1].name, 'الكشتة b');
  r.renameTeam('t2', ''); assert.strictEqual(r.teams[1].name, 'الفريق الثاني');
});

T('الرموز: تلقائية وما تتكرر لـ 16 لاعب، وأول 12 بألوان مختلفة', () => {
  const r = new Room('2', platform);
  for (let i = 0; i < 16; i++) r.addPlayer('لاعب' + i);
  const av = [...r.players.values()].map((p) => p.avatar);
  uniq(av, 'الرموز'); uniq(av.slice(0, 12).map((a) => a.split('.')[1]), 'الألوان');
  assert.throws(() => r.addPlayer('زيادة'));
});

T('الباركود: مقاس صحيح ومربعات الزوايا في مكانها', () => {
  const m = qr.matrix('https://jalsa.example.run.app/play?r=1234&q=1');
  assert.strictEqual((m.length - 17) % 4, 0);
  for (const [r, c] of [[0, 0], [0, m.length - 7], [m.length - 7, 0]]) { assert.strictEqual(m[r][c], 1); assert.strictEqual(m[r + 1][c + 1], 0); assert.strictEqual(m[r + 3][c + 3], 1); }
  assert.ok(m.flat().every((x) => x === 0 || x === 1));
  assert.throws(() => qr.matrix('x'.repeat(300)));
});

let pass = 0, failed = 0;
for (const [n, f] of tests) { try { f(); pass++; console.log('  ✓', n); } catch (e) { failed++; console.log('  ✗', n, '\n     ', e.message); } }
console.log(`\n${failed ? '❌' : '✅'} اختبارات إعادة التصميم: ${pass}/${tests.length}`);
process.exit(failed ? 1 : 0);
