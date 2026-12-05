import { h, icon, clear, timeAgo, put, append } from '../lib/dom.js';
import { get } from '../lib/api.js';
import { store } from '../lib/store.js';
import { avatarEl, empty, errorState } from '../lib/ui.js';
import { GAMES, GAME_MAP, CATEGORIES } from '../shared/catalog.js';
import { gameCard, sectionTitle, progressBar } from './components.js';
import { installCard } from '../lib/pwa.js';

export default async function home(ctx) {
  const root = h('div.page');
  ctx.el.append(root);
  root.append(h('div.skeleton', { style: { height: '220px', borderRadius: '32px', marginTop: '10px' } }), h('div', { style: { height: '16px' } }), h('div.skeleton', { style: { height: '130px' } }));
  async function load() {
    try {
      const d = await get('/api/dashboard');
      store.me = { ...store.me, user: d.user, progress: d.progress, unread: d.unread };
      store.favourites = new Set(d.favourites);
      put(root, ...render(d));
    } catch (e) { put(root, errorState(e, load)); }
  }
  await load();
  return { title: 'Home' };
}

function render(d) {
  const p = d.progress;
  const active = d.activeRooms[0];
  const favs = d.favourites.map((id) => GAME_MAP[id]).filter(Boolean);
  const recent = d.recentlyPlayed.map((id) => GAME_MAP[id]).filter(Boolean);
  const search = h('input.input', { type: 'search', placeholder: 'Search games…', 'aria-label': 'Search games' });
  const searchForm = h('form.search', { role: 'search', onsubmit: (e) => { e.preventDefault(); history.pushState({}, '', `/games?q=${encodeURIComponent(search.value)}`); dispatchEvent(new PopStateEvent('popstate')); } }, icon('search'), search);

  return [
    h('section.welcome', { style: { marginTop: '6px' } },
      h('span.deco', { 'aria-hidden': 'true' }, '💗'),
      h('div.row', avatarEl(d.user.avatar, 60), h('div', h('h1', `Welcome back, ${d.user.username}! 💗`), h('div.muted', { style: { fontWeight: 700 } }, `Level ${p.level} · ${p.xpInto}/${p.xpNeeded} XP to level ${p.level + 1}`))),
      progressBar(p.xpPct),
      h('div.stat-row',
        h('div.stat', h('b', `Lv ${p.level}`), h('span', 'Level')),
        h('div.stat', h('b', `🪙 ${p.coins}`), h('span', 'Coins')),
        h('div.stat', h('b', `🔥 ${p.streakDays}`), h('span', 'Day streak')))),

    installCard(),
    h('a.promo-card', { href: '/games/whodunit' },
      h('span.promo-em', { 'aria-hidden': 'true' }, '🔍'),
      h('div.grow', h('span.new-tag', 'NEW'), h('b', ' Solve a murder mystery together!'), h('div.tiny', 'Whodunit, Mystery Riddles, Riddle Rush, Reversi + more. Every game is tap-only — no typing.')),
      h('span.promo-go', { 'aria-hidden': 'true' }, '→')),

    h('div.action-grid', { style: { marginTop: '16px' } },
      action('/room/create', '💌', 'CREATE PRIVATE ROOM', 'Invite your person', 'var(--pink-t)'),
      action('/join', '🔑', 'JOIN WITH ROOM CODE', 'Got a code? Hop in', 'var(--lavender-t)'),
      action('/games', '🎮', 'EXPLORE GAMES', `${GAMES.length} games`, 'var(--mint-t)'),
      active
        ? action(`/room/${active.id}`, '▶️', 'CONTINUE PLAYING', active.partner ? `with ${active.partner.username}` : `Room ${active.code}`, 'var(--peach-t)')
        : action('/room/create', '▶️', 'CONTINUE PLAYING', 'No open rooms yet', 'var(--peach-t)')),

    h('div.card', { style: { marginTop: '16px' } },
      h('div.daily',
        h('div.em', p.daily.icon),
        h('div', { style: { flex: 1 } },
          h('div.row-between', h('b', 'Daily challenge'), p.daily.done ? h('span.pill.pill-mint', '✓ Done') : h('span.pill.pill-peach', `+${p.daily.reward.xp} XP · +${p.daily.reward.coins} 🪙`)),
          h('div', { style: { fontWeight: 700, margin: '2px 0 8px' } }, p.daily.title),
          progressBar(Math.round((p.daily.progress / p.daily.goal) * 100)),
          h('div.tiny.muted', { style: { marginTop: '4px', fontWeight: 700 } }, `${p.daily.progress}/${p.daily.goal}`)))),

    d.activeRooms.length ? [sectionTitle('Your open rooms'), h('div.list', d.activeRooms.map((r) => h('a.list-item', { href: `/room/${r.id}` },
      r.partner ? avatarEl(r.partner.avatar, 42, { online: r.partner.online }) : h('span.avatar', { style: { '--size': '42px', background: 'var(--cream)' } }, '💌'),
      h('div.grow', h('div.title', r.partner ? `With ${r.partner.username}` : 'Waiting for your partner'), h('div.sub', `${r.code} · ${r.gameId ? GAME_MAP[r.gameId].name : 'No game picked'} · ${timeAgo(r.lastActiveAt)}`)),
      h('span.btn.btn-sm.btn-primary', 'Open'))))] : null,

    sectionTitle('Find a game', { href: '/games', label: 'Library →' }),
    searchForm,
    h('div.chips', { style: { marginTop: '10px' } }, CATEGORIES.map((c) => h('a.chip', { href: `/games?category=${c.id}` }, `${c.emoji} ${c.name}`))),

    sectionTitle('Featured games', { href: '/games', label: 'See all →' }),
    h('div.scroller', GAMES.filter((g) => g.featured).map((g) => gameCard(g))),

    sectionTitle('Favourite games 💗'),
    favs.length ? h('div.scroller', favs.map((g) => gameCard(g))) : empty('🤍', 'No favourites yet', 'Tap the heart on any game to keep it here.'),

    sectionTitle('Recently played'),
    recent.length ? h('div.scroller', recent.map((g) => gameCard(g))) : empty('🕹️', 'Nothing played yet', 'Create a room and play your first match together!', h('a.btn.btn-primary', { href: '/room/create' }, 'Create a room')),

    sectionTitle('Recent matches', d.recentMatches.length ? { href: '/profile', label: 'History →' } : null),
    d.recentMatches.length ? h('div.list', d.recentMatches.map(matchRow)) : empty('📜', 'No matches yet', 'Your results will appear here.'),
  ];
}

const action = (href, em, title, sub, bg) => h('a.action-card', { href, style: { background: `linear-gradient(160deg, #fff, ${bg})` } }, h('span.em', em), h('div', h('b', title), h('small', sub)));

export function matchRow(m) {
  const g = GAME_MAP[m.gameId];
  const label = { win: 'Won', loss: 'Lost', draw: 'Draw', coop: 'Together' }[m.outcome];
  return h('div.list-item',
    h('span.avatar', { style: { '--size': '42px', background: 'var(--cream)' } }, g?.emoji || '🎮'),
    h('div.grow', h('div.title', g?.name || m.gameId), h('div.sub', `vs ${m.partner.username} · ${m.myScore}–${m.partnerScore} · ${timeAgo(m.endedAt)}`)),
    h('span.outcome', { class: m.outcome }, label));
}
