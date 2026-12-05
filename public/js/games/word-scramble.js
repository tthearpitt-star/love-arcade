import { h, put, sender, banner, dots, nameOf, partnerName, nextButton, scoreLine, timerBar } from './common.js';

// Word Scramble — tap the letter tiles to spell the word (no keyboard).
export default function wordScramble(ctx) {
  const act = sender(ctx);
  const top = banner();
  const timer = timerBar(ctx);
  const hintBtn = h('button.btn.btn-sm', { type: 'button', onclick: () => act({ type: 'hint' }) }, '💡 Hint');
  const head = h('div');
  const slots = h('div.tiles.slots', { 'aria-live': 'polite' });
  const pool = h('div.tiles.pool');
  const hint = h('div.tiles.hint');
  const tools = h('div.row', { style: { justifyContent: 'center', gap: '8px', marginTop: '12px', flexWrap: 'wrap' } });
  const info = h('p.center.tiny.muted', { style: { fontWeight: 800 } });
  const after = h('div');
  const el = h('div', top.el, head, timer.el, hint, slots, pool, tools, info, after);
  let lastKey = '', lastI = -1, letters = [], picked = [], v = null, sending = false;

  function drawTiles() {
    const len = letters.length;
    put(slots, ...Array.from({ length: len }, (_, k) => {
      const li = picked[k];
      return h('button.tile-slot', { class: li === undefined ? 'empty' : '', 'aria-label': li === undefined ? 'Empty' : `Remove ${letters[li]}`, onclick: () => { if (li === undefined) return; picked.splice(k, 1); ctx.sfx.tap(); drawTiles(); } }, li === undefined ? '' : letters[li]);
    }));
    put(pool, ...letters.map((c, li) => h('button.tile-btn', { disabled: picked.includes(li), onclick: () => tapLetter(li) }, c)));
    put(tools,
      h('button.btn.btn-ghost.btn-sm', { disabled: !picked.length, onclick: () => { picked.pop(); drawTiles(); } }, '⌫ Undo'),
      h('button.btn.btn-ghost.btn-sm', { disabled: !picked.length, onclick: () => { picked = []; drawTiles(); } }, '✕ Clear'),
      h('button.btn.btn-ghost.btn-sm', { onclick: () => { letters = shuffleArr(letters); picked = []; drawTiles(); } }, '🔀 Shuffle'),
      hintBtn);
  }
  const shuffleArr = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  async function tapLetter(li) {
    if (sending || picked.includes(li) || picked.length >= letters.length) return;
    picked.push(li); ctx.sfx.tap(); ctx.haptic(6); drawTiles();
    if (picked.length === letters.length) {
      sending = true;
      const word = picked.map((k) => letters[k]).join('');
      await act({ type: 'guess', text: word }, { onWrong: () => { ctx.sfx.wrong(); ctx.haptic(40); slots.classList.remove('shake'); void slots.offsetWidth; slots.classList.add('shake'); setTimeout(() => { picked = []; drawTiles(); }, 450); } });
      sending = false;
    }
  }

  return {
    el,
    update(m) {
      v = m.view;
      timer.set(v.phase === 'play' ? v.deadline : null, 60_000);
      const key = JSON.stringify([v.i, v.phase, v.hint, v.partnerHints, v.waitingNext, v.done, v.scores]);
      if (key === lastKey) return;
      if (v.phase === 'reveal' && !lastKey.includes('"reveal"')) { (v.solvedBy === ctx.meIdx ? ctx.sfx.win : ctx.sfx.lose)(); ctx.haptic(20); }
      lastKey = key;
      if (v.i !== lastI) { lastI = v.i; letters = [...v.scrambled.replace(/\s/g, '')]; picked = []; }
      top.set(v.done ? 'Final scores!' : `Word ${Math.min(v.i + 1, v.total)} of ${v.total} · ${v.category}`, false);
      put(head, dots(v.i, v.total), scoreLine(ctx, v.scores));
      const playing = v.phase === 'play' && !v.done;
      hintBtn.disabled = v.hintsUsed >= Math.min(3, v.length - 2);
      hint.hidden = !playing || !v.hintsUsed;
      put(hint, ...Array.from({ length: v.length }, (_, k) => h('span', { class: k < v.hint.length ? '' : 'empty' }, v.hint[k] || '·')));
      info.textContent = playing ? `Solve now for ${v.nextPoints} pts${v.partnerHints ? ` · ${partnerName(ctx)} used ${v.partnerHints} hint${v.partnerHints > 1 ? 's' : ''}` : ''}` : '';
      slots.hidden = pool.hidden = tools.hidden = !playing;
      if (playing) drawTiles();
      if (v.done) { put(after); return; }
      if (v.phase === 'reveal') {
        put(after, h('div.tiles', ...[...v.answer].map((c, k) => h('span', { style: { animationDelay: `${k * 50}ms`, background: 'var(--mint-t)' } }, c))),
          h('div.answer-banner', v.solvedBy === null ? 'Time\'s up! ⌛' : `${nameOf(ctx, v.solvedBy)} solved it! ✨`), nextButton(act, v));
      } else put(after);
    },
    destroy() { timer.destroy(); },
  };
}
