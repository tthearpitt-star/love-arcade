import { h, clear, put } from '../lib/dom.js';
import { avatarEl } from '../lib/ui.js';

// Every renderer: (ctx) => ({ el, update(match), destroy() })
// ctx: { meIdx, players: [{id, username, avatar}], act(action) -> Promise, serverNow(), toast, sfx, haptic }

export const nameOf = (ctx, idx) => (idx === ctx.meIdx ? 'You' : ctx.players[idx]?.username || 'Partner');
export const partnerName = (ctx) => ctx.players[1 - ctx.meIdx]?.username || 'your partner';

export function sender(ctx) {
  let pending = false;
  return async function act(action, { onWrong, silent } = {}) {
    if (pending) return false;
    pending = true;
    try { await ctx.act(action); return true; }
    catch (e) {
      if (e.code === 'wrong' && onWrong) onWrong(e);
      else if (e.code !== 'duplicate' && !silent) { ctx.toast(e.message, e.code === 'offline' ? 'warn' : 'error'); ctx.sfx.wrong(); }
      return false;
    } finally { pending = false; }
  };
}

export function banner() {
  const span = h('span');
  const el = h('div.turn-banner', span);
  return { el, set(text, you = false) { span.textContent = text; span.className = you ? 'you' : ''; } };
}

export function dots(i, total) {
  return h('div.progress-dots', { 'aria-label': `Question ${Math.min(i + 1, total)} of ${total}` }, Array.from({ length: total }, (_, k) => h('i', { class: k < i ? 'done' : k === i ? 'cur' : '' })));
}

export function scoreLine(ctx, scores, label = 'pts') {
  return h('div.row.score-line', { style: { justifyContent: 'center', gap: '18px', margin: '4px 0 12px', fontWeight: 800 } },
    ...[0, 1].map((i) => h('span.row', { style: { gap: '6px' } }, avatarEl(ctx.players[i]?.avatar, 26), `${nameOf(ctx, i)}: ${scores[i]} ${label}`)));
}

export function waiting(text) { return h('p.waiting-note', text, h('span.dots')); }

// Animated deadline bar driven by server time.
export function timerBar(ctx) {
  const fill = h('i');
  const el = h('div.timer', { role: 'timer' }, fill);
  let raf, deadline = null, total = 1, lastSec = null;
  const loop = () => {
    if (deadline) {
      const left = Math.max(0, deadline - ctx.serverNow());
      fill.style.transform = `scaleX(${left / total})`;
      const sec = Math.ceil(left / 1000);
      if (sec <= 5 && sec > 0 && sec !== lastSec) { lastSec = sec; ctx.sfx.tick(); }
      el.setAttribute('aria-label', `${sec} seconds left`);
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return {
    el,
    set(dl, totalMs) { el.hidden = !dl; if (dl !== deadline) { deadline = dl; total = totalMs; lastSec = null; } },
    destroy() { cancelAnimationFrame(raf); },
  };
}

export function nextButton(act, view) {
  if (view.waitingNext) return waiting('Waiting for your partner');
  return h('div.center', { style: { marginTop: '14px' } }, h('button.btn.btn-dark', { onclick: (e) => { e.currentTarget.disabled = true; act({ type: 'next' }); } }, view.done ? 'See results' : 'Next →'));
}

export { h, clear, put, avatarEl };

// Tap-to-answer grid shared by the quiz games. `reveal` = { correct, picks: [p0, p1] }.
export function optionGrid(ctx, { options, myPick = null, locked = false, reveal = null, onPick, cols = 2 }) {
  return h('div.opt-grid.mc', { style: cols === 1 ? { gridTemplateColumns: '1fr' } : null }, options.map((o, i) => {
    let cls = '';
    if (reveal) cls = i === reveal.correct ? 'answer' : reveal.picks.includes(i) ? 'guess-wrong' : 'faded';
    const who = reveal ? [0, 1].filter((p) => reveal.picks[p] === i).map((p) => avatarEl(ctx.players[p]?.avatar, 24)) : [];
    return h('button', {
      class: cls, 'aria-pressed': String(myPick === i && !reveal), disabled: !!reveal || locked || myPick !== null,
      onclick: () => { ctx.sfx.tap(); ctx.haptic(10); onPick(i); },
    }, h('span.opt-text', o), who.length ? h('span.who-mini', who) : null);
  }));
}
