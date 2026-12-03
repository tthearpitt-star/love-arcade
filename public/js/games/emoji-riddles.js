import { h, put, sender, banner, dots, nameOf, partnerName, waiting, nextButton, scoreLine, timerBar } from './common.js';

export default function emojiRiddles(ctx) {
  const act = sender(ctx);
  const top = banner();
  const timer = timerBar(ctx);
  const input = h('input.input', { placeholder: 'Your guess…', maxlength: '80', autocomplete: 'off', 'aria-label': 'Your guess' });
  const submitBtn = h('button.btn.btn-dark', { type: 'submit' }, 'Guess');
  const skipBtn = h('button.btn.btn-ghost', { type: 'button', onclick: () => act({ type: 'pass' }) }, 'Skip');
  const form = h('form.guess-form', { onsubmit: (e) => { e.preventDefault(); if (!input.value.trim()) return input.focus(); ctx.sfx.tap(); act({ type: 'guess', text: input.value }); } }, input, submitBtn);
  const head = h('div');
  const riddle = h('div.riddle');
  const after = h('div');
  const el = h('div', top.el, head, timer.el, riddle, form, h('div.center', skipBtn), after);
  let lastKey = '', lastI = -1;
  return {
    el,
    update(m) {
      const v = m.view;
      timer.set(v.phase === 'guess' && v.timed ? v.deadline : null, 30_000);
      const key = JSON.stringify([v.i, v.phase, v.locked, v.partnerLocked, v.waitingNext, v.done, v.scores]);
      if (key === lastKey) return;
      if (v.phase === 'reveal' && !lastKey.includes('"reveal"')) { (v.reveal?.guesses[ctx.meIdx].correct ? ctx.sfx.win : ctx.sfx.lose)(); }
      lastKey = key;
      if (v.i !== lastI) { input.value = ''; lastI = v.i; }
      top.set(v.done ? 'Final scores!' : `${v.timed ? '⏱ Timed' : '🧩 Relaxed'} · Riddle ${Math.min(v.i + 1, v.total)} of ${v.total}`, false);
      put(head, dots(v.i, v.total), scoreLine(ctx, v.scores));
      put(riddle, h('span.pill.pill-peach', v.category), h('div.emojis', { role: 'img', 'aria-label': `Emoji riddle: ${v.emojis}` }, v.emojis));
      const guessing = v.phase === 'guess' && !v.done;
      form.hidden = !guessing || v.locked; skipBtn.hidden = form.hidden;
      if (guessing && !v.locked && document.activeElement !== input && matchMedia('(min-width: 700px)').matches) setTimeout(() => input.focus(), 50);
      if (v.done) { put(riddle, ); put(after, ); return; }
      if (v.phase === 'reveal' && v.reveal) {
        const r = v.reveal;
        put(after, 
          h('div.answer-banner', `It was: ${r.answer}`),
          h('div.reveal-box', [0, 1].map((p) => h('div.reveal-row', { class: r.guesses[p].correct ? 'ok' : 'no' },
            h('b', nameOf(ctx, p)), h('span.grow', r.guesses[p].text ? `“${r.guesses[p].text}”` : 'skipped'),
            h('span', r.guesses[p].correct ? `✓ +${r.points[p]}` : '✗')))),
          nextButton(act, v));
      } else if (v.locked) put(after, h('p.center', { style: { fontWeight: 800 } }, v.myGuess ? `Your guess: “${v.myGuess}” 🔒` : 'Skipped 🔒'), waiting(v.partnerLocked ? 'Revealing' : `Waiting for ${partnerName(ctx)}`));
      else put(after, h('p.waiting-note', v.partnerLocked ? `${partnerName(ctx)} has guessed — your turn!` : 'Both guesses reveal together. Small typos are OK!'));
    },
    destroy() { timer.destroy(); },
  };
}
