// Board game renderers: Chess, Checkers, Dots and Boxes, Battleship, Ludo.
import { h, put, sender, banner, nameOf, partnerName, scoreLine, avatarEl } from './common.js';
import { confirmDialog, modal } from '../lib/ui.js';

const P_COLORS = ['#F39BBE', '#7DC1EF'];
const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];

// ======================= Chess =======================
const GLYPH = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };
export const chessUI = () => (ctx) => {
  const act = sender(ctx); const top = banner();
  const grid = h('div.chess', { role: 'grid', 'aria-label': 'Chess board' });
  const info = h('div'); let sel = null; let v = null;
  const cells = [];
  for (let i = 0; i < 64; i++) { const b = h('button.sq', { onclick: () => tap(i) }); cells.push(b); grid.append(b); }
  const coords = (i) => { const r = Math.floor(i / 8), c = i % 8; return v.color === 'b' ? [7 - r, 7 - c] : [r, c]; };
  async function tap(i) {
    if (!v?.yourTurn) return;
    const [r, c] = coords(i);
    const p = v.board[r][c];
    if (sel) {
      const moves = v.legal.filter((m) => same(m.from, sel) && same(m.to, [r, c]));
      if (moves.length) {
        let promo;
        if (moves.length > 1) promo = await choosePromo(v.color);
        if (moves.length > 1 && !promo) return;
        ctx.sfx.move(); sel = null; draw();
        return act({ type: 'move', from: moves[0].from, to: [r, c], promo });
      }
    }
    sel = p && p[0] === v.color && v.legal.some((m) => same(m.from, [r, c])) ? [r, c] : null;
    if (sel) ctx.sfx.tap();
    draw();
  }
  function choosePromo(color) {
    return new Promise((resolve) => {
      let picked = null;
      const m = modal(h('div.center', h('h2', 'Promote your pawn'), h('div', { style: { display: 'flex', gap: '10px', justifyContent: 'center' } },
        ...'QRBN'.split('').map((t) => h('button.btn.btn-lg', { style: { fontSize: '2rem' }, 'aria-label': { Q: 'Queen', R: 'Rook', B: 'Bishop', N: 'Knight' }[t], onclick: () => { picked = t; m.close(); } }, h('span', { class: `pc ${color}` }, GLYPH[t] + '︎'))))), { label: 'Promotion', onClose: () => resolve(picked) });
    });
  }
  function draw() {
    const targets = sel ? v.legal.filter((m) => same(m.from, sel)).map((m) => m.to) : [];
    cells.forEach((b, i) => {
      const [r, c] = coords(i); const p = v.board[r][c];
      b.className = `sq ${(r + c) % 2 ? 'dark' : 'light'}`;
      if (same(sel, [r, c])) b.classList.add('sel');
      if (v.last && (same(v.last.from, [r, c]) || same(v.last.to, [r, c]))) b.classList.add('last');
      if (v.check && p === v.turnColor + 'K') b.classList.add('check');
      const isTarget = targets.some((t) => same(t, [r, c]));
      if (isTarget) b.classList.add(p ? 'cap' : 'dot');
      put(b, p ? h('span', { class: `pc ${p[0]}` }, GLYPH[p[1]] + '︎') : '');
      const file = 'abcdefgh'[c], rank = 8 - r;
      b.setAttribute('aria-label', `${file}${rank}${p ? ` ${p[0] === 'w' ? 'white' : 'black'} ${{ K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' }[p[1]]}` : ''}`);
      if (i % 8 === 0) b.dataset.rank = rank; else delete b.dataset.rank;
      if (i >= 56) b.dataset.file = file; else delete b.dataset.file;
    });
  }
  let lastLen = -1;
  return {
    el: h('div', top.el, grid, info),
    update(m) {
      v = m.view;
      if (!v.yourTurn) sel = null;
      if (lastLen >= 0 && v.history.length > lastLen) (v.check ? ctx.sfx.turn : ctx.sfx.move)();
      lastLen = v.history.length;
      const me = v.color === 'w' ? 'white' : 'black';
      top.set(v.done ? (v.outcome.winner === null ? `Draw — ${v.outcome.reason}` : `${nameOf(ctx, v.outcome.winner)} ${v.outcome.winner === ctx.meIdx ? 'win' : 'wins'} by ${v.outcome.reason}`)
        : v.yourTurn ? `Your move (${me})${v.check ? ' — check! ♚' : ''}` : `${partnerName(ctx)} is thinking…${v.check ? ' (check!)' : ''}`, v.yourTurn);
      draw();
      const cap = (c) => v.captured[c].map((p) => GLYPH[p[1]] + '︎').join(' ');
      put(info,
        v.drawOffer === 'received' && !v.done ? h('div.reveal-row', { style: { maxWidth: '440px', margin: '12px auto' } }, h('span.grow', `${partnerName(ctx)} offers a draw`), h('button.btn.btn-sm', { onclick: () => act({ type: 'declineDraw' }) }, 'No'), h('button.btn.btn-sm.btn-dark', { onclick: () => act({ type: 'acceptDraw' }) }, 'Accept')) : null,
        h('div.row-between', { style: { maxWidth: '440px', margin: '10px auto 0', fontSize: '1.2rem' } }, h('span.pc.w', cap('b') || ' '), h('span.pc.b', cap('w') || ' ')),
        v.history.length ? h('p.tiny.muted', { style: { maxWidth: '440px', margin: '8px auto', fontWeight: 700, lineHeight: 1.7 } }, v.history.map((mv, i) => `${i % 2 === 0 ? `${i / 2 + 1}. ` : ''}${mv}`).join('  ')) : null,
        !v.done ? h('div', { style: { display: 'flex', gap: '8px', justifyContent: 'center', marginTop: '8px' } },
          h('button.btn.btn-sm', { disabled: v.drawOffer === 'sent', onclick: () => act({ type: 'offerDraw' }) }, v.drawOffer === 'sent' ? 'Draw offered' : '🤝 Offer draw'),
          h('button.btn.btn-sm.btn-danger', { onclick: async () => { if (await confirmDialog({ title: 'Resign this game?', confirm: 'Resign', danger: true })) act({ type: 'resign' }); } }, '🏳️ Resign')) : null);
    },
    destroy() {},
  };
};

// ======================= Checkers =======================
export const checkersUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const grid = h('div.chess.checkers', { role: 'grid', 'aria-label': 'Checkers board' }); const info = h('div');
  const cells = []; let v = null; let sel = null;
  for (let i = 0; i < 64; i++) { const b = h('button.sq', { onclick: () => tap(i) }); cells.push(b); grid.append(b); }
  const coords = (i) => { const r = Math.floor(i / 8), c = i % 8; return v.flip ? [7 - r, 7 - c] : [r, c]; };
  function tap(i) {
    if (!v?.yourTurn) return;
    const rc = coords(i);
    if (sel) { const m = v.legal.find((x) => same(x.from, sel) && same(x.to, rc)); if (m) { ctx.sfx.move(); sel = null; draw(); return act({ type: 'move', from: m.from, to: m.to }); } }
    sel = v.legal.some((x) => same(x.from, rc)) ? rc : null; if (sel) ctx.sfx.tap(); draw();
  }
  function draw() {
    if (v.chain) sel = v.chain;
    const targets = sel ? v.legal.filter((m) => same(m.from, sel)).map((m) => m.to) : [];
    const movable = new Set(v.legal.map((m) => m.from.join()));
    cells.forEach((b, i) => {
      const [r, c] = coords(i); const p = v.board[r][c];
      b.className = `sq ${(r + c) % 2 ? 'dark' : 'light'}`;
      if (same(sel, [r, c])) b.classList.add('sel');
      if (v.last && (same(v.last.from, [r, c]) || same(v.last.to, [r, c]))) b.classList.add('last');
      if (targets.some((t) => same(t, [r, c]))) b.classList.add('dot');
      put(b, p ? h('span.ck', { class: movable.has([r, c].join()) && v.yourTurn ? 'can' : '', style: { background: P_COLORS[p.o] } }, p.k ? '👑' : '') : '');
    });
  }
  return {
    el: h('div', top.el, grid, info),
    update(m) {
      v = m.view; if (!v.yourTurn) sel = null;
      top.set(v.done ? 'Game over!' : v.yourTurn ? (v.chain ? 'Keep jumping! ⚔️' : v.legal.some((x) => x.cap) ? 'Capture available — you must take it!' : 'Your move') : `${partnerName(ctx)}'s move…`, v.yourTurn);
      draw();
      put(info, h('div.row', { style: { justifyContent: 'center', gap: '18px', marginTop: '12px', fontWeight: 800 } }, ...[0, 1].map((i) => h('span.row', { style: { gap: '6px' } }, h('span.ck', { style: { background: P_COLORS[i], width: '18px', height: '18px' } }), `${nameOf(ctx, i)}: ${v.counts[i]} left`))));
    },
    destroy() {},
  };
};

// ======================= Dots and Boxes =======================
export const dotsUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const scores = h('div'); const wrap = h('div', { style: { maxWidth: '420px', margin: '0 auto' } });
  let v = null;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const [k, val] of Object.entries(attrs)) e.setAttribute(k, val); return e; };
  function draw() {
    const n = v.n, gap = 100, pad = 30, size = n * gap + pad * 2;
    const svg = el('svg', { viewBox: `0 0 ${size} ${size}`, role: 'group', 'aria-label': 'Dots and boxes board', style: 'width:100%;height:auto;touch-action:manipulation' });
    v.boxes.forEach((row, r) => row.forEach((o, c) => { if (o !== null) { svg.append(el('rect', { x: pad + c * gap + 6, y: pad + r * gap + 6, width: gap - 12, height: gap - 12, rx: 14, fill: P_COLORS[o], opacity: '.35' })); const t = el('text', { x: pad + c * gap + gap / 2, y: pad + r * gap + gap / 2 + 14, 'text-anchor': 'middle', 'font-size': '38' }); t.textContent = '💗'; if (o === 1) t.textContent = '💙'; svg.append(t); } }));
    const line = (dir, r, c, x1, y1, x2, y2) => {
      const owner = (dir === 'h' ? v.h : v.v)[r][c];
      const isLast = v.last && v.last.dir === dir && v.last.r === r && v.last.c === c;
      svg.append(el('line', { x1, y1, x2, y2, stroke: owner === null ? '#EFE7F2' : P_COLORS[owner], 'stroke-width': owner === null ? 8 : isLast ? 16 : 12, 'stroke-linecap': 'round' }));
      if (owner === null && v.yourTurn) {
        const box = dir === 'h' ? { x: x1 + 12, y: y1 - 22, width: x2 - x1 - 24, height: 44 } : { x: x1 - 22, y: y1 + 12, width: 44, height: y2 - y1 - 24 };
        const hit = el('rect', { ...box, rx: 12, fill: 'transparent', style: 'cursor:pointer', role: 'button', tabindex: '0', 'aria-label': `${dir === 'h' ? 'Horizontal' : 'Vertical'} line ${r + 1}-${c + 1}` });
        const go = () => { ctx.sfx.tap(); act({ type: 'line', dir, r, c }); };
        hit.addEventListener('click', go); hit.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
        hit.addEventListener('pointerenter', () => hit.setAttribute('fill', 'rgba(101,69,111,.12)')); hit.addEventListener('pointerleave', () => hit.setAttribute('fill', 'transparent'));
        svg.append(hit);
      }
    };
    for (let r = 0; r <= n; r++) for (let c = 0; c < n; c++) line('h', r, c, pad + c * gap, pad + r * gap, pad + (c + 1) * gap, pad + r * gap);
    for (let r = 0; r < n; r++) for (let c = 0; c <= n; c++) line('v', r, c, pad + c * gap, pad + r * gap, pad + c * gap, pad + (r + 1) * gap);
    for (let r = 0; r <= n; r++) for (let c = 0; c <= n; c++) svg.append(el('circle', { cx: pad + c * gap, cy: pad + r * gap, r: 9, fill: '#65456F' }));
    put(wrap, svg);
  }
  let total = 0;
  return {
    el: h('div', top.el, scores, wrap, h('p.tiny.muted.center', { style: { fontWeight: 700, marginTop: '8px' } }, 'Close a box to score — and draw again!')),
    update(m) {
      v = m.view;
      const t = v.scores[0] + v.scores[1]; if (t > total) ctx.sfx.win(); total = t;
      top.set(v.done ? 'All boxes claimed!' : v.yourTurn ? 'Your turn — draw a line' : `${partnerName(ctx)}'s turn…`, v.yourTurn);
      put(scores, scoreLine(ctx, v.scores, 'boxes')); draw();
    },
    destroy() {},
  };
};

// ======================= Battleship =======================
export const battleshipUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const body = h('div'); let lastShots = -1;
  function grid(v, { mine }) {
    const g = h('div.bs', { style: { gridTemplateColumns: `repeat(${v.size}, 1fr)` }, role: 'grid', 'aria-label': mine ? 'Your fleet' : 'Enemy waters' });
    const shipAt = (list, r, c) => list.find((sh) => sh.cells.some(([y, x]) => y === r && x === c));
    for (let r = 0; r < v.size; r++) for (let c = 0; c < v.size; c++) {
      const shots = mine ? v.incoming : v.myShots;
      const shot = shots.find((s) => s.r === r && s.c === c);
      const ship = mine ? shipAt(v.myShips, r, c) : shipAt(v.enemySunk, r, c);
      const cell = h('button.bs-cell', { 'aria-label': `${'ABCDEFGH'[r]}${c + 1}${shot ? (shot.hit ? ' hit' : ' miss') : ''}`, disabled: mine || !v.yourTurn || !!shot, onclick: () => { ctx.sfx.tap(); act({ type: 'fire', r, c }); } });
      if (ship) cell.classList.add(ship.sunk ? 'sunk' : 'ship');
      if (shot) put(cell, shot.hit ? '💥' : '·');
      g.append(cell);
    }
    return g;
  }
  return {
    el: h('div', top.el, body),
    update(m) {
      const v = m.view;
      const n = v.myShots.length + v.incoming.length;
      if (lastShots >= 0 && n > lastShots) { const s = [...v.myShots, ...v.incoming].at(-1); (s?.hit ? ctx.sfx.win : ctx.sfx.move)(); if (s?.hit) ctx.haptic(30); }
      lastShots = n;
      if (v.phase === 'setup') {
        const meReady = v.ready[ctx.meIdx];
        top.set(meReady ? `Waiting for ${partnerName(ctx)}'s fleet…` : 'Arrange your fleet', !meReady);
        return put(body, h('h3.center', '🚢 Your fleet'), grid(v, { mine: true }),
          h('div', { style: { display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '14px' } },
            h('button.btn', { disabled: meReady, onclick: () => act({ type: 'shuffle' }) }, '🔀 Shuffle'), h('button.btn.btn-dark', { disabled: meReady, onclick: () => act({ type: 'ready' }) }, meReady ? '✓ Ready' : 'Ready to battle')));
      }
      top.set(v.done ? 'Battle over!' : v.yourTurn ? 'Your shot — tap enemy waters 🎯' : `${partnerName(ctx)} is aiming…`, v.yourTurn);
      put(body,
        h('div.row', { style: { justifyContent: 'center', gap: '16px', fontWeight: 800, marginBottom: '8px' } }, h('span', `Your ships: ${v.fleetLeft[0]}/5`), h('span', `Enemy ships: ${v.fleetLeft[1]}/5`)),
        h('h3.center', { style: { fontSize: '1rem' } }, '🎯 Enemy waters'), grid(v, { mine: false }),
        h('h3.center', { style: { fontSize: '1rem', marginTop: '14px' } }, '🚢 Your fleet'), h('div', { style: { maxWidth: '260px', margin: '0 auto' } }, grid(v, { mine: true })));
    },
    destroy() {},
  };
};

// ======================= Ludo =======================
const PATH = [[6, 1], [6, 2], [6, 3], [6, 4], [6, 5], [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6], [0, 7], [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8], [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14], [7, 14], [8, 14],
  [8, 13], [8, 12], [8, 11], [8, 10], [8, 9], [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8], [14, 7], [14, 6], [13, 6], [12, 6], [11, 6], [10, 6], [9, 6], [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0], [7, 0], [6, 0]];
const START = [0, 26];
const HOME_COL = [[[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]], [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]]];
const FINISH = [[7, 6], [7, 8]];
const YARD = [[[2, 2], [2, 3], [3, 2], [3, 3]], [[11, 11], [11, 12], [12, 11], [12, 12]]];
const SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
const DIE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const cellOf = (who, rel, t) => (rel === -1 ? YARD[who][t] : rel === 56 ? FINISH[who] : rel >= 51 ? HOME_COL[who][rel - 51] : PATH[(START[who] + rel) % 52]);

export const ludoUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const board = h('div.ludo'); const ctrl = h('div'); const cells = [];
  const pathIdx = new Map(PATH.map(([r, c], i) => [`${r},${c}`, i]));
  for (let r = 0; r < 15; r++) for (let c = 0; c < 15; c++) {
    const k = `${r},${c}`; const cell = h('div.lc'); const i = pathIdx.get(k);
    if (r < 6 && c < 6) cell.classList.add('yard0'); else if (r > 8 && c > 8) cell.classList.add('yard1'); else if (r < 6 && c > 8) cell.classList.add('yardx'); else if (r > 8 && c < 6) cell.classList.add('yardy');
    else if (r >= 6 && r <= 8 && c >= 6 && c <= 8) cell.classList.add('center');
    else if (i !== undefined) { cell.classList.add('path'); if (i === START[0]) cell.classList.add('start0'); if (i === START[1]) cell.classList.add('start1'); if (SAFE.has(i) && i !== START[0] && i !== START[1]) cell.dataset.star = '1'; }
    if (HOME_COL[0].some(([y, x]) => y === r && x === c)) cell.classList.add('home0');
    if (HOME_COL[1].some(([y, x]) => y === r && x === c)) cell.classList.add('home1');
    if (YARD[0].concat(YARD[1]).some(([y, x]) => y === r && x === c)) cell.classList.add('slot');
    cells.push(cell); board.append(cell);
  }
  let lastRoll = null;
  return {
    el: h('div', top.el, board, ctrl),
    update(m) {
      const v = m.view;
      cells.forEach((c) => put(c));
      const stacks = new Map();
      v.tokens.forEach((tk, who) => tk.forEach((rel, t) => { const [r, c] = cellOf(who, rel, t); const k = r * 15 + c; if (!stacks.has(k)) stacks.set(k, []); stacks.get(k).push({ who, t, rel }); }));
      for (const [k, list] of stacks) {
        const box = h('div.ltok-wrap');
        list.forEach(({ who, t }) => {
          const can = who === ctx.meIdx && v.yourTurn && v.phase === 'move' && v.movable.includes(t);
          box.append(h('button.ltok', { class: can ? 'can' : '', style: { background: P_COLORS[who] }, disabled: !can, 'aria-label': `${nameOf(ctx, who)} token ${t + 1}`, onclick: () => { ctx.sfx.move(); act({ type: 'move', token: t }); } }, list.length > 1 ? '' : ''));
        });
        cells[k].append(box);
      }
      if (v.roll !== lastRoll && v.roll) ctx.sfx.tick();
      lastRoll = v.roll;
      top.set(v.done ? 'Game over!' : v.yourTurn ? (v.phase === 'roll' ? 'Your turn — roll the dice 🎲' : v.phase === 'move' ? `You rolled ${v.roll} — pick a glowing token` : `You rolled ${v.roll} — no moves`) : `${partnerName(ctx)}'s turn${v.roll && v.phase !== 'roll' ? ` (rolled ${v.roll})` : ''}`, v.yourTurn);
      const home = v.tokens.map((tk) => tk.filter((x) => x === 56).length);
      put(ctrl,
        h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px', marginTop: '12px' } },
          h('span.row', { style: { gap: '6px', fontWeight: 800 } }, h('span.ck', { style: { background: P_COLORS[0], width: '16px', height: '16px' } }), `${nameOf(ctx, 0)} 🏠${home[0]}/4`),
          h('button.btn.btn-dark.btn-lg', { style: { fontSize: '1.6rem', minWidth: '96px' }, disabled: !v.yourTurn || v.phase !== 'roll', 'aria-label': 'Roll the dice', onclick: () => { ctx.haptic(15); act({ type: 'roll' }); } }, v.roll ? DIE[v.roll] : '🎲'),
          h('span.row', { style: { gap: '6px', fontWeight: 800 } }, h('span.ck', { style: { background: P_COLORS[1], width: '16px', height: '16px' } }), `${nameOf(ctx, 1)} 🏠${home[1]}/4`)),
        v.log.length ? h('p.tiny.muted.center', { style: { fontWeight: 700, marginTop: '8px' } }, v.log.slice(-2).map((l) => `${nameOf(ctx, l.who)} ${l.text}`).join(' · ')) : h('p.tiny.muted.center', { style: { fontWeight: 700, marginTop: '8px' } }, 'Roll a 6 to leave the yard. 6s and captures earn another roll. ⭐ squares are safe.'));
    },
    destroy() {},
  };
};

export { avatarEl };
