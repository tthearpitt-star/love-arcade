// 🔥 After Dark renderers (18+): Fantasy Match, Spicy Dice and Strip Spinner.
import { h, put, sender, banner, partnerName, waiting, scoreLine } from './common.js';

const changed = () => { let last = ''; return (key) => { if (key === last) return false; last = key; return true; }; };

// ======================= Fantasy Match =======================
// One card at a time; tap a button or swipe (right = yes, left = no, up = maybe).
export const fantasyUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const body = h('div'); const fresh = changed(); let busy = false;
  async function answer(v, card) {
    if (busy) return; busy = true;
    if (card) card.classList.add(v === 2 ? 'fly-right' : v === 0 ? 'fly-left' : 'fly-up');
    ctx.sfx.tap(); ctx.haptic(v === 2 ? [10, 30, 10] : 8);
    await new Promise((r) => setTimeout(r, card ? 180 : 0));
    await act({ type: 'answer', v }); busy = false;
  }
  function swipeable(card) {
    let x0 = 0, y0 = 0, dx = 0, dy = 0, on = false;
    card.addEventListener('pointerdown', (e) => { on = true; x0 = e.clientX; y0 = e.clientY; dx = dy = 0; card.setPointerCapture?.(e.pointerId); card.style.transition = 'none'; });
    card.addEventListener('pointermove', (e) => { if (!on) return; dx = e.clientX - x0; dy = e.clientY - y0; card.style.transform = `translate(${dx}px, ${Math.min(0, dy)}px) rotate(${dx / 18}deg)`; card.dataset.lean = dx > 40 ? 'yes' : dx < -40 ? 'no' : dy < -40 ? 'maybe' : ''; });
    const end = () => {
      if (!on) return; on = false; card.style.transition = ''; card.style.transform = '';
      if (dx > 80) answer(2, card); else if (dx < -80) answer(0, card); else if (dy < -80) answer(1, card); else card.dataset.lean = '';
    };
    card.addEventListener('pointerup', end); card.addEventListener('pointercancel', end);
    return card;
  }
  return {
    el: h('div', top.el, body),
    update(m) {
      const v = m.view;
      if (!fresh(JSON.stringify([v.answered, v.partnerAnswered, v.done]))) return;
      top.set(v.done ? `💞 ${v.matches.length} match${v.matches.length === 1 ? '' : 'es'}!` : `🔒 Private · ${v.answered}/${v.total} · ${partnerName(ctx)} ${v.partnerAnswered}/${v.total}`, !v.done && !!v.item);
      if (v.done) {
        if (!v.matches.length) return put(body, h('div.center', h('div.big-emoji', '🙈'), h('h3', 'No matches this time'), h('p.muted', 'Try again with new ideas — tastes change! 😉')));
        ctx.sfx.giggle();
        const label = { both: '🔥 You both said YES', 'yes-maybe': '😏 Yes + maybe', 'both-maybe': '🤔 You\'re both curious' };
        return put(body, h('p.center.muted', { style: { fontWeight: 800 } }, 'Only mutual answers are shown. Every "no" stays secret.'),
          h('div.fz-list', v.matches.map((x) => h('div.fz-match', { class: x.level }, h('span.fz-emoji', x.emoji), h('div.grow', h('b', x.text), h('small', label[x.level]))))));
      }
      if (!v.item) return put(body, h('div.center.big-emoji.bob', '💞'), waiting(`All answered! Waiting for ${partnerName(ctx)}`));
      const card = swipeable(h('div.fz-card', h('span.fz-big', v.item.emoji), h('div.fz-text', v.item.text), h('div.fz-hint', '← no · ↑ maybe · yes →')));
      put(body,
        h('div.fz-progress', h('i', { style: { width: `${(v.answered / v.total) * 100}%` } })),
        card,
        h('div.fz-btns',
          h('button.fz-btn.no', { 'aria-label': 'No', onclick: () => answer(0, card) }, '❌', h('small', 'No')),
          h('button.fz-btn.maybe', { 'aria-label': 'Maybe', onclick: () => answer(1, card) }, '🤔', h('small', 'Maybe')),
          h('button.fz-btn.yes', { 'aria-label': 'Yes', onclick: () => answer(2, card) }, '🔥', h('small', 'Yes'))),
        v.answered ? h('div.center', h('button.btn.btn-ghost.btn-sm', { onclick: () => act({ type: 'undo' }) }, '↩ Undo last')) : null);
    },
    destroy() {},
  };
};

// ======================= Spicy Dice =======================
export const spicyDiceUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const body = h('div'); const fresh = changed(); let lastRoll = '';
  return {
    el: h('div', top.el, body),
    update(m) {
      const v = m.view;
      if (!fresh(JSON.stringify([v.turnNo, v.phase, v.roll, v.done]))) return;
      top.set(v.done ? 'That\'s hot. 🔥' : `Roll ${Math.min(v.turnNo, v.total)}/${v.total} · ${v.yourTurn ? 'your roll' : `${partnerName(ctx)}'s roll`}`, v.yourTurn && v.phase === 'roll');
      const score = scoreLine(ctx, v.hearts, '🔥');
      if (v.done) return put(body, score, h('div.list', v.history.map((x) => h('div.list-item', h('div.grow', h('div.title', { style: { whiteSpace: 'normal' } }, `${x.by === ctx.meIdx ? 'You' : partnerName(ctx)}: ${x.text}`)), h('span', x.done ? '🔥' : '⏭')))));
      const rk = JSON.stringify(v.roll); const newRoll = v.roll && rk !== lastRoll; lastRoll = rk;
      if (newRoll) { ctx.sfx.boing(); ctx.haptic([10, 40, 10]); }
      const die = (label, text, k) => h('div.sdie', { class: newRoll ? 'roll' : '', style: newRoll ? { animationDelay: `${k * 120}ms` } : null }, h('small', label), h('b', text || '🎲'));
      const dice = h('div.sdice', die('Action', v.roll?.action, 0), die('Where', v.roll?.place, 1), die('How long', v.roll?.time, 2));
      let actions;
      if (v.phase === 'roll') actions = v.yourTurn ? h('div.center', h('button.btn.btn-dark.btn-lg.roll-btn', { onclick: () => { ctx.sfx.tap(); act({ type: 'roll' }); } }, '🎲 Roll the dice')) : waiting(`${partnerName(ctx)} is rolling`);
      else if (v.yourTurn) actions = h('div.center', h('p.dare-line', 'Your move… 😏'), h('button.btn.btn-ghost.btn-sm', { disabled: v.rerolled, onclick: () => act({ type: 'reroll' }) }, v.rerolled ? 'Re-roll used' : '🔄 Re-roll (1)'), h('p.waiting-note', `${partnerName(ctx)} taps 🔥 when you've done it`));
      else actions = h('div', h('p.center.dare-line', `Did ${partnerName(ctx)} do it?`), h('div.row', { style: { justifyContent: 'center', gap: '10px' } },
        h('button.btn.btn-dark.btn-lg', { onclick: () => { ctx.sfx.win(); act({ type: 'confirm', done: true }); } }, '🔥 Done!'), h('button.btn', { onclick: () => act({ type: 'confirm', done: false }) }, '⏭ Skip')));
      put(body, score, dice, actions);
    },
    destroy() {},
  };
};

// ======================= Strip Spinner =======================
export const spinnerWheelUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const body = h('div'); const fresh = changed();
  const wheel = h('div.wheel'); const pointer = h('div.wheel-pointer', '▼');
  let built = false, spins = 0, angle = 0, timer = 0;
  function build(slots) {
    if (built) return; built = true;
    const n = slots.length, step = 360 / n;
    wheel.style.background = `conic-gradient(${slots.map((s, i) => `${s.color} ${i * step}deg ${(i + 1) * step}deg`).join(', ')})`;
    put(wheel, ...slots.map((s, i) => h('span.wheel-label', { style: { transform: `rotate(${i * step + step / 2}deg)` } }, s.emoji)));
  }
  return {
    el: h('div', top.el, body),
    update(m) {
      const v = m.view; build(v.slots);
      if (!fresh(JSON.stringify([v.turnNo, v.phase, v.spins, v.done]))) return;
      top.set(v.done ? 'Game over 😈' : `Spin ${Math.min(v.turnNo, v.total)}/${v.total} · ${v.yourTurn ? 'your spin' : `${partnerName(ctx)}'s spin`}`, v.yourTurn && v.phase === 'spin');
      const score = h('p.center.tiny.muted', { style: { fontWeight: 800 } }, `🔥 You ${v.hearts[ctx.meIdx]} · ${partnerName(ctx)} ${v.hearts[1 - ctx.meIdx]}   👕 clothes lost: you ${v.stripped[ctx.meIdx]} · ${partnerName(ctx)} ${v.stripped[1 - ctx.meIdx]}`);
      if (v.done) return put(body, score, h('div.list', v.history.map((x) => h('div.list-item', h('div.grow', h('div.title', { style: { whiteSpace: 'normal' } }, `${x.by === ctx.meIdx ? 'You' : partnerName(ctx)}: ${x.label}`)), h('span', x.chicken ? '🐔' : x.done ? '🔥' : '🍀')))));
      const step = 360 / v.slots.length;
      const result = () => {
        const slot = v.slots[v.slot];
        let actions;
        if (v.phase === 'lucky') actions = h('div.center', h('p.dare-line', '🍀 Lucky! Nothing to do.'), h('button.btn.btn-dark', { onclick: () => act({ type: 'confirm' }) }, 'Next spin →'));
        else if (v.yourTurn) actions = h('div.center', h('p.waiting-note', `${partnerName(ctx)} taps 🔥 when you've done it`), h('button.btn.btn-ghost.btn-sm', { onclick: () => act({ type: 'chicken' }) }, '🐔 Chicken out'));
        else actions = h('div.row', { style: { justifyContent: 'center', gap: '10px' } }, h('button.btn.btn-dark.btn-lg', { onclick: () => { ctx.sfx.win(); act({ type: 'confirm' }); } }, '🔥 Done!'));
        return h('div', h('div.spin-card', { style: `--c:${slot.color}` }, h('div.kind', `${slot.emoji} ${slot.label}`), v.card ? h('div.spin-text', v.card) : null,
          h('small', `for ${v.yourTurn ? 'you' : partnerName(ctx)}`)), actions);
      };
      const after = h('div');
      if (v.phase === 'spin') put(after, v.yourTurn ? h('div.center', h('button.btn.btn-dark.btn-lg.roll-btn', { onclick: () => { ctx.sfx.tap(); act({ type: 'spin' }); } }, '🎡 Spin!')) : waiting(`${partnerName(ctx)} is about to spin`));
      put(body, score, h('div.wheel-wrap', pointer, wheel), after);
      if (v.spins !== spins && v.slot !== null) {
        spins = v.spins;
        // Land the pointer (top) in the middle of the chosen slice.
        const target = 360 - (v.slot * step + step / 2);
        angle = angle - (angle % 360) + 360 * 5 + target;
        wheel.style.transform = `rotate(${angle}deg)`;
        clearTimeout(timer);
        if (v.phase !== 'spin') {
          ctx.sfx.whoosh();
          timer = setTimeout(() => { put(after, result()); ctx.sfx.boing(); ctx.haptic([20, 40, 20]); }, 2600);
        }
      } else if (v.phase !== 'spin') put(after, result());
    },
    destroy() { clearTimeout(timer); },
  };
};
