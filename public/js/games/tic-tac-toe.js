import { h, put, sender, banner, nameOf } from './common.js';
import { svg } from '../lib/dom.js';

const X = () => svg('<svg class="mark" viewBox="0 0 40 40"><path d="M9 9l22 22M31 9 9 31" stroke="#F39BBE" stroke-width="7" stroke-linecap="round"/></svg>');
const O = () => svg('<svg class="mark" viewBox="0 0 40 40"><circle cx="20" cy="20" r="12" fill="none" stroke="#AE98EE" stroke-width="7"/></svg>');

export default function ticTacToe(ctx) {
  const act = sender(ctx);
  const top = banner();
  const cells = Array.from({ length: 9 }, (_, i) => h('button', { 'aria-label': `Square ${i + 1}, empty`, onclick: () => { ctx.sfx.tap(); act({ type: 'place', cell: i }); } }));
  const board = h('div.ttt', { role: 'group', 'aria-label': 'Tic Tac Toe board' }, cells);
  const el = h('div', top.el, board);
  let prev = null;
  return {
    el,
    update(m) {
      const v = m.view;
      const myMark = v.marks[ctx.meIdx];
      if (v.done) top.set(v.line ? (v.board[v.line[0]] === ctx.meIdx ? 'Three in a row! 🎉' : `${nameOf(ctx, v.board[v.line[0]])} got three in a row`) : 'Board full — it\'s a draw');
      else top.set(v.yourTurn ? `Your turn — you're ${myMark}` : `${nameOf(ctx, v.turn)}'s turn (${v.marks[v.turn]})`, v.yourTurn);
      v.board.forEach((who, i) => {
        const c = cells[i];
        const had = prev?.[i];
        if (who !== had) { put(c, who === null ? '' : v.marks[who] === 'X' ? X() : O()); }
        c.disabled = v.done || !v.yourTurn || who !== null;
        c.classList.toggle('win', !!v.line?.includes(i));
        c.setAttribute('aria-label', `Square ${i + 1}, ${who === null ? 'empty' : v.marks[who]}`);
      });
      if (prev && v.board.some((x, i) => x !== prev[i])) ctx.sfx.move();
      prev = v.board.slice();
    },
    destroy() {},
  };
}
