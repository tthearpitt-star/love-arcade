import { h, put, banner, nameOf, scoreLine } from './common.js';

export default function memoryMatch(ctx) {
  const top = banner();
  const scores = h('div');
  const grid = h('div.mm', { role: 'group', 'aria-label': 'Memory cards' });
  const el = h('div', top.el, scores, grid);
  let btns = [];
  let prevMatched = null;
  return {
    el,
    update(m) {
      const v = m.view;
      const n = v.cards.length;
      if (btns.length !== n) {
        const cols = n === 24 ? 6 : 4;
        grid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
        grid.style.width = n === 24 ? 'min(100%, 520px)' : 'min(100%, 420px)';
        btns = v.cards.map((_, i) => {
          const face = h('div.face');
          const b = h('button', { 'aria-label': `Card ${i + 1}, face down`, onclick: () => { ctx.sfx.tap(); ctx.act({ type: 'flip', index: i }).catch((e) => { if (e.code === 'offline') ctx.toast(e.message, 'warn'); }); } }, h('div.inner', h('div.back'), face));
          b._face = face; return b;
        });
        put(grid, ...btns);
      }
      v.cards.forEach((c, i) => {
        const b = btns[i];
        const up = c.face !== null;
        b.classList.toggle('up', up);
        if (up) { b._face.textContent = c.face; b._face.className = `face${c.owner !== null ? ` o${c.owner}` : ''}`; }
        b.disabled = !v.yourTurn || up;
        b.setAttribute('aria-label', `Card ${i + 1}, ${up ? c.face : 'face down'}${c.owner !== null ? ', matched' : ''}`);
      });
      const matchedNow = v.cards.filter((c) => c.owner !== null).length;
      if (prevMatched !== null && matchedNow > prevMatched) { ctx.sfx.win(); ctx.haptic(25); }
      prevMatched = matchedNow;
      if (v.done) top.set('Board cleared! 🎉');
      else if (v.phase === 'mismatch') top.set('No match… 🙈', false);
      else top.set(v.yourTurn ? (v.streak ? `Match! Go again 🔥 (${v.streak} in a row)` : 'Your turn — flip two cards') : `${nameOf(ctx, v.turn)}'s turn`, v.yourTurn);
      put(scores, scoreLine(ctx, v.scores, 'pairs'));
    },
    destroy() {},
  };
}
