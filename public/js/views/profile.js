import { h, icon, clear, timeAgo, put, append } from '../lib/dom.js';
import { get, post, patch } from '../lib/api.js';
import { store } from '../lib/store.js';
import { avatarEl, avatarPicker, modal, toast, busy, empty, errorState } from '../lib/ui.js';
import { GAME_MAP } from '../shared/catalog.js';
import { ACHIEVEMENTS } from '../shared/cosmetics.js';
import { progressBar, gameCard, sectionTitle } from './components.js';
import { matchRow } from './home.js';

export default async function profile(ctx) {
  const page = h('div.page', { style: { maxWidth: '960px' } });
  ctx.el.append(page);
  page.append(h('div.skeleton', { style: { height: '260px', borderRadius: '32px', marginTop: '10px' } }));
  let tab = ctx.query.get('tab') || 'overview';
  let data, shop;

  async function load() {
    try {
      [data, shop] = await Promise.all([get('/api/profile'), get('/api/shop')]);
      store.me = { ...store.me, user: data.user, progress: data.progress };
      draw();
    } catch (e) { put(page, errorState(e, load)); }
  }

  function draw() {
    const p = data.progress;
    const u = data.user;
    const tabs = [['overview', 'Overview'], ['matches', 'Matches'], ['achievements', 'Achievements'], ['shop', 'Shop']];
    const panel = h('div');
    put(page, 
      h('section.profile-hero', { style: { marginTop: '8px' } },
        avatarEl(u.avatar, 96),
        h('h1', { style: { margin: '6px 0 0', fontSize: '1.9rem' } }, u.username),
        u.bio ? h('p.muted', { style: { margin: 0, fontWeight: 600 } }, u.bio) : null,
        h('div.row.wrap', { style: { justifyContent: 'center', gap: '6px' } }, h('span.pill', `⭐ Level ${p.level}`), h('span.pill.pill-peach', `🪙 ${p.coins} coins`), h('span.pill.pill-mint', `🔥 ${p.streakDays}-day streak`)),
        h('div', { style: { width: 'min(100%, 380px)' } }, progressBar(p.xpPct), h('div.tiny.muted', { style: { fontWeight: 800, marginTop: '4px' } }, `${p.xpInto}/${p.xpNeeded} XP to level ${p.level + 1}`)),
        h('button.btn.btn-sm', { onclick: editProfile }, icon('settings'), 'Edit profile')),
      h('div.tabs', { role: 'tablist' }, tabs.map(([k, label]) => h('button', { role: 'tab', 'aria-selected': String(tab === k), onclick: () => { tab = k; history.replaceState({}, '', `/profile?tab=${k}`); draw(); } }, label))),
      panel);
    if (tab === 'overview') append(panel, overview());
    if (tab === 'matches') panel.append(data.matches.length ? h('div.list', data.matches.map(matchRow)) : empty('📜', 'No matches yet', 'Play a game with your partner to start your history.', h('a.btn.btn-primary', { href: '/room/create' }, 'Create a room')));
    if (tab === 'achievements') panel.append(achievementGrid(data.achievements));
    if (tab === 'shop') append(panel, shopPanel());
  }

  function overview() {
    const p = data.progress;
    const s = p.stats || {};
    const favs = data.favourites.map((id) => GAME_MAP[id]).filter(Boolean);
    const perGame = Object.entries(s.games || {}).sort((a, b) => b[1].played - a[1].played);
    return [
      h('div.kv',
        stat(p.matchesPlayed, 'Matches'), stat(p.wins, 'Wins'), stat(p.losses, 'Losses'), stat(p.draws, 'Draws'),
        stat(`${data.achievements.filter((r) => ACHIEVEMENTS.some((a) => a.id === r.achievement_id)).length}/${ACHIEVEMENTS.length}`, 'Achievements'), stat(s.games?.['spell-duel']?.wins || 0, 'Duels won'),
        stat(s.bestSync != null ? `${s.bestSync}%` : '—', 'Best sync'), stat(s.bestWinStreak || 0, 'Best win streak')),
      sectionTitle('Most played'),
      perGame.length ? h('div.list', perGame.slice(0, 6).map(([id, g]) => h('div.list-item', h('span.avatar', { style: { '--size': '40px', background: 'var(--cream)' } }, GAME_MAP[id]?.emoji),
        h('div.grow', h('div.title', GAME_MAP[id]?.name), h('div.sub', `${g.played} played · ${g.wins} won`))))) : empty('🎲', 'No games yet', 'Your stats will grow as you play.'),
      sectionTitle('Favourite games 💗'),
      favs.length ? h('div.scroller', favs.map((g) => gameCard(g))) : empty('🤍', 'No favourites yet', 'Tap the heart on any game card.'),
    ];
  }

  function shopPanel() {
    const owned = new Set(shop.owned);
    const slots = [['accessory', 'Avatar accessories'], ['frame', 'Avatar frames'], ['theme', 'Profile themes']];
    return [
      h('div.card.card-soft', h('div.row-between', h('div', h('b', 'Your coins'), h('div.tiny.muted', 'Earn coins by playing. Cosmetics only — never pay-to-win.')), h('span.coins', { style: { fontSize: '1.4rem' } }, `🪙 ${shop.coins}`))),
      ...slots.map(([slot, title]) => [
        sectionTitle(title),
        h('div.shop-grid', shop.items.filter((i) => i.slot === slot).map((item) => {
          const has = owned.has(item.id);
          const equipped = shop.equipped[slot] === item.id;
          const btn = h('button.btn.btn-sm', { class: equipped ? 'btn-mint' : has ? '' : 'btn-primary' }, equipped ? '✓ Equipped' : has ? 'Equip' : `🪙 ${item.price}`);
          btn.addEventListener('click', () => busy(btn, async () => {
            try {
              if (!has) {
                const r = await post('/api/shop/buy', { itemId: item.id });
                shop.coins = r.coins; shop.owned = r.owned; data.progress.coins = r.coins;
                toast(`${item.icon} ${item.name} unlocked!`, 'success');
              }
              const me = await post('/api/shop/equip', { slot, itemId: equipped ? null : item.id });
              shop.equipped[slot] = equipped ? null : item.id;
              data.user = me.user; store.set(me);
              draw();
            } catch (e) { toast(e.message, 'error'); }
          }));
          return h('div.shop-item', h('div.em', item.icon), h('b', item.name), btn);
        })),
      ]),
    ];
  }

  function editProfile() {
    const err = h('div.form-error', { hidden: true });
    const picker = avatarPicker(data.user.avatar);
    const username = h('input.input', { value: data.user.username, maxlength: '20', 'aria-label': 'Username' });
    const bio = h('input.input', { value: data.user.bio || '', maxlength: '140', placeholder: 'A tiny bio (optional)', 'aria-label': 'Bio' });
    const btn = h('button.btn.btn-dark', { type: 'submit' }, 'Save');
    const m = modal(h('form', { onsubmit: (e) => { e.preventDefault(); busy(btn, async () => {
      try {
        const me = await patch('/api/profile', { username: username.value, bio: bio.value, avatar: picker.value });
        store.set(me); data.user = me.user; m.close(); toast('Profile updated 💗', 'success'); draw();
      } catch (e2) { err.textContent = e2.message; err.hidden = false; }
    }); } }, h('h2', 'Edit profile'), err, picker.el, h('div', { style: { height: '14px' } }), h('div.field', h('label', 'Username'), username), h('div.field', h('label', 'Bio'), bio),
    h('div.modal-actions', h('button.btn', { type: 'button', onclick: () => m.close() }, 'Cancel'), btn)), { label: 'Edit profile' });
  }

  await load();
  return { title: 'Profile' };
}

const stat = (v, label) => h('div.stat', h('b', String(v)), h('span', label));

function achievementGrid(unlockedRows) {
  const got = Object.fromEntries(unlockedRows.map((r) => [r.achievement_id || r.id, r.unlocked_at || r.unlockedAt]));
  return h('div.ach-grid', ACHIEVEMENTS.map((a) => {
    const at = got[a.id];
    return h('div.ach', { class: at ? '' : 'locked' },
      h('div.em', a.icon), h('h3', a.name), h('p', a.description),
      at ? h('span.pill.pill-mint', `Unlocked ${timeAgo(at)}`) : h('span.pill.pill-soon', `🔒 +${a.xp} XP · +${a.coins} 🪙`));
  }));
}

export async function achievements(ctx) {
  const page = h('div.page', { style: { maxWidth: '960px' } });
  ctx.el.append(page);
  page.append(h('div.page-head', h('h1', 'Achievements 🏆')), h('div.skeleton', { style: { height: '300px' } }));
  try {
    const { achievements: list } = await get('/api/achievements');
    const unlocked = list.filter((a) => a.unlockedAt);
    put(page, 
      h('div.page-head', h('h1', 'Achievements 🏆'), h('p.muted', `${unlocked.length} of ${list.length} unlocked — every one comes with bonus XP and coins.`)),
      h('div', { style: { marginBottom: '18px' } }, progressBar(Math.round((unlocked.length / list.length) * 100))),
      achievementGrid(unlocked.map((a) => ({ id: a.id, unlockedAt: a.unlockedAt }))));
  } catch (e) { put(page, errorState(e)); }
  return { title: 'Achievements' };
}
