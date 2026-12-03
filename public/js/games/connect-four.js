import { h, put, sender, banner, nameOf } from './common.js';

const ROWS = 6, COLS = 7;

export default function connectFour(ctx) {
  const act = sender(ctx);
  const top = banner();
  const drop = (c) => { ctx.sfx.tap(); act({ type: 'drop', col: c }); };
  const colBtns = Array.from({ length: COLS }, (_, c) => h('button.btn.btn-sm', { 'aria-label': `Drop in column ${c + 1}`, style: { padding: 0, minHeight: '34px', boxShadow: 'none', background: 'transparent', fontSize: '18px' }, onclick: () => drop(c) }, '▼'));
  const cells = [];
  const board = h('div.c4', { role: 'group', 'aria-label': 'Connect Four board' });
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const cell = h('div.cell', { onclick: () => !colBtns[c].disabled && drop(c) });
    cells.push(cell); board.append(cell);
  }
  const el = h('div', top.el,
    h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', width: 'min(100%, 460px)', margin: '0 auto 6px', padding: '0 8px' } }, colBtns),
    board,
    h('p.tiny.muted.center', { style: { marginTop: '14px', fontWeight: 700 } }, 'Tap a column to drop your disc. Connect four in any direction!'));
  let prevMoves = null;
  return {
    el,
    update(m) {
      const v = m.view;
      const myColor = ctx.meIdx === 0 ? 'pink' : 'blue';
      if (v.done) top.set(v.line ? (v.board[v.line[0][0]][v.line[0][1]] === ctx.meIdx ? 'Four in a row! 🎉' : `${nameOf(ctx, v.board[v.line[0][0]][v.line[0][1]])} connected four`) : 'Board full — it\'s a draw');
      else top.set(v.yourTurn ? `Your turn — you're ${myColor}` : `${nameOf(ctx, v.turn)}'s turn…`, v.yourTurn);
      const winSet = new Set((v.line || []).map(([r, c]) => r * COLS + c));
      let count = 0;
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const who = v.board[r][c];
        const cell = cells[r * COLS + c];
        if (who !== null) count++;
        const cur = cell.firstChild?.dataset.who;
        if (who === null && cur !== undefined) put(cell, );
        if (who !== null && cur !== String(who)) {
          const isLast = v.last && v.last[0] === r && v.last[1] === c && prevMoves !== null;
          const disc = h('i', { class: `p${who}${isLast ? ' drop' : ''}`, style: { '--fall': String(r + 1) }, dataset: { who: String(who) } });
          put(cell, disc);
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
