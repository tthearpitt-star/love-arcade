import { h, put, sender, banner, nameOf } from './common.js';

export default function reactionRace(ctx) {
  const act = sender(ctx);
  const top = banner();
  const label = h('span');
  const sub = h('small');
  const pad = h('button.rr-pad.wait', { 'aria-live': 'assertive' }, label, sub);
  const results = h('div.rr-results');
  const el = h('div', top.el, pad, results, h('p.tiny.muted.center', { style: { marginTop: '12px', fontWeight: 700 } }, 'Tip: keep your thumb ready. Tapping before green is a false start!'));
  let goShownAt = null, phase = null, tapped = false, lastRound = -1;

  const tap = (e) => {
    e?.preventDefault?.();
    if (tapped || phase === 'result' || phase === 'done' || phase === 'paused') return;
    const ms = phase === 'go' && goShownAt != null ? Math.round(performance.now() - goShownAt) : 0;
    tapped = true;
    ctx.haptic(10);
    act({ type: 'tap', ms }, { silent: true });
    if (phase === 'wait') { pad.className = 'rr-pad early'; label.textContent = 'Too early! 😅'; sub.textContent = 'False start — wait for green next time'; ctx.sfx.wrong(); }
    else { label.textContent = ms ? `${ms} ms` : 'Tapped!'; sub.textContent = 'Waiting for the other tap…'; }
  };
  pad.addEventListener('pointerdown', tap);
  pad.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') tap(e); });
  pad.addEventListener('click', (e) => e.preventDefault());

  return {
    el,
    update(m) {
      const v = m.view;
      if (v.round !== lastRound) { tapped = false; lastRound = v.round; }
      tapped = tapped || v.tapped;
      top.set(v.done ? 'Race over!' : `Round ${v.round} of ${v.rounds} · first to ${v.toWin} · ${v.wins[ctx.meIdx]}–${v.wins[1 - ctx.meIdx]}`, false);
      if (v.phase !== phase) {
        phase = v.phase;
        if (phase === 'go') {
          pad.className = 'rr-pad go'; label.textContent = v.myEarly ? 'False start 😅' : 'TAP!'; sub.textContent = v.myEarly ? 'Wait for the next round' : 'Now now now!';
          goShownAt = null;
          requestAnimationFrame(() => { goShownAt = performance.now(); });
          if (!v.myEarly) { ctx.sfx.go(); ctx.haptic(15); }
        } else if (phase === 'wait') {
          goShownAt = null;
          if (!v.myEarly) { pad.className = 'rr-pad wait'; label.textContent = 'Wait for green…'; sub.textContent = 'Steady…'; }
        } else if (phase === 'paused') {
          pad.className = 'rr-pad paused'; label.textContent = 'Paused'; sub.textContent = 'Waiting for both players';
        } else if (phase === 'result' || phase === 'done') {
          const r = v.last;
          if (r) {
            const mine = r.taps[ctx.meIdx], theirs = r.taps[1 - ctx.meIdx];
            const fmt = (t) => (!t ? 'no tap' : t.early ? (t.tooFast ? 'too fast 🤖' : 'false start') : `${t.ms} ms`);
            pad.className = 'rr-pad result';
            label.textContent = r.winner === null ? 'No winner 🤝' : r.winner === ctx.meIdx ? 'You win the round! ⚡' : `${nameOf(ctx, r.winner)} wins the round`;
            sub.textContent = `You: ${fmt(mine)} · ${nameOf(ctx, 1 - ctx.meIdx)}: ${fmt(theirs)}`;
            (r.winner === ctx.meIdx ? ctx.sfx.win : ctx.sfx.move)();
          }
        }
      }
      put(results, ...v.results.map((r) => h('span.pill', { class: r.winner === null ? 'pill-soon' : r.winner === ctx.meIdx ? 'pill-mint' : 'pill-pink' },
        `R${r.round}: ${r.winner === null ? '—' : r.winner === ctx.meIdx ? 'You' : nameOf(ctx, r.winner)}`)),
      v.best[ctx.meIdx] ? h('span.pill.pill-peach', `Your best: ${v.best[ctx.meIdx]} ms`) : null);
    },
    destroy() {},
  };
}
