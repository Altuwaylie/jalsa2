/**
 * سجل الألعاب — يكتشف تلقائيا كل ملف games/<اسم>/<اسم>.game.js
 * إضافة لعبة جديدة = مجلد جديد داخل games/ يحقق «عقد وحدة اللعبة» (انظر games/GAME_CONTRACT.md).
 */
const fs = require('fs');
const path = require('path');
const { publicDefs } = require('./achievements');
const TITLES = require('../config/titles.config');

const GAMES_DIR = path.join(__dirname, '..', 'games');
const registry = new Map();

function validate(mod, file) {
  const err = (m) => { throw new Error(`[عقد اللعبة] ${file}: ${m}`); };
  if (!mod || typeof mod !== 'object') err('يجب أن يصدر الملف كائنا');
  for (const k of ['id', 'name', 'icon', 'tagline', 'clientScript']) if (!mod[k] || typeof mod[k] !== 'string') err(`الحقل «${k}» مطلوب (نص)`);
  if (typeof mod.createInstance !== 'function') err('الدالة createInstance(ctx) مطلوبة');
  const r = mod.rules;
  if (!r || typeof r !== 'object') err('الحقل rules مطلوب (ملف المعايير المستقل gameName.rules.js)');
  if (!Number.isInteger(r.rounds) || r.rounds < 1) err('rules.rounds يجب أن يكون عددا صحيحا موجبا');
  if (!Number.isInteger(r.minPlayers) || r.minPlayers < 1) err('rules.minPlayers مطلوب');
  if (!r.titles || !Array.isArray(r.titles.round) || !Array.isArray(r.titles.game)) err('rules.titles.round و rules.titles.game مصفوفتان مطلوبتان');
}

/** يربط ألقاب اللعبة من config/titles.config.js. لعبة ما لها قسم هناك: ألقابها من ملفها، والعامة الافتراضية لو ما عرفت شي */
function applyTitles(mod) {
  if (!mod || !mod.rules) return;
  const c = TITLES.games[mod.id];
  if (c && c.general) mod.rules.titles = c.general;
  else if (!mod.rules.titles) mod.rules.titles = TITLES.newGameGeneral;
  if (c && c.special) mod.rules.achievements = c.special;
  const seen = new Set();
  mod.rules.achievements = (mod.rules.achievements || []).filter((a) => {          // لقب ناقص ما يوقف الموقع: نتجاهله وننبه
    const bad = !a || !a.id ? 'بدون id' : seen.has(a.id) ? 'id مكرر' : !a.label || !a.desc ? 'ناقصه label أو desc' : !Array.isArray(a.need) || !a.need.length ? 'ناقصه need' : null;
    if (bad) console.warn(`[الألقاب] ${mod.name}: تجاهلنا لقب «${(a && (a.label || a.id)) || '؟'}» لأنه ${bad}`);
    else seen.add(a.id);
    return !bad;
  });
  if (!mod.rules.achievements.length) console.warn(`[الألقاب] ${mod.name}: ما لها ألقاب خاصة. ضفها في config/titles.config.js أو في ملف اللعبة`);
}

function load() {
  registry.clear();
  for (const d of fs.readdirSync(GAMES_DIR, { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    for (const f of fs.readdirSync(path.join(GAMES_DIR, d.name))) {
      if (!f.endsWith('.game.js')) continue;
      const file = path.join(GAMES_DIR, d.name, f);
      const mod = require(file);
      applyTitles(mod);
      validate(mod, `${d.name}/${f}`);
      mod.dir = d.name;
      registry.set(mod.id, mod);
    }
  }
  return registry;
}

function list() {
  return [...registry.values()].map((m) => ({
    id: m.id, name: m.name, icon: m.icon, tagline: m.tagline,
    minPlayers: m.rules.minPlayers, rounds: m.rules.rounds, needsTeams: !!m.needsTeams,
    client: `/games/${m.dir}/${m.clientScript}`,
  }));
}

/** قاموس الإنجازات العلني: 'gameId:id' → { label, desc, icon, tone, game } */
function achievements() {
  const out = {};
  for (const m of registry.values()) for (const a of publicDefs(m)) out[`${m.id}:${a.id}`] = { ...a, game: m.name };
  return out;
}

module.exports = { load, list, achievements, applyTitles, get: (id) => registry.get(id), validate };
