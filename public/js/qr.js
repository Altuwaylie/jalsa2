/* qr.js — مولد باركود QR داخلي بدون أي مكتبة خارجية (بايتات، تصحيح أخطاء M، إصدارات 1–10 = حتى 213 بايت).
   Jalsa.qr(text) يرجع عنصر SVG جاهز، و JalsaQR.matrix(text) يرجع المصفوفة (يستخدمها الاختبار في Node). */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.JalsaQR = api; if (root.Jalsa) root.Jalsa.qr = api.svg; }
})(typeof self !== 'undefined' ? self : this, function () {
  // [تصحيح لكل كتلة، عدد كتل المجموعة 1، بياناتها، عدد كتل المجموعة 2، بياناتها]
  const M = [null, [10, 1, 16, 0, 0], [16, 1, 28, 0, 0], [26, 1, 44, 0, 0], [18, 2, 32, 0, 0], [24, 2, 43, 0, 0], [16, 4, 27, 0, 0], [18, 4, 31, 0, 0], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44]];
  const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  const EXP = [], LOG = [];
  for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);

  function ecc(data, n) {
    let g = [1];
    for (let i = 0; i < n; i++) { const r = new Array(g.length + 1).fill(0); g.forEach((c, j) => { r[j] ^= c; r[j + 1] ^= mul(c, EXP[i]); }); g = r; }
    const rem = new Array(n).fill(0);
    for (const d of data) { const f = d ^ rem.shift(); rem.push(0); for (let i = 0; i < n; i++) rem[i] ^= mul(g[i + 1], f); }
    return rem;
  }

  function codewords(bytes) {
    let v = 1, spec, cap;
    for (; v <= 10; v++) { spec = M[v]; cap = spec[1] * spec[2] + spec[3] * spec[4]; if (bytes.length + (v > 9 ? 3 : 2) <= cap) break; }
    if (v > 10) throw new Error('النص أطول من سعة الباركود');
    const bits = [];
    const put = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1); };
    put(4, 4); put(bytes.length, v > 9 ? 16 : 8); bytes.forEach((b) => put(b, 8));
    for (let i = 0; i < 4 && bits.length < cap * 8; i++) bits.push(0);
    while (bits.length % 8) bits.push(0);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (let p = 0xec; data.length < cap; p ^= 0xfd) data.push(p);
    const blocks = [];
    let at = 0;
    for (const [n, len] of [[spec[1], spec[2]], [spec[3], spec[4]]]) for (let i = 0; i < n; i++) { const d = data.slice(at, at += len); blocks.push({ d, e: ecc(d, spec[0]) }); }
    const out = [];
    for (let i = 0; i < Math.max(spec[2], spec[4]); i++) blocks.forEach((b) => { if (i < b.d.length) out.push(b.d[i]); });
    for (let i = 0; i < spec[0]; i++) blocks.forEach((b) => out.push(b.e[i]));
    return { v, out };
  }

  const MASK = [(r, c) => (r + c) % 2, (r) => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2,
    (r, c) => ((r * c) % 2) + ((r * c) % 3), (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2];

  function build(v, words, mask) {
    const n = 17 + 4 * v;
    const m = Array.from({ length: n }, () => new Array(n).fill(null));      // null = خانة بيانات
    const finder = (r, c) => { for (let i = -1; i <= 7; i++) for (let j = -1; j <= 7; j++) { const y = r + i, x = c + j; if (y < 0 || x < 0 || y >= n || x >= n) continue; const d = Math.max(Math.abs(i - 3), Math.abs(j - 3)); m[y][x] = d !== 2 && d !== 4 ? 1 : 0; } };
    finder(0, 0); finder(0, n - 7); finder(n - 7, 0);
    for (const r of ALIGN[v]) for (const c of ALIGN[v]) { if (m[r][c] !== null) continue; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) m[r + i][c + j] = Math.max(Math.abs(i), Math.abs(j)) !== 1 ? 1 : 0; }
    for (let i = 8; i < n - 8; i++) { m[6][i] = m[i][6] = i % 2 ? 0 : 1; }
    // معلومات الصيغة (المستوى M = 00)
    let f = mask << 10;
    for (let i = 14; i >= 10; i--) if ((f >> i) & 1) f ^= 0x537 << (i - 10);
    f = ((mask << 10) | f) ^ 0x5412;
    for (let i = 0; i < 15; i++) {
      const b = (f >> i) & 1;
      if (i < 6) m[i][8] = b; else if (i < 8) m[i + 1][8] = b; else m[n - 15 + i][8] = b;
      if (i < 8) m[8][n - 1 - i] = b; else if (i === 8) m[8][7] = b; else m[8][14 - i] = b;
    }
    m[n - 8][8] = 1;
    if (v >= 7) {
      let g = v << 12;
      for (let i = 17; i >= 12; i--) if ((g >> i) & 1) g ^= 0x1f25 << (i - 12);
      g |= v << 12;
      for (let i = 0; i < 18; i++) { const b = (g >> i) & 1, a = Math.floor(i / 3), z = n - 11 + (i % 3); m[a][z] = b; m[z][a] = b; }
    }
    // تعبئة البيانات بشكل متعرج من اليمين
    let k = 0, up = true;
    for (let c = n - 1; c > 0; c -= 2) {
      if (c === 6) c--;
      for (let s = 0; s < n; s++) {
        const r = up ? n - 1 - s : s;
        for (const x of [c, c - 1]) {
          if (m[r][x] !== null) continue;
          const b = k < words.length * 8 ? (words[k >> 3] >> (7 - (k & 7))) & 1 : 0;
          k++;
          m[r][x] = b ^ (MASK[mask](r, x) === 0 ? 1 : 0);
        }
      }
      up = !up;
    }
    return m;
  }

  function penalty(m) {
    const n = m.length;
    let p = 0, dark = 0;
    const col = (c) => m.map((r) => r[c]);
    for (const line of [...m, ...m.map((_, i) => col(i))]) {
      let run = 1;
      for (let i = 1; i <= n; i++) { if (i < n && line[i] === line[i - 1]) run++; else { if (run >= 5) p += run - 2; run = 1; } }
      const s = line.join('');
      for (let i = 0; i + 11 <= n; i++) { const t = s.slice(i, i + 11); if (t === '10111010000' || t === '00001011101') p += 40; }
    }
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { dark += m[r][c]; if (r && c && m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) p += 3; }
    return p + Math.floor(Math.abs((dark * 100) / (n * n) - 50) / 5) * 10;
  }

  function matrix(text) {
    const { v, out } = codewords([...new TextEncoder().encode(text)]);
    let best = null, score = Infinity;
    for (let k = 0; k < 8; k++) { const m = build(v, out, k), s = penalty(m); if (s < score) { score = s; best = m; } }
    return best;
  }

  /** SVG أسود على أبيض مع هامش هادي (4 خانات) عشان تقراه كل الكاميرات */
  function svg(text, label) {
    const m = matrix(text), n = m.length + 8, NS = 'http://www.w3.org/2000/svg';
    let d = '';
    m.forEach((row, r) => { for (let c = 0; c < row.length; c++) { if (!row[c]) continue; let w = 1; while (row[c + w]) w++; d += `M${c + 4} ${r + 4}h${w}v1h-${w}z`; c += w; } });
    const el = document.createElementNS(NS, 'svg');
    el.setAttribute('viewBox', `0 0 ${n} ${n}`); el.setAttribute('class', 'qr'); el.setAttribute('role', 'img');
    el.setAttribute('aria-label', label || 'باركود الانضمام'); el.setAttribute('shape-rendering', 'crispEdges');
    const bg = document.createElementNS(NS, 'rect'); bg.setAttribute('width', n); bg.setAttribute('height', n); bg.setAttribute('fill', '#fff');
    const path = document.createElementNS(NS, 'path'); path.setAttribute('d', d); path.setAttribute('fill', '#000');
    el.append(bg, path);
    return el;
  }
  return { matrix, svg };
});
