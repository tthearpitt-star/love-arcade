import { h, put, sender, banner, dots, nameOf, partnerName, waiting, nextButton, scoreLine, timerBar, optionGrid } from './common.js';

// Emoji Riddles — tap the answer (four options, no typing).
export default function emojiRiddles(ctx) {
  const act = sender(ctx);
  const top = banner();
  const timer = timerBar(ctx);
  const head = h('div');
  const riddle = h('div.riddle');
  const choices = h('div');
  const after = h('div');
  const el = h('div', top.el, head, timer.el, riddle, choices, after);
  let lastKey = '';
  return {
    el,
    update(m) {
      const v = m.view;
      timer.set(v.phase === 'guess' && v.timed ? v.deadline : null, 30_000);
      const key = JSON.stringify([v.i, v.phase, v.locked, v.partnerLocked, v.waitingNext, v.done, v.scores]);
      if (key === lastKey) return;
      if (v.phase === 'reveal' && !lastKey.includes('"reveal"')) { (v.reveal?.guesses[ctx.meIdx].correct ? ctx.sfx.win : ctx.sfx.lose)(); ctx.haptic(15); }
      lastKey = key;
      top.set(v.done ? 'Final scores!' : `${v.timed ? '⏱ Timed' : '🧩 Relaxed'} · Riddle ${Math.min(v.i + 1, v.total)} of ${v.total}`, false);
      put(head, dots(v.i, v.total), scoreLine(ctx, v.scores));
      if (v.done) { put(riddle); put(choices); put(after); return; }
      put(riddle, h('span.pill.pill-peach', v.category), h('div.emojis', { role: 'img', 'aria-label': `Emoji riddle: ${v.emojis}` }, v.emojis));
      const r = v.phase === 'reveal' ? v.reveal : null;
      const opts = r?.options || v.options;
      put(choices, opts.length ? optionGrid(ctx, { options: opts, myPick: v.myPick, locked: v.locked, reveal: r ? { correct: r.correct, picks: r.picks || [-1, -1] } : null, onPick: (i) => act({ type: 'guess', choice: i }) }) : null);
      if (r) {
        put(after,
          h('div.answer-banner', r.guesses[ctx.meIdx].correct ? `Yes! It was ${r.answer} ✨` : `It was: ${r.answer}`),
          h('p.center.muted', { style: { fontWeight: 800 } }, [0, 1].map((p) => `${nameOf(ctx, p)} ${r.guesses[p].correct ? `✓ +${r.points[p]}` : '✗'}`).join('  ·  ')),
          nextButton(act, v));
      } else if (v.locked) put(after, waiting(v.partnerLocked ? 'Revealing' : `Locked in! Waiting for ${partnerName(ctx)}`));
      else put(after, h('p.waiting-note', v.partnerLocked ? `${partnerName(ctx)} has answered — your turn!` : 'Tap your answer — both reveal together.'), h('div.center', h('button.btn.btn-ghost.btn-sm', { onclick: () => act({ type: 'pass' }) }, 'No idea 🤷')));
    },
    destroy() { timer.destroy(); },
  };
}
