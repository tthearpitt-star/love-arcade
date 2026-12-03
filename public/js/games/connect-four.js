import { h, put, sender, banner, nameOf } from './common.js';

// Works for any board size (Connect Four 7×6, Four in a Row 9×7).
export default function connectFour(ctx) {
  const act = sender(ctx);
  const top = banner();
  const colRow = h('div', { style: { display: 'grid', width: 'min(100%, 460px)', margin: '0 auto 6px', padding: '0 8px' } });
  const board = h('div.c4', { role: 'group', 'aria-label': 'Connect board' });
  const hint = h('p.tiny.muted.center', { style: { marginTop: '14px', fontWeight: 700 } });
  let cells = [], colBtns = [], ROWS = 0, COLS = 0, prevMoves = null;
  const drop = (c) => { ctx.sfx.tap(); act({ type: 'drop', col: c }); };
  function build(rows, cols) {
    ROWS = rows; COLS = cols;
    board.style.gridTemplateColumns = `repeat(${cols}, 1fr)`; colRow.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    if (cols > 7) board.style.width = 'min(100%, 500px)';
    colBtns = Array.from({ length: cols }, (_, c) => h('button.btn.btn-sm', { 'aria-label': `Drop in column ${c + 1}`, style: { padding: 0, minHeight: '34px', boxShadow: 'none', background: 'transparent', fontSize: '18px' }, onclick: () => drop(c) }, '▼'));
    put(colRow, colBtns);
    cells = [];
    const kids = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const cell = h('div.cell', { onclick: () => !colBtns[c].disabled && drop(c) }); cells.push(cell); kids.push(cell); }
    put(board, kids);
  }
  return {
    el: h('div', top.el, colRow, board, hint),
    update(m) {
      const v = m.view;
      if (!ROWS) { build(v.board.length, v.board[0].length); hint.textContent = `Tap a column to drop your disc. Connect ${v.need || 4} in any direction!`; }
      const myColor = ctx.meIdx === 0 ? 'pink' : 'blue';
      const owner = v.line ? v.board[v.line[0][0]][v.line[0][1]] : null;
      if (v.done) top.set(v.line ? (owner === ctx.meIdx ? `${v.need || 4} in a row! 🎉` : `${nameOf(ctx, owner)} connected ${v.need || 4}`) : 'Board full — it\'s a draw');
      else top.set(v.yourTurn ? `Your turn — you're ${myColor}` : `${nameOf(ctx, v.turn)}'s turn…`, v.yourTurn);
      const winSet = new Set((v.line || []).map(([r, c]) => r * COLS + c));
      let count = 0;
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const who = v.board[r][c]; const cell = cells[r * COLS + c];
        if (who !== null) count++;
        const cur = cell.firstChild?.dataset.who;
        if (who === null && cur !== undefined) put(cell);
        if (who !== null && cur !== String(who)) {
          const isLast = v.last && v.last[0] === r && v.last[1] === c && prevMoves !== null;
          put(cell, h('i', { class: `p${who}${isLast ? ' drop' : ''}`, style: { '--fall': String(r + 1) }, dataset: { who: String(who) } }));
        }
        cell.classList.toggle('win', winSet.has(r * COLS + c));
      }
      colBtns.forEach((b, c) => { b.disabled = v.done || !v.yourTurn || v.board[0][c] !== null; b.style.visibility = b.disabled ? 'hidden' : 'visible'; b.style.color = ctx.meIdx === 0 ? 'var(--pink-2)' : 'var(--sky-2)'; });
      if (prevMoves !== null && count !== prevMoves) ctx.sfx.move();
      prevMoves = count;
    },
    destroy() {},
  };
}
