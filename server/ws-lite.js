/**
 * ws-lite — خادم WebSocket خفيف (RFC 6455) بدون أي اعتماديات خارجية.
 * يدعم: النص، التجزئة (fragmentation)، ping/pong، الإغلاق، وحد أقصى لحجم الرسالة.
 * إن رغبت لاحقا باستبداله بـ Socket.io فالتغيير محصور في server/index.js (دالة onConnection).
 */
const crypto = require('crypto');
const EventEmitter = require('events');

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX_PAYLOAD = 64 * 1024;

class WSConn extends EventEmitter {
  constructor(socket) {
    super();
    this.socket = socket;
    this.buf = Buffer.alloc(0);
    this.frag = null;
    this.fragOp = 0;
    this.alive = true;
    this.lastSeen = Date.now();
    this.meta = {};
    socket.on('data', (c) => this._onData(c));
    socket.on('close', () => this._closed());
    socket.on('error', () => this._closed());
  }
  _closed() {
    if (!this.alive) return;
    this.alive = false;
    this.emit('close');
  }
  _onData(chunk) {
    this.lastSeen = Date.now();
    this.buf = Buffer.concat([this.buf, chunk]);
    while (this._parse()) { /* استهلاك الإطارات */ }
  }
  _parse() {
    const b = this.buf;
    if (b.length < 2) return false;
    const fin = !!(b[0] & 0x80);
    const op = b[0] & 0x0f;
    const masked = !!(b[1] & 0x80);
    let len = b[1] & 0x7f;
    let off = 2;
    if (len === 126) {
      if (b.length < 4) return false;
      len = b.readUInt16BE(2); off = 4;
    } else if (len === 127) {
      if (b.length < 10) return false;
      if (b.readUInt32BE(2) !== 0) { this.close(1009); return false; }
      len = b.readUInt32BE(6); off = 10;
    }
    if (len > MAX_PAYLOAD) { this.close(1009); return false; }
    let mask = null;
    if (masked) {
      if (b.length < off + 4) return false;
      mask = b.subarray(off, off + 4); off += 4;
    }
    if (b.length < off + len) return false;
    const payload = Buffer.from(b.subarray(off, off + len));
    if (mask) for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3];
    this.buf = b.subarray(off + len);

    if (op === 0x8) { this.close(1000); return false; }
    if (op === 0x9) { this._write(0xA, payload); return true; }
    if (op === 0xA) return true;
    if (op === 0x1 || op === 0x2) {
      if (fin) this._deliver(op, payload);
      else { this.frag = [payload]; this.fragOp = op; }
    } else if (op === 0x0 && this.frag) {
      this.frag.push(payload);
      const total = this.frag.reduce((n, p) => n + p.length, 0);
      if (total > MAX_PAYLOAD) { this.close(1009); return false; }
      if (fin) { const full = Buffer.concat(this.frag); this.frag = null; this._deliver(this.fragOp, full); }
    }
    return true;
  }
  _deliver(op, payload) {
    if (op === 0x1) this.emit('message', payload.toString('utf8'));
  }
  _write(op, payload) {
    if (!this.alive || this.socket.destroyed) return;
    const len = payload.length;
    let header;
    if (len < 126) { header = Buffer.alloc(2); header[1] = len; }
    else if (len < 65536) { header = Buffer.alloc(4); header[1] = 126; header.writeUInt16BE(len, 2); }
    else { header = Buffer.alloc(10); header[1] = 127; header.writeUInt32BE(0, 2); header.writeUInt32BE(len, 6); }
    header[0] = 0x80 | op;
    try { this.socket.write(Buffer.concat([header, payload])); } catch (e) { /* ignore */ }
  }
  send(str) { this._write(0x1, Buffer.from(str, 'utf8')); }
  ping() { this._write(0x9, Buffer.alloc(0)); }
  close(code = 1000) {
    if (!this.alive) return;
    const p = Buffer.alloc(2); p.writeUInt16BE(code, 0);
    this._write(0x8, p);
    this.alive = false;
    try { this.socket.end(); } catch (e) { /* ignore */ }
    setTimeout(() => { try { this.socket.destroy(); } catch (e) {} }, 500);
    this.emit('close');
  }
}

function attach(server, onConnection) {
  const conns = new Set();
  // نبض دوري: ping + إسقاط الاتصالات الميتة
  setInterval(() => {
    for (const c of conns) {
      if (!c.alive || Date.now() - c.lastSeen > 70000) { c.close(1001); conns.delete(c); }
      else c.ping();
    }
  }, 20000).unref();

  server.on('upgrade', (req, socket) => {
    const key = req.headers['sec-websocket-key'];
    if (String(req.headers.upgrade || '').toLowerCase() !== 'websocket' || !key) { socket.destroy(); return; }
    const accept = crypto.createHash('sha1').update(key + GUID).digest('base64');
    socket.write(
      'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n' +
      'Sec-WebSocket-Accept: ' + accept + '\r\n\r\n'
    );
    socket.setNoDelay(true);
    const c = new WSConn(socket);
    conns.add(c);
    c.on('close', () => conns.delete(c));
    onConnection(c, req);
  });
}

module.exports = { attach, WSConn };
