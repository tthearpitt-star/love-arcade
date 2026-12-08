import { h } from '../lib/dom.js';
import { store } from '../lib/store.js';
import { empty } from '../lib/ui.js';
import { gameArt } from '../lib/art.js';
import { GAMES, GAME_MAP, CATEGORIES, CATEGORY_MAP } from '../shared/catalog.js';
import { gameCard, sectionTitle, playGame, favButton, backLink } from './components.js';

export async function library(ctx) {
  const page = h('div.page');
  const wrap = h('div', { class: store.isRegistered ? '' : 'section', style: store.isRegistered ? {} : { paddingTop: '20px' } }, page);
  ctx.el.append(wrap);
  const cat = ctx.query.get('category');
  if (cat === 'magic') { ctx.navigate('/duel', { replace: true }); return { title: 'Spell Duel' }; }
  const adult = GAMES.filter((g) => g.adult).sort((a, b) => b.popularity - a.popularity);
  const duel = GAME_MAP['spell-duel'];
  page.append(
    h('div.page-head.ad-head', h('span.eyebrow', '🔞 18+ only'), h('h1', '🔥 After Dark'), h('p.muted', CATEGORY_MAP.adult.blurb)),
    h('div.consent-note', h('span', '🤝'), h('p', h('b', 'Consent first, always. '), 'Each game only starts when BOTH of you switch on After Dark in your room. Skip or pass anything, any time.')),
    h('div.game-grid.lib', adult.map((g) => gameCard(g))),
    h('a.zone-card.magic.wide', { href: '/duel', style: { marginTop: '22px' } },
      h('span.zc-em', duel.emoji), h('h2', 'Need a breather? Spell Duel'), h('p', duel.description), h('span.zc-go', 'Enter the arena →')));
  return { title: 'After Dark' };
}

export async function detail(ctx) {
  const game = GAME_MAP[ctx.params.gameId];
  const page = h('div.page', { style: store.isRegistered ? {} : { paddingTop: '20px', maxWidth: '920px' } });
  ctx.el.append(page);
  if (!game) {
    page.append(empty('🧭', 'Game not found', 'That game doesn\'t exist (yet!).', h('a.btn.btn-primary', { href: '/games' }, 'Browse games')));
    return { title: 'Not found' };
  }
  const cat = CATEGORY_MAP[game.category];
  const playBtn = game.live
    ? h('button.btn.btn-dark.btn-lg', { onclick: (e) => playGame(game, e.currentTarget) }, store.isRegistered ? '💌 Play with your partner' : store.isGuest ? 'Back to my room' : 'Sign up to play')
    : h('button.btn.btn-lg', { disabled: true }, '⏳ Coming soon');
  const fav = favButton(game);
  page.append(
    backLink(game.duel ? '/duel' : '/games', game.duel ? 'Spell Duel' : 'After Dark'),
    h('div.grid.detail-grid', { style: { marginTop: '8px' } },
      h('div.detail-hero', { style: { position: 'relative' } }, fav, gameArt(game)),
      h('div',
        h('div.row.wrap', { style: { gap: '6px', marginBottom: '8px' } },
          h('a.pill', { href: game.duel ? '/duel' : '/games', style: { textDecoration: 'none' } }, `${cat.emoji} ${cat.name}`),
          h('span.pill.pill-sky', '👥 2 players'), h('span.pill.pill-mint', `⏱ ~${game.duration} min`),
          game.live ? h('span.pill.pill-mint', '● Playable now') : h('span.pill.pill-soon', 'Coming soon')),
        h('h1', `${game.emoji} ${game.name}`),
        h('p', { style: { fontSize: '1.08rem', fontWeight: 600 } }, game.description),
        game.rules ? [h('h3', 'How to play'), h('ol.rules', game.rules.map((r) => h('li', r)))]
          : h('div.empty', { style: { textAlign: 'left' } }, h('b', 'In the workshop 🛠️'), h('p', { style: { margin: '6px 0 0' } }, 'This game is being built and isn\'t playable yet. Meanwhile, try one of the live games below!')),
        game.adult ? h('p.tiny.muted', { style: { fontWeight: 700 } }, '🔞 Starts only when both of you confirm you\'re 18+ and opt in.') : null,
        h('div', { style: { marginTop: '18px', display: 'flex', gap: '10px', flexWrap: 'wrap' } }, playBtn,
          game.duel ? h('a.btn.btn-lg', { href: '/duel' }, '🤖 Practise vs robot') : null))),
    sectionTitle(game.duel ? '🔥 Also tonight' : `More in ${cat.name}`),
    h('div.scroller', GAMES.filter((g) => g.adult && g.id !== game.id).map((g) => gameCard(g))),
  );
  return { title: game.name };
}
