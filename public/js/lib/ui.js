import { h, icon, clear, put } from './dom.js';
import { prefs } from './store.js';
import { ANIMALS, AVATAR_COLORS, SHOP_MAP } from '../shared/cosmetics.js';

// ---------- toasts ----------
export function toast(text, kind = 'info', ms = 3200) {
  const host = document.getElementById('toasts');
  const icons = { success: '💚', error: '⚠️', warn: '🌙', info: '💗' };
  const el = h('div.toast', { class: kind, role: kind === 'error' ? 'alert' : 'status' }, h('span', { 'aria-hidden': 'true' }, icons[kind] || '💗'), h('span', text));
  host.append(el);
  while (host.children.length > 3) host.firstChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 260); }, ms);
}

// ---------- modal ----------
export function modal(content, { label = 'Dialog', onClose } = {}) {
  const prevFocus = document.activeElement;
  const box = h('div.modal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': label }, h('div.grab'), content);
  const back = h('div.modal-backdrop', { onclick: (e) => { if (e.target === back) close(); } }, box);
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  function close() { back.remove(); document.removeEventListener('keydown', onKey); onClose?.(); prevFocus?.focus?.(); }
  document.addEventListener('keydown', onKey);
  document.body.append(back);
  setTimeout(() => { if (!box.contains(document.activeElement)) (box.querySelector('input, textarea, button.btn-primary, button.btn-dark, button') || box).focus(); }, 30);
  return { close, box };
}

export function confirmDialog({ title, text, confirm = 'Confirm', cancel = 'Cancel', danger = false }) {
  return new Promise((resolve) => {
    let done = false;
    const m = modal(h('div',
      h('h2', title), text && h('p.muted', text),
      h('div.modal-actions',
        h('button.btn', { onclick: () => { done = true; m.close(); resolve(false); } }, cancel),
        h('button.btn', { class: danger ? 'btn-danger' : 'btn-dark', onclick: () => { done = true; m.close(); resolve(true); } }, confirm)),
    ), { label: title, onClose: () => { if (!done) resolve(false); } });
  });
}

// ---------- avatars ----------
export function avatarEl(avatar = {}, size = 44, { online } = {}) {
  const a = avatar || {};
  const frame = a.frame ? SHOP_MAP[a.frame]?.css : null;
  const el = h('span.avatar', { class: frame || '', style: { '--size': `${size}px`, background: AVATAR_COLORS[a.color] || AVATAR_COLORS.pink }, role: 'img', 'aria-label': `${a.animal || 'bunny'} avatar` },
    ANIMALS[a.animal] || '🐰');
  if (a.accessory && SHOP_MAP[a.accessory]) el.append(h('span.acc', { 'aria-hidden': 'true' }, SHOP_MAP[a.accessory].icon));
  if (online !== undefined) el.append(h('span.dot', { class: online ? 'on' : '', title: online ? 'Online' : 'Offline' }));
  return el;
}

export function avatarPicker(initial = {}, onChange) {
  const state = { animal: initial.animal || 'bunny', color: initial.color || 'pink' };
  const preview = h('div.center', { style: { display: 'grid', placeItems: 'center', marginBottom: '12px' } });
  const animals = h('div.avatar-picker', { role: 'group', 'aria-label': 'Choose an animal' });
  const colors = h('div.color-picker', { role: 'group', 'aria-label': 'Choose a colour' });
  function render() {
    put(preview, avatarEl(state, 76));
    put(animals, ...Object.entries(ANIMALS).map(([k, e]) => h('button', { type: 'button', 'aria-pressed': String(state.animal === k), 'aria-label': k, onclick: () => { state.animal = k; render(); onChange?.({ ...state }); } }, e)));
    put(colors, ...Object.entries(AVATAR_COLORS).map(([k, c]) => h('button', { type: 'button', style: { background: c }, 'aria-pressed': String(state.color === k), 'aria-label': k, onclick: () => { state.color = k; render(); onChange?.({ ...state }); } })));
  }
  render();
  onChange?.({ ...state });
  return { el: h('div', preview, animals, h('div', { style: { height: '12px' } }), colors), get value() { return { ...state }; } };
}

// ---------- states ----------
export const empty = (em, title, text, action) => h('div.empty', h('div.em', em), h('h3', title), text && h('p', text), action);
export const skeletonCards = (n = 3) => h('div.game-grid', Array.from({ length: n }, () => h('div.skeleton.sk-card')));
export function errorState(err, retry) {
  return empty('🌧️', 'Something went wrong', err?.message || 'Please try again.', retry && h('button.btn.btn-primary', { onclick: retry }, icon('refresh'), 'Try again'));
}

// ---------- buttons with loading state (prevents duplicate submissions) ----------
export async function busy(btn, fn) {
  if (btn.classList.contains('is-loading')) return;
  btn.classList.add('is-loading'); btn.disabled = true;
  try { return await fn(); } finally { btn.classList.remove('is-loading'); btn.disabled = false; }
}

// ---------- fx ----------
const reduced = () => prefs.get('reduceMotion') || matchMedia('(prefers-reduced-motion: reduce)').matches;

// Lite mode: lighter effects for older / low-end phones. 'auto' looks at the device.
export function autoLite() {
  const n = navigator;
  return !!((n.deviceMemory && n.deviceMemory <= 3) || (n.hardwareConcurrency && n.hardwareConcurrency <= 4) || n.connection?.saveData);
}
export const liteSetting = () => prefs.get('lite', 'auto');
export const isLite = () => document.documentElement.classList.contains('lite');
export function applyLite() {
  const v = liteSetting();
  document.documentElement.classList.toggle('lite', v === 'on' || (v === 'auto' && autoLite()));
}
applyLite();
export function burst(emoji, count = 6) {
  const fx = document.getElementById('fx');
  const n = reduced() ? 1 : count;
  for (let i = 0; i < n; i++) {
    const el = h('span.burst', { style: { left: `${10 + Math.random() * 80}%`, animationDelay: `${i * 90}ms`, fontSize: `${26 + Math.random() * 18}px` } }, emoji);
    fx.append(el);
    setTimeout(() => el.remove(), 2700 + i * 90);
  }
}
export function confetti() {
  if (reduced()) return;
  const fx = document.getElementById('fx');
  const colors = ['#F7B8D0', '#C9B9F5', '#AEE7D5', '#FFE0A8', '#A9D7F5', '#F39BBE'];
  for (let i = 0, n = isLite() ? 24 : 70; i < n; i++) {
    const el = h('i.confetti', { style: { left: `${Math.random() * 100}%`, background: colors[i % colors.length], animationDelay: `${Math.random() * 600}ms`, animationDuration: `${2 + Math.random() * 1.6}s`, transform: `rotate(${Math.random() * 360}deg)` } });
    fx.append(el);
    setTimeout(() => el.remove(), 4400);
  }
}

// ---------- sound (tiny WebAudio synth — no assets) & haptics ----------
let ctx;
function tone(freq, dur = 0.09, type = 'sine', gain = 0.06, delay = 0) {
  if (!prefs.get('sound', true)) return;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
  } catch {}
}
// Pitch slide (animal noises, pumps) and filtered noise (pops, booms).
function slide(f1, f2, dur = 0.15, type = 'square', gain = 0.05, delay = 0) {
  if (!prefs.get('sound', true)) return;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
  } catch {}
}
function noise(dur = 0.3, gain = 0.2, freq = 1400, delay = 0) {
  if (!prefs.get('sound', true)) return;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime + delay, len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = buf; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); g.gain.setValueAtTime(gain, t);
    src.connect(f).connect(g).connect(ctx.destination); src.start(t);
  } catch {}
}
// Wake the audio engine on the first touch (iOS keeps it muted until a gesture).
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, function unlock() {
  try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch {}
  removeEventListener(ev, unlock, true);
}, true);
const NOISES = [
  () => { slide(220, 140, 0.07, 'square', 0.05); slide(240, 150, 0.09, 'square', 0.05, 0.1); }, // frog: rib-bit
  () => { slide(820, 560, 0.09, 'square', 0.035); slide(950, 620, 0.12, 'square', 0.035, 0.11); }, // chicken: bawk-bawk
  () => slide(330, 190, 0.22, 'sawtooth', 0.05), // pig: oink
  () => slide(240, 150, 0.6, 'sawtooth', 0.045), // cow: moooo
  () => { slide(560, 380, 0.12, 'square', 0.04); slide(560, 380, 0.12, 'square', 0.04, 0.16); }, // duck: quack quack
  () => { slide(380, 160, 0.11, 'sawtooth', 0.06); noise(0.06, 0.05, 900); }, // dog: woof
];
export const sfx = {
  pump: (level = 0) => slide(300 + level * 40, 520 + level * 50, 0.16, 'triangle', 0.05),
  pop: () => { noise(0.35, 0.35, 2600); slide(900, 120, 0.2, 'square', 0.04); },
  boom: () => { noise(0.9, 0.45, 700); slide(160, 40, 0.7, 'sawtooth', 0.07); },
  boing: () => slide(180, 720, 0.25, 'sine', 0.07),
  whoosh: () => noise(0.25, 0.08, 3200),
  giggle: () => [880, 1046, 932, 1175, 1046].forEach((f, i) => tone(f, 0.07, 'sine', 0.04, i * 0.07)),
  animal: (i) => NOISES[i % NOISES.length](),
  tap: () => tone(660, 0.06, 'triangle', 0.05),
  move: () => tone(520, 0.08, 'sine', 0.06),
  turn: () => { tone(740, 0.08, 'sine', 0.05); tone(990, 0.1, 'sine', 0.05, 0.08); },
  msg: () => tone(880, 0.07, 'sine', 0.035),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'triangle', 0.06, i * 0.1)),
  lose: () => [440, 392, 330].forEach((f, i) => tone(f, 0.2, 'sine', 0.05, i * 0.12)),
  wrong: () => tone(200, 0.15, 'square', 0.03),
  go: () => tone(1046, 0.12, 'square', 0.05),
  tick: () => tone(1200, 0.03, 'square', 0.02),
};
export function haptic(ms = 12) { if (prefs.get('haptics', true)) try { navigator.vibrate?.(ms); } catch {} } // ms or a pattern array

// ---------- share / copy ----------
export async function copyText(text, label = 'Copied!') {
  try { await navigator.clipboard.writeText(text); toast(label, 'success'); }
  catch {
    const ta = h('textarea', { style: { position: 'fixed', opacity: '0' } }, text);
    document.body.append(ta); ta.select();
    try { document.execCommand('copy'); toast(label, 'success'); } catch { toast('Copy failed — long-press to copy instead', 'warn'); }
    ta.remove();
  }
}
export async function shareLink({ title, text, url }) {
  if (navigator.share) {
    try { await navigator.share({ title, text, url }); return; } catch (e) { if (e?.name === 'AbortError') return; }
  }
  await copyText(url, 'Invite link copied 💌');
}
