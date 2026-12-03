import { h, put, sender, banner, nameOf, partnerName, waiting } from './common.js';

const E = { rock: '✊', paper: '✋', scissors: '✌️' };

export default function rps(ctx) {
  const act = sender(ctx);
  const top = banner();
  const mine = h('div.hand', '❔');
  const theirs = h('div.hand', '❔');
  const arena = h('div.rps-arena', { 'aria-live': 'polite' }, mine, h('span', { style: { fontFamily: 'var(--font-display)', fontSize: '1.4rem', color: 'var(--plum)' } }, 'vs'), theirs);
  const status = h('div.status-line');
  const picks = Object.entries(E).map(([k, e]) => h('button', { 'aria-label': k, onclick: () => { ctx.sfx.tap(); ctx.haptic(); act({ type: 'pick', choice: k }); } }, e, h('small', k[0].toUpperCase() + k.slice(1))));
  const history = h('div.history');
  const el = h('div', top.el, arena, status, h('div.rps-picks', picks), history);
  let seen = 0, revealTimer = null, revealing = false, last = null, initialized = false;

  function draw(v) {
    if (revealing) return;
    mine.className = 'hand'; theirs.className = 'hand';
    mine.textContent = v.myPick ? E[v.myPick] : '❔';
    theirs.textContent = v.partnerLocked ? '🔒' : '❔';
    picks.forEach((b) => { const k = b.getAttribute('aria-label'); b.disabled = v.done || !!v.myPick; b.setAttribute('aria-pressed', String(v.myPick === k)); });
    put(status, v.done ? '' : v.myPick ? waiting(v.partnerLocked ? 'Revealing' : `Locked in! Waiting for ${partnerName(ctx)}`) : v.partnerLocked ? `${partnerName(ctx)} has locked in — your move!` : 'Choose your hand — it stays hidden until you both lock in.');
  }

  return {
    el,
    update(m) {
      const v = m.view; last = v;
      top.set(v.done ? 'Match over!' : `Round ${v.round} · first to ${v.target} · ${v.wins[ctx.meIdx]}–${v.wins[1 - ctx.meIdx]}`, !v.done && !v.myPick);
      put(history, ...v.history.map((r) => h('span', `${E[r.picks[ctx.meIdx]]} ${E[r.picks[1 - ctx.meIdx]]} ${r.winner === null ? '🤝' : r.winner === ctx.meIdx ? '✓' : '✗'}`)));
      if (initialized && v.history.length > seen) {
        const r = v.history[v.history.length - 1];
        revealing = true;
        mine.textContent = E[r.picks[ctx.meIdx]]; theirs.textContent = E[r.picks[1 - ctx.meIdx]];
        mine.className = `hand reveal${r.winner === ctx.meIdx ? ' win' : ''}`; theirs.className = `hand reveal${r.winner === 1 - ctx.meIdx ? ' win' : ''}`;
        status.textContent = r.winner === null ? 'Same hand — draw! Go again.' : r.winner === ctx.meIdx ? 'You win this round! ✨' : `${nameOf(ctx, r.winner)} wins this round`;
        picks.forEach((b) => { b.disabled = true; });
        (r.winner === ctx.meIdx ? ctx.sfx.win : ctx.sfx.move)();
        clearTimeout(revealTimer);
        revealTimer = setTimeout(() => { revealing = false; draw(last); }, v.done ? 999999 : 1700);
      }
      seen = v.history.length; initialized = true;
      draw(v);
    },
    destroy() { clearTimeout(revealTimer); },
  };
}
