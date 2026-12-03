import { h, put, sender, banner, dots, nameOf, partnerName, nextButton, scoreLine, timerBar } from './common.js';

export default function wordScramble(ctx) {
  const act = sender(ctx);
  const top = banner();
  const timer = timerBar(ctx);
  const input = h('input.input', { placeholder: 'Unscramble it…', maxlength: '40', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', 'aria-label': 'Your answer' });
  const form = h('form.guess-form', { onsubmit: async (e) => {
    e.preventDefault();
    if (!input.value.trim()) return input.focus();
    const ok = await act({ type: 'guess', text: input.value }, { onWrong: () => { ctx.sfx.wrong(); ctx.haptic(40); form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake'); input.select(); } });
    if (ok) input.value = '';
  } }, input, h('button.btn.btn-dark', { type: 'submit' }, 'Guess'));
  const hintBtn = h('button.btn.btn-sm', { type: 'button', onclick: () => act({ type: 'hint' }) }, '💡 Hint');
  const head = h('div');
  const tiles = h('div.tiles', { 'aria-live': 'polite' });
  const hint = h('div.tiles.hint');
  const info = h('p.center.tiny.muted', { style: { fontWeight: 800 } });
  const after = h('div');
  const el = h('div', top.el, head, timer.el, tiles, hint, form, h('div.center', { style: { marginTop: '10px' } }, hintBtn), info, after);
  let lastKey = '', lastI = -1;
  return {
    el,
    update(m) {
      const v = m.view;
      timer.set(v.phase === 'play' ? v.deadline : null, 60_000);
      const key = JSON.stringify([v.i, v.phase, v.hint, v.partnerHints, v.waitingNext, v.done, v.scores]);
      if (key === lastKey) return;
      if (v.phase === 'reveal' && !lastKey.includes('"reveal"')) { (v.solvedBy === ctx.meIdx ? ctx.sfx.win : ctx.sfx.lose)(); }
      lastKey = key;
      if (v.i !== lastI) { input.value = ''; lastI = v.i; put(tiles, ...[...v.scrambled].map((c, k) => h('span', { style: { animationDelay: `${k * 40}ms` } }, c))); }
      top.set(v.done ? 'Final scores!' : `Word ${Math.min(v.i + 1, v.total)} of ${v.total} · ${v.category}`, false);
      put(head, dots(v.i, v.total), scoreLine(ctx, v.scores));
      const playing = v.phase === 'play' && !v.done;
      form.hidden = !playing; hintBtn.hidden = !playing;
      hintBtn.disabled = v.hintsUsed >= Math.min(3, v.length - 2);
      hint.hidden = !playing || !v.hintsUsed;
      put(hint, ...Array.from({ length: v.length }, (_, k) => h('span', { class: k < v.hint.length ? '' : 'empty' }, v.hint[k] || '·')));
      info.textContent = playing ? `Solve now for ${v.nextPoints} pts${v.partnerHints ? ` · ${partnerName(ctx)} used ${v.partnerHints} hint${v.partnerHints > 1 ? 's' : ''}` : ''}` : '';
      if (v.done) { put(tiles, ); put(after, ); return; }
      if (v.phase === 'reveal') {
        put(tiles, ...[...v.answer].map((c, k) => h('span', { style: { animationDelay: `${k * 50}ms`, background: 'var(--mint-t)' } }, c)));
        put(after, h('div.answer-banner', v.solvedBy === null ? 'Time\'s up! ⌛' : `${nameOf(ctx, v.solvedBy)} solved it! ✨`), nextButton(act, v));
      } else put(after, );
    },
    destroy() { timer.destroy(); },
  };
}
