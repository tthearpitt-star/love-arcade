// Installable app + offline-fast shell: service worker registration, update
// prompt, and the "Add to Home Screen" helper.
import { h } from './dom.js';
import { prefs } from './store.js';

let deferred = null;
const listeners = new Set();
const notify = () => listeners.forEach((fn) => { try { fn(); } catch {} });

export const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const canInstall = () => !isStandalone() && (!!deferred || isIOS());
export const onInstallChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const installDismissed = () => prefs.get('installDismissed', false);
export const dismissInstall = () => { prefs.set('installDismissed', true); notify(); };

export async function promptInstall() {
  if (deferred) {
    deferred.prompt();
    const { outcome } = await deferred.userChoice.catch(() => ({ outcome: 'dismissed' }));
    deferred = null; notify();
    return outcome === 'accepted' ? 'installed' : 'dismissed';
  }
  return isIOS() ? 'ios' : 'unavailable';
}

addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; notify(); });
addEventListener('appinstalled', () => { deferred = null; prefs.set('installDismissed', true); notify(); });
if (isStandalone()) document.documentElement.classList.add('standalone');

// ---------- service worker ----------
function updateBanner(reg) {
  if (document.querySelector('.update-banner')) return;
  const el = h('div.update-banner', { role: 'status' },
    h('span', '✨ A fresh update is ready'),
    h('button.btn.btn-sm.btn-dark', { onclick: () => { el.querySelector('button').disabled = true; reg.waiting?.postMessage('skip-waiting'); } }, 'Refresh'),
    h('button.icon-btn', { 'aria-label': 'Later', onclick: () => el.remove() }, '✕'));
  document.body.append(el);
}

export function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading || !navigator.serviceWorker.controller) return;
    if (document.querySelector('.update-banner button[disabled]')) { reloading = true; location.reload(); }
  });
  const start = async () => {
    try {
      const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      const watch = (w) => w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) updateBanner(reg); });
      if (reg.waiting && navigator.serviceWorker.controller) updateBanner(reg);
      reg.addEventListener('updatefound', () => watch(reg.installing));
      let last = Date.now();
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - last > 10 * 60_000) { last = Date.now(); reg.update().catch(() => {}); } });
    } catch { /* private mode or blocked — the app works without it */ }
  };
  if (document.readyState === 'complete') setTimeout(start, 1200); else addEventListener('load', () => setTimeout(start, 1200), { once: true });
}

// A friendly card for the home screen: install on Android/desktop, instructions on iOS.
export function installCard() {
  const card = h('div.install-card');
  const draw = () => {
    if (!canInstall() || installDismissed()) { card.hidden = true; return; }
    card.hidden = false;
    card.replaceChildren(
      h('div.install-ico', h('img', { src: '/img/icon-192.png', alt: '', width: 48, height: 48 })),
      h('div.grow', h('b', 'Get the Love Arcade app'), h('div.tiny.muted', isIOS() && !deferred ? 'Tap Share ⬆️ then “Add to Home Screen”.' : 'Full screen, opens instantly, no app store needed.')),
      isIOS() && !deferred ? null : h('button.btn.btn-sm.btn-dark', { onclick: async () => { await promptInstall(); draw(); } }, 'Install'),
      h('button.icon-btn', { 'aria-label': 'Dismiss', onclick: () => { dismissInstall(); draw(); } }, '✕'));
  };
  draw();
  onInstallChange(draw);
  return card;
}
