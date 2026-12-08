// LOVE ARCADE — client entry: router, layouts and navigation.
import { h, icon, clear, put } from './lib/dom.js';
import { store, prefs } from './lib/store.js';
import { post, get } from './lib/api.js';
import { toast, avatarEl, modal, isLite } from './lib/ui.js';
import { logoMark } from './lib/art.js';
import { timeAgo } from './lib/dom.js';
import { registerServiceWorker } from './lib/pwa.js';

const VIEWS = {
  landing: () => import('./views/landing.js'),
  auth: () => import('./views/auth.js'),
  home: () => import('./views/home.js'),
  games: () => import('./views/games.js'),
  room: () => import('./views/room.js'),
  join: () => import('./views/join.js'),
  profile: () => import('./views/profile.js'),
  settings: () => import('./views/settings.js'),
  duel: () => import('./views/duel.js'),
};

// [pattern, module, export, options]
const ROUTES = [
  ['/', 'landing', 'default', { layout: 'marketing' }],
  ['/login', 'auth', 'login', { layout: 'marketing', anonOnly: true }],
  ['/signup', 'auth', 'signup', { layout: 'marketing', anonOnly: true }],
  ['/forgot-password', 'auth', 'forgot', { layout: 'marketing' }],
  ['/reset-password', 'auth', 'reset', { layout: 'marketing' }],
  ['/home', 'home', 'default', { auth: 'user', layout: 'app', nav: 'home' }],
  ['/games', 'games', 'library', { layout: 'auto', nav: 'games' }],
  ['/games/:gameId', 'games', 'detail', { layout: 'auto', nav: 'games' }],
  ['/duel', 'duel', 'default', { layout: 'auto', nav: 'duel' }],
  ['/duel/fight', 'duel', 'fight', { layout: 'bare' }],
  ['/room/create', 'room', 'create', { auth: 'user', layout: 'app', nav: 'play' }],
  ['/room/:id', 'room', 'default', { auth: 'any', layout: 'bare' }],
  ['/join', 'join', 'default', { layout: 'marketing' }],
  ['/join/:token', 'join', 'default', { layout: 'marketing' }],
  ['/profile', 'profile', 'default', { auth: 'user', layout: 'app', nav: 'profile' }],
  ['/achievements', 'profile', 'achievements', { auth: 'user', layout: 'app', nav: 'profile' }],
  ['/settings', 'settings', 'default', { auth: 'user', layout: 'app', nav: 'profile' }],
].map(([pattern, mod, exp, opts]) => {
  const keys = [];
  const re = new RegExp('^' + pattern.replace(/:([a-zA-Z]+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
  return { pattern, re, keys, mod, exp, ...opts };
});

const app = document.getElementById('app');
let current = null; // { destroy }
let renderSeq = 0;

export function navigate(to, { replace = false } = {}) {
  if (to === location.pathname + location.search && !replace) return render();
  history[replace ? 'replaceState' : 'pushState']({}, '', to);
  render();
}
window.addEventListener('popstate', () => render());
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank' || a.hasAttribute('download')) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  if (url.hash && url.pathname === location.pathname) {
    const t = document.getElementById(url.hash.slice(1));
    if (t) { e.preventDefault(); t.scrollIntoView({ behavior: 'smooth' }); }
    return;
  }
  e.preventDefault();
  navigate(url.pathname + url.search + url.hash);
});

function match(pathname) {
  for (const r of ROUTES) {
    const m = pathname.match(r.re);
    if (m) return { route: r, params: Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])) };
  }
  return null;
}

async function render() {
  const seq = ++renderSeq;
  const url = new URL(location.href);
  const found = match(url.pathname);
  try { current?.destroy?.(); } catch {}
  current = null;
  if (!found) return mount(notFound(), 'marketing', null, 'Not found');
  const { route, params } = found;

  // Guards
  if (route.auth === 'user' && !store.isRegistered) {
    if (store.isGuest && store.me.guestRoomId) { toast('Create a free account to unlock the full arcade 💗', 'info'); return navigate(`/room/${store.me.guestRoomId}`, { replace: true }); }
    return navigate(`/login?next=${encodeURIComponent(url.pathname + url.search)}`, { replace: true });
  }
  if (route.auth === 'any' && !store.me) return navigate(`/login?next=${encodeURIComponent(url.pathname)}`, { replace: true });
  if (route.anonOnly && store.isRegistered) return navigate(url.searchParams.get('next') || '/home', { replace: true });
  if (store.isGuest && store.me.guestRoomId && route.layout !== 'marketing' && route.mod !== 'room' && route.mod !== 'games' && route.mod !== 'duel') {
    return navigate(`/room/${store.me.guestRoomId}`, { replace: true });
  }

  const layout = route.layout === 'auto' ? (store.isRegistered ? 'app' : 'marketing') : route.layout;
  const content = h('div.view-enter');
  if (rendered++) curtain();
  mount(content, layout, route.nav);
  try {
    const mod = await VIEWS[route.mod]();
    if (seq !== renderSeq) return;
    const view = await mod[route.exp]({ params, query: url.searchParams, navigate, el: content });
    if (seq !== renderSeq) { view?.destroy?.(); return; }
    current = view;
    document.title = view?.title ? `${view.title} · LOVE ARCADE` : 'LOVE ARCADE — 18+ game night for two';
    if (url.hash) setTimeout(() => document.getElementById(url.hash.slice(1))?.scrollIntoView(), 60);
    else window.scrollTo(0, 0);
  } catch (e) {
    console.error(e);
    put(content, h('div.page', h('div.empty', h('div.em', '🌧️'), h('h3', 'This page failed to load'), h('p', e.message), h('button.btn.btn-primary', { onclick: () => location.reload() }, 'Reload'))));
  }
}

// Spicy page transition: a neon sweep across the screen (skipped in lite / reduced motion).
let rendered = 0;
function curtain() {
  if (isLite() || prefs.get('reduceMotion') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const fx = document.getElementById('fx');
  fx.querySelector('.curtain')?.remove();
  const c = h('div.curtain', h('i'), h('i'), h('span', '💋'));
  fx.append(c);
  setTimeout(() => c.remove(), 900);
}

// ---------------- layouts ----------------
function mount(content, layout, nav) {
  clear(app);
  if (layout === 'bare') { app.append(h('main#main', content)); return; }
  if (layout === 'app') { app.append(appShell(content, nav)); return; }
  app.append(siteHeader(), h('main#main', content), siteFooter());
}

function logo(href = '/') {
  return h('a.logo', { href, 'aria-label': 'LOVE ARCADE home' }, logoMark(), h('span', 'LOVE ARCADE'));
}

function siteHeader() {
  const path = location.pathname;
  const link = (href, label) => h('a', { href, class: path === href ? 'active' : '' }, label);
  return h('header.site-header', h('div.inner',
    logo('/'),
    h('nav.site-nav', { 'aria-label': 'Main' }, link('/', 'Home'), link('/duel', 'Spell Duel'), link('/games', 'After Dark'), h('a', { href: '/#how' }, 'How It Works'),
      store.isRegistered ? null : link('/login', 'Sign In')),
    h('div.actions',
      store.isRegistered
        ? h('a.btn.btn-primary.btn-sm', { href: '/home' }, 'Open Arcade 🔥')
        : store.isGuest && store.me.guestRoomId
          ? h('a.btn.btn-primary.btn-sm', { href: `/room/${store.me.guestRoomId}` }, 'Back to room')
          : [h('a.btn.btn-ghost.btn-sm.hide-desktop', { href: '/login' }, 'Sign In'), h('a.btn.btn-primary.btn-sm', { href: '/signup' }, 'Get Started')]),
  ));
}

function siteFooter() {
  return h('footer.site-footer',
    h('nav', h('a', { href: '/' }, 'Home'), h('a', { href: '/duel' }, 'Spell Duel'), h('a', { href: '/games' }, 'After Dark'), h('a', { href: '/#how' }, 'How It Works'), h('a', { href: '/#faq' }, 'FAQ'), h('a', { href: '/join' }, 'Join with a code')),
    h('div', 'LOVE ARCADE · 18+ game night for two · Play nice, play naughty 💋'));
}

function appShell(content, nav) {
  const me = store.me;
  const items = [['home', '/home', 'Home', 'home'], ['duel', '/duel', 'Duel', 'wand'], ['play', '/room/create', 'Room', 'plus'], ['games', '/games', '18+', 'flame'], ['profile', '/profile', 'Me', 'user']];
  const bell = h('button.icon-btn', { 'aria-label': `Notifications${me.unread ? ` (${me.unread} unread)` : ''}`, onclick: openNotifications }, icon('bell'), me.unread ? h('span.badge-dot', String(Math.min(me.unread, 9))) : null);
  const menuWrap = h('div', { style: { position: 'relative' } });
  const avatarBtn = h('button.icon-btn', { 'aria-label': 'Profile menu', 'aria-haspopup': 'menu', style: { padding: 0, background: 'none', boxShadow: 'none' }, onclick: (e) => { e.stopPropagation(); toggleMenu(menuWrap); } }, avatarEl(me.user.avatar, 40));
  menuWrap.append(avatarBtn);
  return h('div.app-shell',
    h('aside.sidebar', { 'aria-label': 'Sidebar' },
      logo('/home'),
      ...items.map(([key, href, label, ic]) => h('a.nav', { href, class: nav === key ? 'active' : '', 'aria-current': nav === key ? 'page' : null }, icon(ic), { play: 'Create Room', games: 'After Dark', profile: 'Profile', duel: 'Spell Duel' }[key] || label)),
      h('a.nav', { href: '/achievements' }, icon('trophy'), 'Achievements'),
      h('a.nav', { href: '/join' }, icon('key'), 'Join with Code'),
      h('a.nav', { href: '/settings' }, icon('settings'), 'Settings'),
      h('div.spacer'),
      h('a.list-item', { href: '/profile' }, avatarEl(me.user.avatar, 40), h('div.grow', h('div.title', me.user.username), h('div.sub', `Level ${me.progress?.level || 1} · 🪙 ${me.progress?.coins ?? 0}`)))),
    h('header.topbar', logo('/home'), h('div.right', bell, menuWrap)),
    h('main#main', content),
    h('nav.bottom-nav.dock', { 'aria-label': 'Primary' }, ...items.map(([key, href, label, ic]) =>
      h('a', { href, class: [nav === key ? 'active' : '', key === 'play' ? 'play' : ''].join(' '), 'aria-current': nav === key ? 'page' : null },
        key === 'play' ? h('span.plus', icon(ic)) : icon(ic), h('span', label)))),
  );
}

function toggleMenu(wrap) {
  const existing = wrap.querySelector('.menu');
  if (existing) return existing.remove();
  const menu = h('div.menu', { role: 'menu' },
    h('a', { href: '/profile', role: 'menuitem' }, icon('user'), 'Profile & shop'),
    h('a', { href: '/achievements', role: 'menuitem' }, icon('trophy'), 'Achievements'),
    h('a', { href: '/settings', role: 'menuitem' }, icon('settings'), 'Settings'),
    h('button.danger', { role: 'menuitem', onclick: logout }, icon('logout'), 'Log out'));
  wrap.append(menu);
  setTimeout(() => document.addEventListener('click', () => menu.remove(), { once: true }), 0);
}

async function openNotifications() {
  const list = h('div.notif-list', h('div.skeleton.sk-line'), h('div.skeleton.sk-line'));
  modal(h('div', h('h2', 'Notifications'), list), { label: 'Notifications' });
  try {
    const { notifications } = await get('/api/notifications');
    put(list, ...(notifications.length ? notifications.map((n) => h('div.notif', { class: n.read_at ? '' : 'unread' },
      h('span.em', n.icon), h('div', h('b', n.title), n.body && h('div.tiny.muted', n.body), h('small', timeAgo(n.created_at))))) : [h('div.empty', h('div.em', '🔔'), h('h3', 'All caught up'), h('p', 'Achievements, level-ups and room activity will show up here.'))]));
    if (store.me.unread) { await post('/api/notifications/read'); store.me.unread = 0; const dot = document.querySelector('.topbar .badge-dot'); dot?.remove(); }
  } catch (e) { put(list, h('p.muted', e.message)); }
}

export async function logout() {
  await post('/api/auth/logout').catch(() => {});
  store.set(null);
  toast('See you soon 💗', 'success');
  navigate('/');
}

function notFound() {
  return h('div.page', h('div.empty', { style: { marginTop: '40px' } }, h('div.em', '🧭'), h('h3', 'This page wandered off'), h('p', 'Let\'s get you back to the arcade.'), h('a.btn.btn-primary', { href: '/' }, 'Go home')));
}

// ---------------- 18+ gate ----------------
function ageGate() {
  if (prefs.get('age18')) return Promise.resolve();
  return new Promise((resolve) => {
    const body = h('div.gate-body');
    const enter = () => { prefs.set('age18', true); gate.classList.add('out'); setTimeout(() => { gate.remove(); resolve(); }, 420); };
    put(body,
      h('div.gate-sign', '18+'),
      h('h1', 'Adults only after dark'),
      h('p', 'LOVE ARCADE is a spicy game night for consenting adult couples: wild truths, steamy dares and wizard duels. You must be 18 or older to enter.'),
      h('button.btn.btn-primary.btn-lg.btn-block', { onclick: enter }, 'I\'m 18 or older — let me in 🔥'),
      h('button.btn.btn-ghost.btn-block', { onclick: () => put(body, h('div.gate-sign.small', '💜'), h('h1', 'Come back later'), h('p', 'This arcade is only for adults. See you when you\'re 18!')) }, 'I\'m under 18'));
    const gate = h('div.age-gate', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Age check' }, h('div.gate-glow'), body);
    document.body.append(gate);
    gate.querySelector('.btn-primary').focus();
  });
}

// ---------------- boot ----------------
store.subscribe(() => {});
registerServiceWorker();
await Promise.all([store.refresh(), ageGate()]);
render();
