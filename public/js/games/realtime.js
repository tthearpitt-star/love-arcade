// Renderers for real-time & drawing games: Pong, Snake Battle, Whack-a-Mole,
// Tap Challenge, Draw and Guess, Finish My Drawing, Describe and Draw.
import { h, put, sender, banner, nameOf, partnerName, waiting, nextButton, scoreLine, timerBar, avatarEl } from './common.js';

const P_COLORS = ['#F39BBE', '#7DC1EF'];
const P_DARK = ['#C84F80', '#3A7FB5'];
const changed = () => { let last = ''; return (key) => { if (key === last) return false; last = key; return true; }; };
const fire = (ctx, action) => ctx.act(action).catch(() => {});

// ======================= Pong =======================
export const pongUI = () => (ctx) => {
  const top = banner();
  const canvas = h('canvas.rt-canvas', { 'aria-label': 'Pong court. Drag or use arrow keys to move your paddle.', tabindex: '0' });
  const g = canvas.getContext('2d');
  let v = null, raf = 0, target = 50, sentTarget = null, myX = 50, oppX = 50, lastSend = 0, lastFrame = performance.now(), sized = false;
  const flip = ctx.meIdx === 1;
  function size() { const r = canvas.getBoundingClientRect(); if (!r.width) return; const dpr = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr); sized = true; }
  const toX = (clientX) => { const r = canvas.getBoundingClientRect(); return ((clientX - r.left) / r.width) * (v?.w || 100); };
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); target = toX(e.clientX); });
  canvas.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'mouse') target = toX(e.clientX); });
  canvas.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') { target -= 8; e.preventDefault(); } if (e.key === 'ArrowRight') { target += 8; e.preventDefault(); } });
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!v) return;
    const dt = Math.min(0.05, (now - lastFrame) / 1000); lastFrame = now;
    target = Math.max(v.pw, Math.min(v.w - v.pw, target));
    if (now - lastSend > 66 && Math.abs(target - (sentTarget ?? -99)) > 0.4) { sentTarget = target; lastSend = now; fire(ctx, { type: 'paddle', x: Math.round(target * 10) / 10 }); }
    const step = 190 * dt; const d = target - myX; myX += Math.abs(d) <= step ? d : Math.sign(d) * step;
    oppX += (v.paddles[1 - ctx.meIdx] - oppX) * Math.min(1, dt * 14);
    if (!sized) size();
    const W = canvas.width, H = canvas.height, sx = W / v.w, sy = H / v.h;
    const Y = (y) => (flip ? v.h - y : y) * sy;
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#FFF8F1'; g.fillRect(0, 0, W, H);
    g.setLineDash([8 * sx, 8 * sx]); g.strokeStyle = 'rgba(101,69,111,.2)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke(); g.setLineDash([]);
    const paddle = (x, py, color) => { g.fillStyle = color; const w = v.pw * 2 * sx, hgt = 3 * sy; g.beginPath(); g.roundRect((x - v.pw) * sx, Y(py) - hgt / 2, w, hgt, hgt / 2); g.fill(); };
    paddle(myX, v.py[ctx.meIdx], P_COLORS[ctx.meIdx]);
    paddle(oppX, v.py[1 - ctx.meIdx], P_COLORS[1 - ctx.meIdx]);
    let bx = v.ball.x, by = v.ball.y;
    if (v.phase === 'play') {
      const age = Math.max(0, Math.min(0.12, (ctx.serverNow() - v.t) / 1000));
      bx += v.ball.vx * age; by += v.ball.vy * age;
      if (bx < v.r) bx = 2 * v.r - bx; if (bx > v.w - v.r) bx = 2 * (v.w - v.r) - bx;
    }
    g.fillStyle = '#65456F'; g.beginPath(); g.arc(bx * sx, Y(by), v.r * sx, 0, Math.PI * 2); g.fill();
    g.font = `800 ${Math.round(14 * sx)}px Fredoka, sans-serif`; g.textAlign = 'center'; g.fillStyle = 'rgba(101,69,111,.35)';
    g.fillText(String(v.scores[1 - ctx.meIdx]), W / 2, H / 2 - 10 * sx); g.fillText(String(v.scores[ctx.meIdx]), W / 2, H / 2 + 22 * sx);
    if (v.phase === 'serve') { g.fillStyle = '#65456F'; g.font = `800 ${Math.round(7 * sx)}px Fredoka, sans-serif`; g.fillText('Get ready…', W / 2, H / 2 + 40 * sx); }
  }
  raf = requestAnimationFrame(frame);
  const onResize = () => size();
  addEventListener('resize', onResize);
  let lastScore = '';
  return {
    el: h('div', top.el, h('div', { style: { width: 'min(100%, 340px)', margin: '0 auto' } }, canvas), h('p.tiny.muted.center', { style: { fontWeight: 700, marginTop: '8px' } }, 'Drag anywhere on the court to move your paddle (bottom). Arrow keys work too.')),
    update(m) {
      v = m.view; if (!sized) size();
      const sc = v.scores.join();
      if (lastScore && sc !== lastScore) { ctx.sfx.win(); ctx.haptic(30); }
      lastScore = sc;
      top.set(v.done ? 'Game over!' : `First to ${v.target} · You ${v.scores[ctx.meIdx]} – ${v.scores[1 - ctx.meIdx]} ${partnerName(ctx)}`, true);
    },
    destroy() { cancelAnimationFrame(raf); removeEventListener('resize', onResize); },
  };
};

// ======================= Snake Battle =======================
export const snakeUI = () => (ctx) => {
  const top = banner();
  const canvas = h('canvas.rt-canvas.square', { 'aria-label': 'Snake arena. Swipe, use arrow keys or the buttons to steer.', tabindex: '0' });
  const g = canvas.getContext('2d');
  const send = (d) => { ctx.haptic(6); fire(ctx, { type: 'dir', d }); };
  const pad = h('div.dpad', ...[['up', '▲'], ['left', '◀'], ['right', '▶'], ['down', '▼']].map(([d, s]) => h('button', { class: `d-${d}`, 'aria-label': d, onpointerdown: (e) => { e.preventDefault(); send(d); } }, s)));
  let sx0 = 0, sy0 = 0;
  canvas.addEventListener('touchstart', (e) => { sx0 = e.touches[0].clientX; sy0 = e.touches[0].clientY; }, { passive: true });
  canvas.addEventListener('touchmove', (e) => { e.preventDefault(); }, { passive: false });
  canvas.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - sx0, dy = e.changedTouches[0].clientY - sy0; if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return; send(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'); });
  const keys = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
  const onKey = (e) => { if (keys[e.key] && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') { e.preventDefault(); send(keys[e.key]); } };
  addEventListener('keydown', onKey);
  const status = h('p.center', { style: { fontWeight: 800, minHeight: '1.5em', margin: '8px 0 0' } });
  function draw(v) {
    const r = canvas.getBoundingClientRect(); const dpr = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(r.width * dpr)) { canvas.width = Math.round(r.width * dpr); canvas.height = canvas.width; }
    const W = canvas.width, c = W / v.n;
    g.fillStyle = '#FFF8F1'; g.fillRect(0, 0, W, W);
    g.fillStyle = 'rgba(201,185,245,.18)'; for (let y = 0; y < v.n; y++) for (let x = (y % 2); x < v.n; x += 2) g.fillRect(x * c, y * c, c, c);
    g.font = `${Math.floor(c * 0.85)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [x, y] of v.food) g.fillText('🍓', x * c + c / 2, y * c + c / 2 + 1);
    v.snakes.forEach((sn, i) => {
      sn.body.forEach(([x, y], k) => {
        if (x < 0 || y < 0 || x >= v.n || y >= v.n) return;
        g.fillStyle = k === 0 ? P_DARK[i] : P_COLORS[i]; g.globalAlpha = sn.alive ? 1 : 0.35;
        g.beginPath(); g.roundRect(x * c + 1, y * c + 1, c - 2, c - 2, c * 0.3); g.fill();
      });
      g.globalAlpha = 1;
    });
  }
  let lastPhase = '';
  return {
    el: h('div', top.el, h('div', { style: { width: 'min(100%, 380px)', margin: '0 auto' } }, canvas), status, pad),
    update(m) {
      const v = m.view; draw(v);
      top.set(v.done ? 'Game over!' : `Round ${v.round} · You ${v.wins[ctx.meIdx]} – ${v.wins[1 - ctx.meIdx]} ${partnerName(ctx)} · first to 2`, v.phase === 'play');
      if (v.phase !== lastPhase) {
        if (v.phase === 'result') { (v.roundWinner === ctx.meIdx ? ctx.sfx.win : ctx.sfx.lose)(); ctx.haptic(40); }
        if (v.phase === 'play') ctx.sfx.go();
        lastPhase = v.phase;
      }
      status.textContent = v.phase === 'ready' ? `Get ready… you're ${ctx.meIdx === 0 ? 'pink (left)' : 'blue (right)'}` : v.phase === 'result' ? (v.roundWinner === null ? 'Both crashed — no point!' : v.roundWinner === ctx.meIdx ? 'You win the round! 🐍' : `${partnerName(ctx)} wins the round`) : `Length: you ${v.lengths[ctx.meIdx]} · ${partnerName(ctx)} ${v.lengths[1 - ctx.meIdx]}`;
    },
    destroy() { removeEventListener('keydown', onKey); },
  };
};

// ======================= Whack-a-Mole =======================
export const whackUI = () => (ctx) => {
  const top = banner(); const timer = timerBar(ctx); const scores = h('div');
  const holes = Array.from({ length: 9 }, (_, i) => h('button.hole', { 'aria-label': `Hole ${i + 1}`, onpointerdown: (e) => { e.preventDefault(); ctx.act({ type: 'whack', hole: i }).then(() => { ctx.sfx.win(); ctx.haptic(15); }).catch((err) => { if (err.code === 'wrong') ctx.sfx.wrong(); }); } }));
  const ICON = { mole: '🐹', gold: '🌟', bomb: '💣' };
  return {
    el: h('div', top.el, timer.el, scores, h('div.holes', holes), h('p.tiny.muted.center', { style: { fontWeight: 700, marginTop: '10px' } }, '🐹 +1 · 🌟 +3 · 💣 −2 — tap fast!')),
    update(m) {
      const v = m.view; timer.set(v.done ? null : v.deadline, v.gameMs);
      top.set(v.done ? 'Time\'s up!' : 'Whack the moles before your partner!', !v.done);
      put(scores, scoreLine(ctx, v.scores));
      v.holes.forEach((hl, i) => {
        const b = holes[i];
        b.className = `hole${hl ? ' up' : ''}`;
        put(b, hl ? h('span', { style: hl.by !== null ? { filter: 'grayscale(.3)' } : {} }, hl.by !== null ? '💥' : ICON[hl.kind]) : '');
        b.style.boxShadow = hl?.by != null ? `inset 0 0 0 4px ${P_COLORS[hl.by]}` : '';
      });
    },
    destroy() { timer.destroy(); },
  };
};

// ======================= Tap Challenge =======================
export const tapUI = () => (ctx) => {
  const top = banner(); const timer = timerBar(ctx);
  const big = h('span'); const small = h('small');
  const pad = h('button.rr-pad.wait', { 'aria-label': 'Tap pad' }, big, small);
  let pending = 0, mine = 0, v = null, round = -1, flushT = 0;
  const flush = () => { if (pending) { const n = pending; pending = 0; fire(ctx, { type: 'taps', n }); } };
  const iv = setInterval(flush, 200);
  pad.addEventListener('pointerdown', (e) => { e.preventDefault(); if (v?.phase !== 'go') return; pending++; mine++; ctx.haptic(5); if (mine % 5 === 0) ctx.sfx.tick(); draw(); });
  function draw() {
    if (!v) return;
    const partner = v.counts[1 - ctx.meIdx];
    if (v.phase === 'go') { pad.className = 'rr-pad go'; big.textContent = `${Math.max(mine, v.counts[ctx.meIdx])}`; small.textContent = `TAP TAP TAP! · ${partnerName(ctx)}: ${partner}`; }
  }
  return {
    el: h('div', top.el, timer.el, pad, h('p.tiny.muted.center', { style: { fontWeight: 700, marginTop: '10px' } }, 'Tap as fast as you can for 7 seconds. Best of 3!')),
    update(m) {
      v = m.view;
      if (v.round !== round) { round = v.round; mine = 0; pending = 0; }
      timer.set(v.phase === 'go' ? v.deadline : null, v.tapMs);
      top.set(v.done ? 'Game over!' : `Round ${v.round} · You ${v.wins[ctx.meIdx]} – ${v.wins[1 - ctx.meIdx]} ${partnerName(ctx)}`, v.phase === 'go');
      if (v.phase === 'pre') { pad.className = 'rr-pad wait'; big.textContent = 'Get ready…'; small.textContent = 'Start tapping when it turns green'; clearTimeout(flushT); flushT = setTimeout(() => ctx.sfx.go(), Math.max(0, v.goAt - ctx.serverNow())); }
      else if (v.phase === 'go') draw();
      else if (v.phase === 'result' || v.phase === 'done') {
        const r = v.results[v.results.length - 1];
        pad.className = 'rr-pad result'; big.textContent = r.winner === null ? 'Tie! 🤝' : r.winner === ctx.meIdx ? 'You win! ⚡' : `${partnerName(ctx)} wins`;
        small.textContent = `You ${r.counts[ctx.meIdx]} taps · ${partnerName(ctx)} ${r.counts[1 - ctx.meIdx]} taps`;
      } else if (v.phase === 'paused') { pad.className = 'rr-pad paused'; big.textContent = 'Paused'; small.textContent = 'Waiting for both players'; }
    },
    destroy() { clearInterval(iv); clearTimeout(flushT); flush(); },
  };
};

// ======================= Shared drawing canvas =======================
const INKS = ['#353044', '#F39BBE', '#7DC1EF', '#7FD6BB', '#FFCB73', '#AE98EE', '#E5484D', '#FFFFFF'];
function drawBoard(ctx) {
  const canvas = h('canvas.draw-canvas', { width: 1000, height: 1000, 'aria-label': 'Drawing canvas' });
  const g = canvas.getContext('2d');
  const strokes = new Map();
  let color = INKS[0], width = 6, enabled = false, cur = null, buf = [], seq = 0;
  const paint = (st) => {
    if (!st.pts.length) return;
    g.strokeStyle = st.color; g.fillStyle = st.color; g.lineWidth = st.w * 2.2; g.lineCap = 'round'; g.lineJoin = 'round';
    if (st.pts.length === 1) { g.beginPath(); g.arc(st.pts[0][0], st.pts[0][1], st.w * 1.1, 0, Math.PI * 2); g.fill(); return; }
    g.beginPath(); g.moveTo(st.pts[0][0], st.pts[0][1]); for (const p of st.pts.slice(1)) g.lineTo(p[0], p[1]); g.stroke();
  };
  const redraw = () => { g.fillStyle = '#fff'; g.fillRect(0, 0, 1000, 1000); for (const st of strokes.values()) paint(st); };
  redraw();
  const pos = (e) => { const r = canvas.getBoundingClientRect(); return [Math.max(0, Math.min(1000, Math.round(((e.clientX - r.left) / r.width) * 1000))), Math.max(0, Math.min(1000, Math.round(((e.clientY - r.top) / r.height) * 1000)))]; };
  const flush = () => { if (cur && buf.length) { const pts = buf.splice(0, 64); fire(ctx, { type: 'stroke', id: cur.id, pts, color: cur.color, w: cur.w }); if (buf.length) flush(); } };
  const iv = setInterval(flush, 70);
  canvas.addEventListener('pointerdown', (e) => {
    if (!enabled) return; e.preventDefault(); canvas.setPointerCapture(e.pointerId);
    cur = { id: `s${Date.now().toString(36)}${++seq}`, color, w: width, pts: [pos(e)] }; buf = [cur.pts[0]];
    strokes.set(`${ctx.meIdx}:${cur.id}`, cur); paint(cur);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!enabled || !cur) return;
    const p = pos(e); const last = cur.pts[cur.pts.length - 1];
    if (Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) < 4) return;
    g.strokeStyle = cur.color; g.lineWidth = cur.w * 2.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(last[0], last[1]); g.lineTo(p[0], p[1]); g.stroke();
    cur.pts.push(p); buf.push(p);
  });
  const end = () => { flush(); cur = null; };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  const tools = h('div.draw-tools',
    ...INKS.map((c) => h('button.ink', { style: { background: c }, 'aria-label': `Colour ${c}`, onclick: (e) => { color = c; tools.querySelectorAll('.ink').forEach((b) => b.classList.toggle('on', b === e.currentTarget)); } })),
    h('div.seg', [3, 6, 12, 24].map((w) => h('button', { 'aria-pressed': String(w === width), 'aria-label': `Brush ${w}`, onclick: (e) => { width = w; e.currentTarget.parentElement.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); } }, h('i', { style: { display: 'inline-block', width: `${Math.max(4, w / 1.5)}px`, height: `${Math.max(4, w / 1.5)}px`, borderRadius: '50%', background: 'currentColor' } })))),
    h('button.btn.btn-sm', { onclick: () => fire(ctx, { type: 'undo' }) }, '↩️'), h('button.btn.btn-sm', { onclick: () => fire(ctx, { type: 'clear' }) }, '🗑️'));
  tools.querySelector('.ink').classList.add('on');
  return {
    el: h('div', h('div.draw-wrap', canvas), tools),
    setEnabled(on) { enabled = on; tools.hidden = !on; canvas.style.cursor = on ? 'crosshair' : 'default'; canvas.classList.toggle('live', on); },
    setStrokes(list) { const mineInFlight = cur ? strokes.get(`${ctx.meIdx}:${cur.id}`) : null; strokes.clear(); for (const s of list) strokes.set(`${s.by}:${s.id}`, { ...s, pts: s.pts.slice() }); if (mineInFlight && !strokes.has(`${ctx.meIdx}:${mineInFlight.id}`)) strokes.set(`${ctx.meIdx}:${mineInFlight.id}`, mineInFlight); redraw(); },
    stream(ev) {
      if (ev.kind !== 'stroke' || ev.by === ctx.meIdx) return;
      const key = `${ev.by}:${ev.id}`; let st = strokes.get(key);
      if (!st) { st = { id: ev.id, by: ev.by, color: ev.color, w: ev.w, pts: [] }; strokes.set(key, st); }
      const prev = st.pts[st.pts.length - 1]; st.pts.push(...ev.pts);
      paint({ ...st, pts: prev ? [prev, ...ev.pts] : ev.pts });
    },
    destroy() { clearInterval(iv); flush(); },
  };
}

// Simple SVG for Describe and Draw scenes
function sceneSvg(scene, colors) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 300 300'); svg.setAttribute('class', 'scene'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Secret picture');
  const add = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); svg.append(e); };
  add('rect', { x: 0, y: 0, width: 300, height: 300, fill: '#fff' });
  for (const sh of scene) {
    const cx = 50 + sh.x * 100, cy = 50 + sh.y * 100, r = sh.size === 'big' ? 40 : 22, fill = colors[sh.color];
    if (sh.type === 'circle') add('circle', { cx, cy, r, fill });
    if (sh.type === 'square') add('rect', { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r, rx: 4, fill });
    if (sh.type === 'triangle') add('polygon', { points: `${cx},${cy - r} ${cx + r},${cy + r} ${cx - r},${cy + r}`, fill });
    if (sh.type === 'star') add('path', { d: Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + (k * Math.PI) / 5; const rr = k % 2 ? r * 0.45 : r; return `${k ? 'L' : 'M'}${cx + rr * Math.cos(a)},${cy + rr * Math.sin(a)}`; }).join('') + 'Z', fill });
    if (sh.type === 'heart') add('path', { d: `M${cx},${cy + r * 0.9} C${cx - r * 1.3},${cy} ${cx - r * 0.7},${cy - r} ${cx},${cy - r * 0.35} C${cx + r * 0.7},${cy - r} ${cx + r * 1.3},${cy} ${cx},${cy + r * 0.9}Z`, fill });
  }
  return svg;
}

// ======================= Draw and Guess =======================
export const drawGuessUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const timer = timerBar(ctx); const board = drawBoard(ctx); const head = h('div'); const after = h('div');
  const input = h('input.input', { placeholder: 'Your guess…', maxlength: '40', autocomplete: 'off', 'aria-label': 'Your guess' });
  const form = h('form.guess-form', { onsubmit: async (e) => { e.preventDefault(); if (!input.value.trim()) return; const ok = await act({ type: 'guess', text: input.value }); if (ok) input.value = ''; } }, input, h('button.btn.btn-dark', { type: 'submit' }, 'Guess'));
  const fresh = changed(); let wasReveal = false;
  return {
    el: h('div', top.el, timer.el, head, board.el, form, after),
    stream: (ev) => board.stream(ev),
    update(m) {
      const v = m.view;
      timer.set(v.phase === 'draw' ? v.deadline : null, v.drawMs);
      board.setEnabled(v.canDraw);
      form.hidden = v.youDraw || v.phase !== 'draw';
      const key = JSON.stringify([v.round, v.phase, v.hint, v.log.length, v.waitingNext, v.done, v.strokes.length, v.strokes.reduce((n, s) => n + s.pts.length, 0)]);
      if (!fresh(key)) return;
      board.setStrokes(v.strokes);
      if (v.phase === 'reveal' && !wasReveal) (v.points ? ctx.sfx.win : ctx.sfx.lose)();
      wasReveal = v.phase === 'reveal';
      top.set(v.done ? `Team score: ${v.team} ⭐` : `Round ${v.round}/${v.rounds} · ${v.youDraw ? 'You draw' : 'You guess'} · Team ⭐ ${v.team}`, (v.youDraw && v.phase !== 'reveal') || (!v.youDraw && v.phase === 'draw'));
      if (v.phase === 'choose') {
        put(head, v.youDraw ? h('div.center', h('h3', 'Pick a word to draw'), h('div.row.wrap', { style: { justifyContent: 'center' } }, v.options.map((w, i) => h('button.btn.btn-primary', { onclick: () => act({ type: 'choose', i }) }, w))))
          : waiting(`${partnerName(ctx)} is choosing a word`));
      } else if (v.phase === 'draw') put(head, h('div.center', { style: { fontWeight: 800, margin: '4px 0 8px', fontSize: '1.15rem', letterSpacing: v.youDraw ? 'normal' : '.3em' } }, v.youDraw ? `✏️ Draw: ${v.word}` : v.hint));
      else put(head);
      put(after,
        v.log.length ? h('div.chain', v.log.map((l) => h('span.pill', { class: l.ok ? 'pill-mint' : 'pill-soon' }, `${l.ok ? '✓ ' : ''}${l.text}`))) : null,
        v.phase === 'reveal' ? h('div', h('div.answer-banner', `${v.points ? `Got it! +${v.points} ⭐` : 'Time\'s up!'} The word was “${v.word}”`), nextButton(act, v)) : null);
    },
    destroy() { timer.destroy(); board.destroy(); },
  };
};

// ======================= Finish My Drawing =======================
export const finishUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const timer = timerBar(ctx); const board = drawBoard(ctx); const head = h('div'); const after = h('div'); const fresh = changed();
  return {
    el: h('div', top.el, timer.el, head, board.el, after),
    stream: (ev) => board.stream(ev),
    update(m) {
      const v = m.view;
      timer.set(v.phase === 'draw1' || v.phase === 'draw2' ? v.deadline : null, v.halfMs);
      board.setEnabled(v.canDraw);
      const key = JSON.stringify([v.round, v.phase, v.myRating, v.partnerRated, v.waitingNext, v.done, v.strokes.length, v.strokes.reduce((n, s) => n + s.pts.length, 0)]);
      if (!fresh(key)) return;
      board.setStrokes(v.strokes);
      const starterName = nameOf(ctx, v.starter);
      top.set(v.done ? `Gallery complete — ${v.stars} ⭐` : `Round ${v.round}/${v.rounds} · ${v.phase === 'draw1' ? `${v.youStart ? 'You start' : `${starterName} starts`}` : v.phase === 'draw2' ? `${v.youStart ? `${partnerName(ctx)} finishes` : 'You finish it!'}` : 'Rate it!'}`, v.canDraw || (v.phase === 'rate' && !v.myRating));
      if (v.phase === 'draw1') put(head, h('p.center', { style: { fontWeight: 800 } }, v.youStart ? `✏️ Start drawing: “${v.prompt}” (only half!)` : `${partnerName(ctx)} is starting a secret doodle… watch!`), v.canDraw ? h('div.center', h('button.btn.btn-sm.btn-dark', { onclick: () => act({ type: 'done' }) }, 'Hand it over →')) : null);
      else if (v.phase === 'draw2') put(head, h('p.center', { style: { fontWeight: 800 } }, v.youStart ? `${partnerName(ctx)} is finishing your drawing… no hints! 🤐` : '✏️ Finish the drawing — what could it be?'), v.canDraw ? h('div.center', h('button.btn.btn-sm.btn-dark', { onclick: () => act({ type: 'done' }) }, 'Done ✓')) : null);
      else put(head, v.prompt ? h('div.answer-banner', `It was: “${v.prompt}”`) : null);
      put(after,
        v.phase === 'rate' ? (v.myRating ? waiting(v.partnerRated ? 'Revealing' : `Waiting for ${partnerName(ctx)}'s stars`) : h('div.center', h('p', { style: { fontWeight: 800 } }, 'How did your masterpiece turn out?'), h('div.row', { style: { justifyContent: 'center' } }, [1, 2, 3].map((n) => h('button.btn', { onclick: () => { ctx.sfx.tap(); act({ type: 'rate', stars: n }); } }, '⭐'.repeat(n)))))) : null,
        v.phase === 'reveal' ? h('div', h('p.center', { style: { fontWeight: 800 } }, `Masterpiece rating: ${v.gallery.at(-1)?.stars} ⭐`), nextButton(act, v)) : null);
    },
    destroy() { timer.destroy(); board.destroy(); },
  };
};

// ======================= Describe and Draw =======================
export const describeUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const timer = timerBar(ctx); const board = drawBoard(ctx); const head = h('div'); const after = h('div'); const fresh = changed();
  const input = h('input.input', { placeholder: 'e.g. A big pink heart in the top left', maxlength: '140', autocomplete: 'off', 'aria-label': 'Instruction' });
  const form = h('form.guess-form', { onsubmit: async (e) => { e.preventDefault(); if (!input.value.trim()) return; const ok = await act({ type: 'say', text: input.value }); if (ok) input.value = ''; } }, input, h('button.btn.btn-dark', { type: 'submit' }, 'Send'));
  const boardWrap = h('div');
  return {
    el: h('div', top.el, timer.el, head, boardWrap, form, after),
    stream: (ev) => board.stream(ev),
    update(m) {
      const v = m.view;
      timer.set(v.phase === 'draw' ? v.deadline : null, v.drawMs);
      board.setEnabled(v.canDraw);
      form.hidden = !(v.youDescribe && v.phase === 'draw');
      const key = JSON.stringify([v.round, v.phase, v.log.length, v.rating, v.waitingNext, v.done, v.strokes.length, v.strokes.reduce((n, s) => n + s.pts.length, 0)]);
      if (!fresh(key)) return;
      board.setStrokes(v.strokes);
      top.set(v.done ? `Team score: ${v.stars} ⭐` : `Round ${v.round}/${v.rounds} · ${v.youDescribe ? 'You describe' : 'You draw'} · ⭐ ${v.stars}`, v.phase === 'draw' || (v.phase === 'rate' && v.youDescribe));
      const log = h('div.reveal-box', { style: { maxWidth: '440px', margin: '0 auto 10px' } }, v.log.length ? v.log.slice(-5).map((t) => h('div.reveal-row', h('b', '💬'), h('span.grow', { style: { whiteSpace: 'normal' } }, t))) : h('p.center.muted', v.youDescribe ? 'Describe the picture — shapes, colours, positions!' : `${partnerName(ctx)} will describe a secret picture. Draw it!`));
      if (v.phase === 'draw') {
        put(head, v.youDescribe ? h('div', h('div.scene-wrap', sceneSvg(v.scene, v.colors)), log) : log);
        put(boardWrap, v.youDescribe ? h('p.tiny.muted.center', { style: { fontWeight: 700 } }, `${partnerName(ctx)}'s drawing appears here live 👇`) : null, board.el);
        put(after, h('div.center', { style: { marginTop: '10px' } }, h('button.btn.btn-sm', { onclick: () => act({ type: 'done' }) }, 'Finished — compare!')));
      } else {
        put(head, h('div.compare', h('div', h('b', 'The picture'), h('div.scene-wrap', sceneSvg(v.scene, v.colors))), h('div', h('b', 'The drawing'), board.el)));
        put(boardWrap);
        put(after, v.phase === 'rate' ? (v.youDescribe ? h('div.center', h('p', { style: { fontWeight: 800 } }, 'How close is it?'), h('div.row.wrap', { style: { justifyContent: 'center' } }, [0, 1, 2, 3].map((n) => h('button.btn', { onclick: () => act({ type: 'rate', stars: n }) }, n ? '⭐'.repeat(n) : 'Not really')))) : waiting(`${partnerName(ctx)} is rating your drawing`))
          : v.phase === 'reveal' ? h('div', h('div.answer-banner', `${'⭐'.repeat(v.rating) || 'No stars'} this round`), nextButton(act, v)) : null);
      }
    },
    destroy() { timer.destroy(); board.destroy(); },
  };
};

export { avatarEl };
