/* node test/speed.test.js — الضغط والحفظ في المتصفح */
const assert = require('assert'), http = require('http');
const { server } = require('../server/index');
const get = (p, h = {}) => new Promise((r) => http.get({ port: server.address().port, path: p, headers: h }, (res) => { const b = []; res.on('data', (d) => b.push(d)); res.on('end', () => r({ s: res.statusCode, h: res.headers, b: Buffer.concat(b) })); }));
server.listen(0, async () => {
  try {
    const gz = { 'accept-encoding': 'gzip, br' };
    const page = await get('/play', gz), html = require('zlib').gunzipSync(page.b).toString(); assert.strictEqual(page.h['content-encoding'], 'gzip'); assert.ok(/no-cache/.test(page.h['cache-control']));
    const urls = [...html.matchAll(/"(\/(?:js|css)\/[^"]+\?v=[^"]+)"/g)].map((m) => m[1]); assert.ok(urls.length >= 7);
    const cfg = JSON.parse((await get('/api/cfg')).b); cfg.games.forEach((g) => { assert.ok(/\?v=/.test(g.client)); urls.push(g.client); });
    let raw = 0, sent = 0;
    for (const u of urls) { const a = await get(u, gz), b = await get(u); assert.strictEqual(a.s, 200, u); assert.ok(/immutable/.test(a.h['cache-control']), u); assert.ok(!b.h['content-encoding']); assert.ok(require('zlib').gunzipSync(a.b).equals(b.b)); raw += b.b.length; sent += a.b.length; }
    assert.ok(sent < raw * 0.4);
    const c = await get('/theme.css', gz); assert.strictEqual((await get('/theme.css', { ...gz, 'if-none-match': c.h.etag })).s, 304);
    assert.ok(/no-cache/.test((await get('/js/core.js?v=old')).h['cache-control']), 'رقم قديم ما ينحفظ'); assert.ok(/no-cache/.test((await get('/js/core.js')).h['cache-control']));
    for (const [p, s] of [['/js/none.js', 404], ['/js', 404], ['/games/ajla/ajla.bank.json', 403], ['/games/ajla/ajla.rules.js?v=1', 403], ['/../package.json', 404], ['/', 200], ['/img/icon.svg', 200]]) assert.strictEqual((await get(p)).s, s, p);
    console.log(`✅ السرعة: ${(raw / 1024).toFixed(0)}KB صارت ${(sent / 1024).toFixed(0)}KB`); process.exit(0);
  } catch (e) { console.error('❌ السرعة:', e); process.exit(1); }
});
