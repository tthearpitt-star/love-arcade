import { h, icon, clear, timeAgo, put, append } from '../lib/dom.js';
import { get } from '../lib/api.js';
import { store } from '../lib/store.js';
import { avatarEl, empty, errorState } from '../lib/ui.js';
import { GAMES, GAME_MAP } from '../shared/catalog.js';
import { VILLAINS } from '../shared/spellduel.js';
import { wizardSVG } from '../lib/wizard.js';
import { loadBuild, campaign } from '../games/spell-duel.js';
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
  const b = loadBuild();
  const c = campaign();
  const adult = GAMES.filter((g) => g.adult);
  return [
    h('section.welcome', { style: { marginTop: '6px' } },
      h('div.row', avatarEl(d.user.avatar, 58), h('div', { style: { minWidth: 0 } }, h('h1', `Hey ${d.user.username} 😈`), h('div.muted.tiny', { style: { fontWeight: 700 } }, `Level ${p.level} · ${p.xpInto}/${p.xpNeeded} XP to level ${p.level + 1}`))),
      progressBar(p.xpPct),
      h('div.stat-row',
        h('div.stat', h('b', `Lv ${p.level}`), h('span', 'Level')),
        h('div.stat', h('b', `🪙 ${p.coins}`), h('span', 'Coins')),
        h('div.stat', h('b', `🔥 ${p.streakDays}`), h('span', 'Day streak')))),

    installCard(),

    h('div.zone-pair.compact', { style: { marginTop: '14px' } },
      h('a.zone-card.magic', { href: '/duel' },
        h('div.zc-wiz', wizardSVG(b.look, { hero: b.hero, cls: 'idle' })),
        h('span.zc-em', '🪄'), h('h2', 'Spell Duel'),
        h('p', `${c.beaten.length}/${VILLAINS.length} villains beaten · duel your partner or a robot`),
        h('span.zc-go', 'Enter the arena →')),
      h('a.zone-card.adult', { href: '/games' },
        h('span.zc-em', '🔥'), h('h2', 'After Dark'),
        h('p', `${adult.length} steamy games · both of you opt in`),
        h('span.zc-go', 'Turn up the heat →'))),

    h('div.action-row', { style: { marginTop: '12px' } },
      active
        ? h('a.btn.btn-dark.btn-lg', { href: `/room/${active.id}` }, '▶️ ', active.partner ? `Back to ${active.partner.username}` : `Room ${active.code}`)
        : h('a.btn.btn-dark.btn-lg', { href: '/room/create' }, '💌 Create a room'),
      h('a.btn.btn-lg', { href: '/join' }, '🔑 Join')),

    h('div.card.daily-card', { style: { marginTop: '14px' } },
      h('div.daily',
        h('div.em', p.daily.icon),
        h('div', { style: { flex: 1, minWidth: 0 } },
          h('div.row-between', h('b', 'Daily challenge'), p.daily.done ? h('span.pill.pill-mint', '✓ Done') : h('span.pill.pill-peach', `+${p.daily.reward.xp} XP · +${p.daily.reward.coins} 🪙`)),
          h('div', { style: { fontWeight: 700, margin: '2px 0 8px' } }, p.daily.title),
          progressBar(Math.round((p.daily.progress / p.daily.goal) * 100)),
          h('div.tiny.muted', { style: { marginTop: '4px', fontWeight: 700 } }, `${p.daily.progress}/${p.daily.goal}`)))),

    sectionTitle('🔥 Tonight\'s menu', { href: '/games', label: 'All →' }),
    h('div.scroller', adult.map((g) => gameCard(g))),

    d.activeRooms.length ? [sectionTitle('Your open rooms'), h('div.list', d.activeRooms.map((r) => h('a.list-item', { href: `/room/${r.id}` },
      r.partner ? avatarEl(r.partner.avatar, 42, { online: r.partner.online }) : h('span.avatar', { style: { '--size': '42px' } }, '💌'),
      h('div.grow', h('div.title', r.partner ? `With ${r.partner.username}` : 'Waiting for your partner'), h('div.sub', `${r.code} · ${r.gameId ? GAME_MAP[r.gameId]?.name || 'Pick a game' : 'No game picked'} · ${timeAgo(r.lastActiveAt)}`)),
      h('span.btn.btn-sm.btn-primary', 'Open'))))] : null,

    sectionTitle('Recent matches', d.recentMatches.length ? { href: '/profile?tab=matches', label: 'History →' } : null),
    d.recentMatches.length ? h('div.list', d.recentMatches.map(matchRow)) : empty('📜', 'No matches yet', 'Your results will appear here.'),
  ];
}

export function matchRow(m) {
  const g = GAME_MAP[m.gameId];
  const label = { win: 'Won', loss: 'Lost', draw: 'Draw', coop: 'Together' }[m.outcome];
  return h('div.list-item',
    h('span.avatar', { style: { '--size': '42px' } }, g?.emoji || '🎮'),
    h('div.grow', h('div.title', g?.name || m.gameId), h('div.sub', `vs ${m.partner.username} · ${m.myScore}–${m.partnerScore} · ${timeAgo(m.endedAt)}`)),
    h('span.outcome', { class: m.outcome }, label));
}
