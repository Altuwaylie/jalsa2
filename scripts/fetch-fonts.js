/**
 * scripts/fetch-fonts.js — ينزل الخطوط العربية إلى public/fonts للتشغيل دون إنترنت (مرة واحدة على جهاز له اتصال).
 *   npm run fonts
 * المصدر: حزم fontsource (ترخيص OFL) عبر jsDelivr. لا يكسر شيئا إن فشل: تبقى النسخ الاحتياطية في fonts.css.
 */
const https = require('https');
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'public', 'fonts');
fs.mkdirSync(OUT, { recursive: true });
const base = 'https://cdn.jsdelivr.net/fontsource/fonts';
const files = [
  ...[400, 500, 600, 700].map((w) => [`${base}/ibm-plex-sans-arabic@latest/arabic-${w}-normal.woff2`, `ibm-plex-sans-arabic-${w}.woff2`]),
  ...[400, 700].map((w) => [`${base}/noto-naskh-arabic@latest/arabic-${w}-normal.woff2`, `noto-naskh-arabic-${w}.woff2`]),
];
const get = (url, dest) => new Promise((res) => {
  https.get(url, (r) => {
    if (r.statusCode !== 200) { console.log('✗', r.statusCode, path.basename(dest)); r.resume(); return res(false); }
    r.pipe(fs.createWriteStream(dest)).on('finish', () => { console.log('✓', path.basename(dest)); res(true); });
  }).on('error', (e) => { console.log('✗', e.message, path.basename(dest)); res(false); });
});
(async () => { let ok = 0; for (const [u, f] of files) if (await get(u, path.join(OUT, f))) ok++; console.log(`\n${ok}/${files.length} خطوط نزلت إلى public/fonts`); })();
