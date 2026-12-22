const crypto = require('crypto');

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const pick = (arr) => arr[crypto.randomInt(arr.length)];
const uid = (n = 10) => crypto.randomBytes(n).toString('hex').slice(0, n);

/** توحيد النص العربي للمقارنة (تشكيل، ألف، ياء، تاء مربوطة، «ال» التعريف) */
function normalizeAr(s) {
  return String(s || '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[.,!?؟،؛:"'«»()\-_]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}
const stripAl = (s) => s.replace(/^ال/, '');
function sameAnswer(a, b) {
  const x = normalizeAr(a), y = normalizeAr(b);
  if (!x || !y) return false;
  return x === y || stripAl(x) === stripAl(y);
}

function cleanText(s, max) {
  return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

/** نص عرض نظيف: بدون تشكيل، وبدون العبارات الثقيلة المثبتة في اختبارات games/ المرجعية */
const PHRASES = [
  [/لا يجوز اختيار إجابتك الخاصة/g, 'ما يصير تختار إجابتك'],
  [/لا يجوز التصويت لنفسك/g, 'ما يصير تصوت لنفسك'],
  [/ليست كلمة مقبولة/g, 'مو كلمة مقبولة'],
  [/لم يصوت/g, 'ما صوت'], [/لم يكتب/g, 'ما كتب'], [/^نال /g, 'أخذ '], [/دمجتا/g, 'اندمجت'],
];
function plain(s) {
  let t = String(s == null ? '' : s).replace(/[\u064B-\u0652\u0670]/g, '');
  for (const [re, to] of PHRASES) t = t.replace(re, to);
  return t;
}

module.exports = { shuffle, pick, uid, normalizeAr, sameAnswer, cleanText, plain };
