/** الألقاب: ملف واحد config/titles.config.js، وكل لعبة لها عامة وخاصة */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const T = require('../config/titles.config');
const platform = require('../config/platform.config');
const registry = require('../server/registry');

let n = 0;
const test = (name, fn) => { try { fn(); n += 1; console.log('  ✓', name); } catch (e) { console.error('  ✗', name, '\n     ', e.message); process.exitCode = 1; } };
const root = path.join(__dirname, '..');
const icons = fs.readFileSync(path.join(root, 'public/js/icons.js'), 'utf8');
registry.load();
const mods = registry.list().map((g) => registry.get(g.id));

test('كل لعبة لها ألقاب عامة وخاصة', () => {
  for (const m of mods) {
    assert.ok(m.rules.titles.game.length && (m.rules.titles.round.length || m.id === 'mafia'), `${m.name}: بدون ألقاب عامة`);
    assert.ok(m.rules.achievements.length, `${m.name}: بدون ألقاب خاصة`);
  }
});
test('المنصة والألعاب تقرأ من الملف نفسه', () => {
  assert.strictEqual(platform.titles.dictionary, T.general);
  for (const id of Object.keys(T.games)) {
    const m = registry.get(id);
    assert.ok(m, `titles.config.js: ما فيه لعبة اسمها ${id}`);
    assert.strictEqual(m.rules.titles, T.games[id].general);
    assert.deepStrictEqual(m.rules.achievements, T.games[id].special, `${m.name}: لقب ناقص أو مكرر`);
  }
});
test('كل id عام معرف في القسم 1، وكل لقب كامل وأيقونته موجودة', () => {
  const ids = [...T.lobby, ...Object.values({ d: T.newGameGeneral, ...Object.fromEntries(mods.map((m) => [m.id, m.rules.titles])) }).flatMap((t) => [...t.round, ...t.game].map((x) => x.id))];
  for (const id of ids) assert.ok(T.general[id], `لقب عام غير معرف: ${id}`);
  for (const t of [...Object.values(T.general), ...mods.flatMap((m) => m.rules.achievements)]) {
    assert.ok(t.label && t.desc, `لقب ناقص: ${t.label || t.id}`);
    assert.ok(new RegExp(`^\\s*'?${t.icon}'?:`, 'm').test(icons), `${t.label}: ما فيه أيقونة اسمها ${t.icon}`);
  }
});
test('لعبة جديدة بدون قسم: تاخذ العامة وتحتفظ بألقابها الخاصة، واللقب الناقص يتجاهل', () => {
  const ok = { id: 'a', label: 'لقب', desc: 'شرح', icon: 'star', tone: 'pro', need: [{ stat: 'points', gte: 1 }] };
  const mod = { id: 'zz', name: 'جديدة', rules: { achievements: [ok, { id: 'b' }, ok] } };
  const w = console.warn; console.warn = () => {};
  try { registry.applyTitles(mod); } finally { console.warn = w; }
  assert.strictEqual(mod.rules.titles, T.newGameGeneral);
  assert.deepStrictEqual(mod.rules.achievements, [ok]);
});
console.log(`${process.exitCode ? '❌' : '✅'} الألقاب: ${n}/4`);
