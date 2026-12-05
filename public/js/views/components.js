import { h, icon } from '../lib/dom.js';
import { gameArt } from '../lib/art.js';
import { store } from '../lib/store.js';
import { post, put, del } from '../lib/api.js';
import { toast, busy } from '../lib/ui.js';
import { go } from '../lib/nav.js';
import { CATEGORY_MAP } from '../shared/catalog.js';

export async function playGame(game, btn) {
  if (!game.live) return toast(`${game.name} is coming soon ✨`, 'info');
  if (store.isGuest && store.me.guestRoomId) return go(`/room/${store.me.guestRoomId}`);
  if (!store.isRegistered) return go(`/signup?next=${encodeURIComponent(`/games/${game.id}`)}`);
  const run = async () => {
    try {
      const r = await post('/api/rooms', { gameId: game.id });
      go(`/room/${r.roomId}?new=1`);
    } catch (e) { toast(e.message, 'error'); }
  };
  return btn ? busy(btn, run) : run();
}

export function favButton(game) {
  if (!store.isRegistered) return null;
  const on = () => store.favourites.has(game.id);
  const btn = h('button.fav-btn', { 'aria-pressed': String(on()), 'aria-label': `${on() ? 'Remove' : 'Add'} ${game.name} ${on() ? 'from' : 'to'} favourites` }, on() ? '💗' : '🤍');
  btn.addEventListener('click', async (e) => {
    e.preventDefault(); e.stopPropagation();
    const next = !on();
    next ? store.favourites.add(game.id) : store.favourites.delete(game.id);
    btn.textContent = next ? '💗' : '🤍'; btn.setAttribute('aria-pressed', String(next));
    btn.setAttribute('aria-label', `${next ? 'Remove' : 'Add'} ${game.name} ${next ? 'from' : 'to'} favourites`);
    try { next ? await put(`/api/favourites/${game.id}`) : await del(`/api/favourites/${game.id}`); if (next) toast(`${game.name} added to favourites`, 'success', 1800); }
    catch (err) { next ? store.favourites.delete(game.id) : store.favourites.add(game.id); btn.textContent = !next ? '💗' : '🤍'; toast(err.message, 'error'); }
  });
  return btn;
}

export function gameCard(game) {
  const cat = CATEGORY_MAP[game.category];
  const playBtn = game.live
    ? h('button.btn.btn-primary.btn-sm', { onclick: (e) => playGame(game, e.currentTarget) }, '▶ Play')
    : h('button.btn.btn-sm', { disabled: true, 'aria-disabled': 'true' }, 'Coming soon');
  return h('article.game-card', { class: game.live ? '' : 'soon' },
    favButton(game),
    !game.live ? h('span.pill.pill-soon.soon-ribbon', '⏳ Coming soon') : game.isNew ? h('span.pill.pill-peach.soon-ribbon', '✨ New') : null,
    h('a.art', { href: `/games/${game.id}`, tabindex: '-1', 'aria-hidden': 'true' }, gameArt(game)),
    h('div.body',
      h('div.meta', h('span.pill', { style: { background: cat.tint } }, `${cat.emoji} ${cat.name}`), game.adult ? h('span.pill.pill-adult', '🔞 18+') : h('span.pill.pill-sky', '👥 2'), h('span.pill.pill-mint', `⏱ ${game.duration} min`)),
      h('h3', h('a', { href: `/games/${game.id}` }, game.name)),
      h('p', game.description),
      h('div.foot', playBtn, h('a.btn.btn-ghost.btn-sm', { href: `/games/${game.id}`, 'aria-label': `${game.name} details` }, 'Details'))));
}

export function sectionTitle(title, link) {
  return h('div.section-title', h('h2', title), link && h('a', { href: link.href }, link.label));
}

export function progressBar(pct) { return h('div.xpbar', { role: 'progressbar', 'aria-valuenow': String(pct), 'aria-valuemin': '0', 'aria-valuemax': '100' }, h('i', { style: { width: `${pct}%` } })); }

export function backLink(href, label = 'Back') {
  return h('a.btn.btn-ghost.btn-sm', { href, style: { paddingLeft: '4px' } }, icon('back'), label);
}
