import { get } from './api.js';

const listeners = new Set();
export const store = {
  me: null, // { user, progress, unread, guestRoomId }
  favourites: new Set(),
  loaded: false,
  get user() { return this.me?.user || null; },
  get isRegistered() { return !!this.me?.user && !this.me.user.isGuest; },
  get isGuest() { return !!this.me?.user?.isGuest; },
  async refresh() {
    try {
      const me = await get('/api/me');
      this.me = me.user ? me : null;
      if (this.isRegistered) {
        const f = await get('/api/favourites');
        this.favourites = new Set(f.favourites);
      } else this.favourites = new Set();
    } catch { this.me = this.me || null; }
    this.loaded = true;
    this.emit();
    return this.me;
  },
  set(me) { this.me = me?.user ? { ...this.me, ...me } : null; this.emit(); },
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  emit() {
    document.body.className = document.body.className.replace(/\btheme-\S+/g, '').trim();
    if (this.me?.user?.theme && this.me.user.theme !== 'classic') document.body.classList.add(`theme-${this.me.user.theme}`);
    document.body.classList.toggle('reduce-motion', !!prefs.get('reduceMotion'));
    for (const fn of listeners) fn(this);
  },
};

// Local preferences (sound, haptics, motion). Storage can be unavailable — never crash.
const memory = {};
export const prefs = {
  get(k, dflt = false) {
    try { const v = localStorage.getItem('la:' + k); return v == null ? (memory[k] ?? dflt) : JSON.parse(v); } catch { return memory[k] ?? dflt; }
  },
  set(k, v) { memory[k] = v; try { localStorage.setItem('la:' + k, JSON.stringify(v)); } catch {} },
};
