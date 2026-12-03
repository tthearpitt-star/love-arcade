// Reconnecting WebSocket for a room. The server is authoritative: actions are
// sent with a unique id (aid) and resolve when the server acks or rejects them.
const FATAL = new Set([4000, 4001, 4401, 4403, 4404, 4410]);

export class RoomSocket {
  constructor(roomId, handlers) {
    this.roomId = roomId;
    this.h = handlers;
    this.pending = new Map();
    this.retry = 0;
    this.stopped = false;
    this.status = 'connecting';
    this.onVisible = () => { if (document.visibilityState === 'visible' && this.status !== 'open' && !this.stopped) this.connect(true); };
    document.addEventListener('visibilitychange', this.onVisible);
    window.addEventListener('online', this.onVisible);
    this.connect();
  }

  setStatus(s) { if (this.status !== s) { this.status = s; this.h.onStatus?.(s); } }

  connect(now = false) {
    if (this.stopped) return;
    clearTimeout(this.retryTimer);
    if (this.ws && (this.ws.readyState === 0 || this.ws.readyState === 1)) { if (!now) return; try { this.ws.close(); } catch {} }
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${location.host}/ws?room=${encodeURIComponent(this.roomId)}`);
    this.ws = ws;
    this.setStatus(this.retry ? 'reconnecting' : 'connecting');
    ws.onopen = () => {
      this.retry = 0; this.setStatus('open');
      clearInterval(this.pingTimer);
      this.pingTimer = setInterval(() => this.send({ t: 'ping', ts: Date.now() }), 20_000);
    };
    ws.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'ack' || (m.t === 'error' && m.aid)) {
        const p = this.pending.get(m.aid);
        if (p) { clearTimeout(p.timer); this.pending.delete(m.aid); m.t === 'ack' ? p.resolve(m) : p.reject(Object.assign(new Error(m.message), { code: m.code })); }
        if (m.t === 'ack') return;
      }
      if (m.t === 'pong') { this.latency = Date.now() - m.ts; return; }
      if (m.t === 'denied') { this.stop(); this.h.onDenied?.(m); return; }
      this.h.onMessage?.(m);
    };
    ws.onclose = (e) => {
      clearInterval(this.pingTimer);
      if (this.ws !== ws) return;
      for (const [, p] of this.pending) { clearTimeout(p.timer); p.reject(Object.assign(new Error('Connection lost — retrying…'), { code: 'offline' })); }
      this.pending.clear();
      if (this.stopped) return this.setStatus('closed');
      if (FATAL.has(e.code)) { this.stop(); this.h.onDenied?.({ code: e.code, message: e.reason }); return; }
      this.retry++;
      this.setStatus('reconnecting');
      const delay = Math.min(8000, 400 * 2 ** Math.min(this.retry, 5)) * (0.75 + Math.random() * 0.5);
      this.retryTimer = setTimeout(() => this.connect(), delay);
    };
    ws.onerror = () => {};
  }

  send(msg) {
    if (this.ws?.readyState === 1) { this.ws.send(JSON.stringify(msg)); return true; }
    return false;
  }

  act(action) {
    const aid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    return new Promise((resolve, reject) => {
      if (!this.send({ t: 'action', aid, action })) return reject(Object.assign(new Error('Reconnecting… try again in a moment'), { code: 'offline' }));
      const timer = setTimeout(() => { this.pending.delete(aid); reject(Object.assign(new Error('The server took too long to answer'), { code: 'timeout' })); }, 8000);
      this.pending.set(aid, { resolve, reject, timer });
    });
  }

  stop() {
    this.stopped = true;
    clearTimeout(this.retryTimer); clearInterval(this.pingTimer);
    document.removeEventListener('visibilitychange', this.onVisible);
    window.removeEventListener('online', this.onVisible);
    try { this.ws?.close(1000); } catch {}
    this.setStatus('closed');
  }
}
