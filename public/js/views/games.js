import { h, icon, clear, put, append } from '../lib/dom.js';
import { get } from '../lib/api.js';
import { store } from '../lib/store.js';
import { empty } from '../lib/ui.js';
import { gameArt } from '../lib/art.js';
import { GAMES, GAME_MAP, CATEGORIES, CATEGORY_MAP } from '../shared/catalog.js';
import { gameCard, sectionTitle, playGame, favButton, backLink } from './components.js';

export async function library(ctx) {
  const state = {
    q: ctx.query.get('q') || '',
    cat: ctx.query.get('category') || 'all',
    sort: 'popular',
  };
  const page = h('div.page');
  const wrap = h('div', { class: store.isRegistered ? '' : 'section', style: store.isRegistered ? {} : { paddingTop: '20px' } }, page);
  ctx.el.append(wrap);

  const search = h('input.input', { type: 'search', placeholder: 'Search games…', value: state.q, 'aria-label': 'Search games' });
  const sort = h('select.input', { 'aria-label': 'Sort games' },
    h('option', { value: 'popular' }, 'Most popular'), h('option', { value: 'az' }, 'A → Z'), h('option', { value: 'short' }, 'Shortest first'), h('option', { value: 'playable' }, 'Playable first'));
  const chips = h('div.chips', { role: 'toolbar', 'aria-label': 'Filter by category' });
  const sections = h('div');
  const results = h('div');

  let recent = [];
  if (store.isRegistered) get('/api/dashboard').then((d) => { recent = d.recentlyPlayed; renderSections(); }).catch(() => {});

  function renderChips() {
    put(chips, 
      h('button.chip', { 'aria-pressed': String(state.cat === 'all'), onclick: () => { state.cat = 'all'; update(); } }, '🌈 All'),
      ...CATEGORIES.map((c) => h('button.chip', { 'aria-pressed': String(state.cat === c.id), onclick: () => { state.cat = c.id; update(); } }, `${c.emoji} ${c.name}`)));
    requestAnimationFrame(() => { const on = chips.querySelector('[aria-pressed="true"]'); if (on) chips.scrollTo({ left: chips.scrollLeft + on.getBoundingClientRect().left - chips.getBoundingClientRect().left - (chips.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' }); });
  }

  function renderSections() {
    clear(sections);
    if (state.q || state.cat !== 'all') return;
    const favs = [...store.favourites].map((id) => GAME_MAP[id]).filter(Boolean);
    const rec = recent.map((id) => GAME_MAP[id]).filter(Boolean);
    append(sections, [
      sectionTitle('✨ Featured'), h('div.scroller', GAMES.filter((g) => g.featured).map((g) => gameCard(g))),
      favs.length ? [sectionTitle('💗 Your favourites'), h('div.scroller', favs.map((g) => gameCard(g)))] : null,
      rec.length ? [sectionTitle('🕹️ Recently played'), h('div.scroller', rec.map((g) => gameCard(g)))] : null,
      sectionTitle('🆕 New: Funny Zone 🤪'), h('div.scroller', GAMES.filter((g) => g.isNew).map((g) => gameCard(g))),
    ]);
  }

  function renderResults() {
    const q = state.q.trim().toLowerCase();
    let list = GAMES.filter((g) => (state.cat === 'all' || g.category === state.cat) &&
      (!q || g.name.toLowerCase().includes(q) || g.description.toLowerCase().includes(q) || CATEGORY_MAP[g.category].name.toLowerCase().includes(q)));
    const sorters = {
      popular: (a, b) => b.popularity - a.popularity,
      az: (a, b) => a.name.localeCompare(b.name),
      short: (a, b) => a.duration - b.duration,
      playable: (a, b) => Number(b.live) - Number(a.live) || b.popularity - a.popularity,
    };
    list = list.sort(sorters[state.sort]);
    const title = state.cat === 'all' ? (q ? `Results for “${state.q}”` : '🎮 All games') : `${CATEGORY_MAP[state.cat].emoji} ${CATEGORY_MAP[state.cat].name}`;
    put(results, 
      sectionTitle(title, null),
      state.cat !== 'all' ? h('p.muted', { style: { marginTop: '-6px' } }, CATEGORY_MAP[state.cat].blurb) : null,
      list.length ? h('div.game-grid.lib', list.map((g) => gameCard(g)))
        : empty('🔍', 'No games found', 'Try another search or category.', h('button.btn.btn-primary', { onclick: () => { state.q = ''; search.value = ''; state.cat = 'all'; update(); } }, 'Clear filters')));
  }

  function update() {
    const params = new URLSearchParams();
    if (state.q) params.set('q', state.q);
    if (state.cat !== 'all') params.set('category', state.cat);
    history.replaceState({}, '', `/games${params.toString() ? `?${params}` : ''}`);
    renderChips(); renderSections(); renderResults();
  }

  let t;
  search.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { state.q = search.value; update(); }, 150); });
  sort.addEventListener('change', () => { state.sort = sort.value; renderResults(); });

  page.append(
    h('div.page-head', h('h1', 'Game library'), h('p.muted', GAMES.every((g) => g.live) ? `${GAMES.length} games across ${CATEGORIES.length} zones — every one playable with your person 💗` : `${GAMES.filter((g) => g.live).length} games ready to play · ${GAMES.length} in the arcade`)),
    h('div.toolbar', h('div.search', icon('search'), search), sort),
    chips, sections, results);
  update();
  return { title: 'Explore games' };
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
    backLink('/games', 'All games'),
    h('div.grid.detail-grid', { style: { marginTop: '8px' } },
      h('div.detail-hero', { style: { position: 'relative' } }, fav, gameArt(game)),
      h('div',
        h('div.row.wrap', { style: { gap: '6px', marginBottom: '8px' } },
          h('a.pill', { href: `/games?category=${cat.id}`, style: { background: cat.tint, textDecoration: 'none' } }, `${cat.emoji} ${cat.name}`),
          h('span.pill.pill-sky', '👥 2 players'), h('span.pill.pill-mint', `⏱ ~${game.duration} min`),
          game.live ? h('span.pill.pill-mint', '● Playable now') : h('span.pill.pill-soon', 'Coming soon')),
        h('h1', `${game.emoji} ${game.name}`),
        h('p', { style: { fontSize: '1.08rem', fontWeight: 600 } }, game.description),
        game.rules ? [h('h3', 'How to play'), h('ol.rules', game.rules.map((r) => h('li', r)))]
          : h('div.empty', { style: { textAlign: 'left' } }, h('b', 'In the workshop 🛠️'), h('p', { style: { margin: '6px 0 0' } }, 'This game is being built and isn\'t playable yet. Meanwhile, try one of the live games below!')),
        h('div', { style: { marginTop: '18px', display: 'flex', gap: '10px', flexWrap: 'wrap' } }, playBtn))),
    sectionTitle(`More in ${cat.name}`),
    h('div.scroller', GAMES.filter((g) => g.category === game.category && g.id !== game.id).sort((a, b) => Number(b.live) - Number(a.live)).map((g) => gameCard(g))),
  );
  return { title: game.name };
}
