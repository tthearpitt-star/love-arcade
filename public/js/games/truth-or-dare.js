import { h, put, sender, banner, nameOf, partnerName, avatarEl } from './common.js';

const PACK = { romantic: '💗 Romantic', midnight: '🌑 Midnight', spicy: '🌶️ Spicy', wild: '🔥 Wild', custom: '✍️ Custom' };

export default function truthOrDare(ctx) {
  const act = sender(ctx);
  const top = banner();
  const body = h('div');
  const el = h('div', top.el, body);
  let lastKey = '';
  return {
    el,
    update(m) {
      const v = m.view;
      const key = JSON.stringify([v.turnNo, v.phase, v.card?.id, v.skips, v.hearts, v.done]);
      if (key === lastKey) return;
      if (lastKey && v.yourTurn && v.phase === 'choose') { ctx.sfx.turn(); ctx.haptic(20); }
      lastKey = key;
      const turnName = nameOf(ctx, v.turn);
      top.set(v.done ? 'Game over' : `Turn ${Math.min(v.turnNo, v.turnsTotal)} of ${v.turnsTotal} · ${v.yourTurn ? 'Your turn!' : `${turnName}'s turn`}`, v.yourTurn && !v.done);
      const hearts = h('div.row', { style: { justifyContent: 'center', gap: '16px', fontWeight: 800, marginBottom: '14px' } },
        ...[0, 1].map((i) => h('span.row', { style: { gap: '6px' } }, avatarEl(ctx.players[i].avatar, 28), `${nameOf(ctx, i)}: ${v.hearts[i]} 💗`)));
      const packs = h('p.center.tiny.muted', { style: { fontWeight: 800 } }, `Decks: ${v.packs.map((p) => PACK[p]).join(' · ')}`);
      if (v.done) { put(body, hearts, h('p.center.muted', 'Thanks for playing! 💞')); return; }
      let main;
      if (v.phase === 'choose') {
        main = v.yourTurn
          ? h('div.tod-pick',
            h('button', { style: { background: 'linear-gradient(160deg, var(--sky-t), var(--lavender))' }, onclick: () => { ctx.sfx.tap(); act({ type: 'choose', kind: 'truth' }); } }, h('span', '💭'), 'Truth'),
            h('button', { style: { background: 'linear-gradient(160deg, var(--pink-t), var(--peach))' }, onclick: () => { ctx.sfx.tap(); act({ type: 'choose', kind: 'dare' }); } }, h('span', '🔥'), 'Dare'))
          : h('div.tod-card', { class: 'truth', style: { background: 'var(--cream)' } }, h('div', { style: { fontSize: '44px' } }, '🤔'), h('div.text', `${turnName} is choosing truth or dare…`));
      } else {
        const c = v.card;
        main = h('div',
          h('div.tod-card', { class: `${c.kind} pack-${c.pack}` },
            h('div.kind', c.kind === 'truth' ? '💭 Truth' : '🔥 Dare'),
            h('div.text', c.text),
            h('div.tiny', { style: { fontWeight: 800, opacity: 0.8 } }, `${PACK[c.pack] || ''}${c.author ? ` · by ${c.author}` : ''} · for ${v.yourTurn ? 'you' : turnName}`)),
          v.yourTurn
            ? h('div', { style: { display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap', marginTop: '16px' } },
              h('button.btn', { disabled: v.skips[ctx.meIdx] <= 0, onclick: () => act({ type: 'skip' }) }, `⏭ Skip (${v.skips[ctx.meIdx]} left)`),
              h('button.btn.btn-ghost', { onclick: () => act({ type: 'pass' }) }, 'Pass'),
              h('p.waiting-note', { style: { width: '100%' } }, `${partnerName(ctx)} taps “Done” when you've answered or done it 💗`))
            : h('div.center', { style: { marginTop: '16px' } },
              h('button.btn.btn-dark.btn-lg', { onclick: () => { ctx.sfx.win(); act({ type: 'done' }); } }, `💗 Done — give ${turnName} a heart`),
              h('p.tiny.muted', { style: { marginTop: '8px', fontWeight: 700 } }, 'Only tap once they\'ve answered or completed it.')));
      }
      put(body, hearts, main, h('div', { style: { height: '14px' } }), packs,
        h('div.center', h('button.btn.btn-ghost.btn-sm', { onclick: () => act({ type: 'end' }) }, 'End game early')));
    },
    destroy() {},
  };
}
