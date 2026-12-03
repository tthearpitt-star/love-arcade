import { h } from '../lib/dom.js';
import { post } from '../lib/api.js';
import { store } from '../lib/store.js';
import { toast, avatarPicker, busy } from '../lib/ui.js';
import { logoMark } from '../lib/art.js';

const safeNext = (q, dflt = '/home') => { const n = q.get('next'); return n && n.startsWith('/') && !n.startsWith('//') ? n : dflt; };

function pwField(id, label, autocomplete) {
  const input = h('input.input', { id, name: id, type: 'password', required: true, minlength: '8', autocomplete });
  const toggle = h('button', { type: 'button', 'aria-label': 'Show password', onclick: () => {
    const show = input.type === 'password'; input.type = show ? 'text' : 'password'; toggle.textContent = show ? 'Hide' : 'Show';
  } }, 'Show');
  return { input, el: h('div.field', h('label', { for: id }, label), h('div.pw-wrap', input, toggle)) };
}

function shell(title, sub, ...children) {
  return h('div.auth-wrap', h('div.card.auth-card',
    h('div', { style: { display: 'grid', placeItems: 'center', marginBottom: '8px' } }, h('div', { style: { width: '64px' } }, logoMark())),
    h('h1', title), h('p.sub', sub), ...children));
}

function errorBox() {
  const el = h('div.form-error', { role: 'alert', hidden: true });
  return { el, show: (m) => { el.textContent = m; el.hidden = false; }, hide: () => { el.hidden = true; } };
}

export function login(ctx) {
  const err = errorBox();
  const email = h('input.input', { id: 'email', type: 'email', required: true, autocomplete: 'email', inputmode: 'email' });
  const pw = pwField('password', 'Password', 'current-password');
  const btn = h('button.btn.btn-dark.btn-block.btn-lg', { type: 'submit' }, 'Sign in');
  const form = h('form', { novalidate: true },
    err.el,
    h('div.field', h('label', { for: 'email' }, 'Email'), email),
    pw.el,
    h('div', { style: { textAlign: 'right', margin: '-6px 0 14px' } }, h('a.tiny', { href: '/forgot-password' }, 'Forgot password?')),
    btn);
  form.addEventListener('submit', (e) => {
    e.preventDefault(); err.hide();
    busy(btn, async () => {
      try {
        const me = await post('/api/auth/login', { email: email.value, password: pw.input.value });
        store.set(me); await store.refresh();
        toast(`Welcome back, ${me.user.username}! 💗`, 'success');
        ctx.navigate(safeNext(ctx.query), { replace: true });
      } catch (e2) { err.show(e2.message); }
    });
  });
  ctx.el.append(shell('Welcome back 💗', 'Sign in to open your arcade.', form,
    h('p.auth-alt', 'New here? ', h('a', { href: `/signup${ctx.query.get('next') ? `?next=${encodeURIComponent(ctx.query.get('next'))}` : ''}` }, 'Create an account')),
    h('p.auth-alt.tiny', 'Got an invite? ', h('a', { href: '/join' }, 'Join as a guest'))));
  setTimeout(() => email.focus(), 50);
  return { title: 'Sign in' };
}

export function signup(ctx) {
  const err = errorBox();
  const email = h('input.input', { id: 'email', type: 'email', required: true, autocomplete: 'email', inputmode: 'email' });
  const username = h('input.input', { id: 'username', required: true, minlength: '3', maxlength: '20', autocomplete: 'username', placeholder: 'e.g. Sunny' });
  const pw = pwField('password', 'Password (8+ characters)', 'new-password');
  const picker = avatarPicker({ animal: 'bunny', color: 'pink' });
  const btn = h('button.btn.btn-dark.btn-block.btn-lg', { type: 'submit' }, 'Create my account');
  const form = h('form', { novalidate: true },
    err.el,
    h('div.field', h('label', 'Pick your avatar'), picker.el),
    h('div.field', h('label', { for: 'username' }, 'Username'), username),
    h('div.field', h('label', { for: 'email' }, 'Email'), email),
    pw.el,
    btn,
    h('p.tiny.muted.center', { style: { marginTop: '12px' } }, 'You get 50 bonus coins to start 🪙'));
  form.addEventListener('submit', (e) => {
    e.preventDefault(); err.hide();
    if (pw.input.value.length < 8) return err.show('Password must be at least 8 characters');
    busy(btn, async () => {
      try {
        const me = await post('/api/auth/signup', { email: email.value, password: pw.input.value, username: username.value, avatar: picker.value });
        store.set(me); await store.refresh();
        toast(`Welcome to LOVE ARCADE, ${me.user.username}! 🎉`, 'success');
        ctx.navigate(safeNext(ctx.query), { replace: true });
      } catch (e2) { err.show(e2.message); }
    });
  });
  ctx.el.append(shell('Create your arcade ✨', 'One account for you — your partner can join as a guest.', form,
    h('p.auth-alt', 'Already have an account? ', h('a', { href: '/login' }, 'Sign in'))));
  return { title: 'Get started' };
}

export function forgot(ctx) {
  const err = errorBox();
  const note = h('div.form-note', { hidden: true });
  const email = h('input.input', { id: 'email', type: 'email', required: true, autocomplete: 'email' });
  const btn = h('button.btn.btn-dark.btn-block.btn-lg', { type: 'submit' }, 'Send reset link');
  const form = h('form', { novalidate: true }, err.el, note, h('div.field', h('label', { for: 'email' }, 'Email'), email), btn);
  form.addEventListener('submit', (e) => {
    e.preventDefault(); err.hide();
    busy(btn, async () => {
      try { const r = await post('/api/auth/forgot', { email: email.value }); note.textContent = r.message; note.hidden = false; }
      catch (e2) { err.show(e2.message); }
    });
  });
  ctx.el.append(shell('Forgot your password?', 'We\'ll email you a link to set a new one.', form, h('p.auth-alt', h('a', { href: '/login' }, '← Back to sign in'))));
  return { title: 'Forgot password' };
}

export function reset(ctx) {
  const token = ctx.query.get('token') || '';
  const err = errorBox();
  const pw = pwField('password', 'New password', 'new-password');
  const pw2 = pwField('password2', 'Confirm new password', 'new-password');
  const btn = h('button.btn.btn-dark.btn-block.btn-lg', { type: 'submit' }, 'Save new password');
  const form = h('form', { novalidate: true }, err.el, pw.el, pw2.el, btn);
  if (!token) err.show('This reset link is missing its token. Request a new one.');
  form.addEventListener('submit', (e) => {
    e.preventDefault(); err.hide();
    if (pw.input.value !== pw2.input.value) return err.show('Passwords don\'t match');
    busy(btn, async () => {
      try {
        const me = await post('/api/auth/reset', { token, password: pw.input.value });
        store.set(me); await store.refresh();
        toast('Password updated — you\'re signed in 💗', 'success');
        ctx.navigate('/home', { replace: true });
      } catch (e2) { err.show(e2.message); }
    });
  });
  ctx.el.append(shell('Set a new password', 'Choose something memorable (8+ characters).', form));
  return { title: 'Reset password' };
}
