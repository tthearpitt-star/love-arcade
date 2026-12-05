import { h, icon } from '../lib/dom.js';
import { post } from '../lib/api.js';
import { store, prefs } from '../lib/store.js';
import { toast, busy, confirmDialog, modal, avatarEl, autoLite, liteSetting, applyLite } from '../lib/ui.js';

export default function settings(ctx) {
  const u = store.user;
  const toggle = (key, title, desc, dflt, onChange) => {
    const input = h('input', { type: 'checkbox', checked: prefs.get(key, dflt) });
    input.addEventListener('change', () => { prefs.set(key, input.checked); onChange?.(input.checked); toast(`${title} ${input.checked ? 'on' : 'off'}`, 'success', 1500); });
    return h('label.switch', h('span', h('b', title), h('div.tiny.muted', desc)), input);
  };

  const err = h('div.form-error', { hidden: true });
  const cur = h('input.input', { type: 'password', autocomplete: 'current-password', placeholder: 'Current password', 'aria-label': 'Current password' });
  const next = h('input.input', { type: 'password', autocomplete: 'new-password', placeholder: 'New password (8+ characters)', 'aria-label': 'New password' });
  const pwBtn = h('button.btn.btn-dark', { type: 'submit' }, 'Update password');
  const pwForm = h('form', { onsubmit: (e) => { e.preventDefault(); err.hidden = true; busy(pwBtn, async () => {
    try { await post('/api/account/password', { current: cur.value, next: next.value }); cur.value = ''; next.value = ''; toast('Password updated. Other devices were signed out.', 'success'); }
    catch (e2) { err.textContent = e2.message; err.hidden = false; }
  }); } }, err, h('div.stack', cur, next), h('div', { style: { height: '12px' } }), pwBtn);

  async function logout() {
    await post('/api/auth/logout').catch(() => {});
    await store.refresh();
    toast('See you soon 💗', 'success');
    ctx.navigate('/');
  }

  function deleteAccount() {
    const pw = h('input.input', { type: 'password', placeholder: 'Your password', autocomplete: 'current-password', 'aria-label': 'Password' });
    const e2 = h('div.form-error', { hidden: true });
    const btn = h('button.btn.btn-danger', { type: 'submit' }, 'Delete forever');
    const m = modal(h('form', { onsubmit: (e) => { e.preventDefault(); busy(btn, async () => {
      try { await post('/api/account/delete', { password: pw.value }); m.close(); await store.refresh(); toast('Your account was deleted. Take care 💗', 'success'); ctx.navigate('/'); }
      catch (x) { e2.textContent = x.message; e2.hidden = false; }
    }); } }, h('h2', 'Delete your account?'), h('p.muted', 'This permanently removes your profile, progress, coins, match history and achievements. Rooms you host will close.'), e2, pw,
    h('div.modal-actions', h('button.btn', { type: 'button', onclick: () => m.close() }, 'Cancel'), btn)), { label: 'Delete account' });
  }

  ctx.el.append(h('div.page', { style: { maxWidth: '720px' } },
    h('div.page-head', h('h1', 'Settings')),
    h('div.card', h('div.row', avatarEl(u.avatar, 56), h('div', h('b', u.username), h('div.tiny.muted', u.email))), h('div', { style: { height: '12px' } }),
      h('a.btn.btn-sm', { href: '/profile' }, 'Edit profile & avatar')),
    h('div', { style: { height: '16px' } }),
    h('div.card', h('h3', 'Play preferences'),
      toggle('sound', 'Sound effects', 'Soft blips for moves, turns and wins.', true),
      toggle('haptics', 'Vibration', 'Gentle haptics on supported phones.', true),
      toggle('reduceMotion', 'Reduce motion', 'Calmer animations (also follows your device setting).', false, () => store.emit()),
      h('div.opt-row', { style: { marginTop: '12px' } }, h('span', h('b', '⚡ Lite mode'), h('div.tiny.muted', `Lighter effects so games run smoothly on older phones.${autoLite() ? ' Auto picked Lite for this device.' : ''}`)),
        h('div.seg', { role: 'group', 'aria-label': 'Lite mode' }, ['auto', 'on', 'off'].map((v) => h('button', { 'aria-pressed': String(liteSetting() === v), onclick: (e) => { prefs.set('lite', v); applyLite(); e.currentTarget.parentElement.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); } }, v === 'auto' ? 'Auto' : v === 'on' ? 'On' : 'Off'))))),
    h('div', { style: { height: '16px' } }),
    h('div.card', h('h3', 'Change password'), pwForm),
    h('div', { style: { height: '16px' } }),
    h('div.card', h('h3', 'Account'),
      h('div.row.wrap', h('button.btn', { onclick: logout }, icon('logout'), 'Log out'),
        h('button.btn.btn-danger', { onclick: async () => { if (await confirmDialog({ title: 'Delete account?', text: 'You\'ll be asked for your password next.', confirm: 'Continue', danger: true })) deleteAccount(); } }, 'Delete account')))));
  return { title: 'Settings' };
}
