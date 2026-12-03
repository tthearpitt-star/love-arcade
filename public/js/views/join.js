import { h, clear, put, append } from '../lib/dom.js';
import { post } from '../lib/api.js';
import { store } from '../lib/store.js';
import { avatarEl, avatarPicker, busy, toast } from '../lib/ui.js';
import { GAME_MAP } from '../shared/catalog.js';

export default async function join(ctx) {
  const token = ctx.params.token || null;
  const wrap = h('div.auth-wrap');
  const card = h('div.card.auth-card');
  wrap.append(card);
  ctx.el.append(wrap);

  if (!token) renderCodeEntry();
  else await lookup({ token });

  function renderCodeEntry(message) {
    const input = h('input.input.code', { id: 'code', placeholder: 'LA-XXXX', maxlength: '7', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-label': 'Room code' });
    const err = h('div.form-error', { hidden: !message, role: 'alert' }, message || '');
    const btn = h('button.btn.btn-dark.btn-block.btn-lg', { type: 'submit' }, 'Find room');
    input.addEventListener('input', () => {
      let v = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (v.startsWith('LA')) v = v.slice(2);
      input.value = v ? `LA-${v.slice(0, 4)}` : '';
    });
    const form = h('form', { novalidate: true, onsubmit: (e) => { e.preventDefault(); busy(btn, () => lookup({ code: input.value })); } },
      err, h('div.field', h('label', { for: 'code' }, 'Room code'), input), btn);
    put(card, h('div.center', { style: { fontSize: '48px' } }, '🔑'), h('h1', 'Join a room'), h('p.sub', 'Enter the code your partner shared with you.'), form,
      h('p.auth-alt.tiny', 'Have an invite link? Just open it — it brings you straight here.'));
    setTimeout(() => input.focus(), 50);
  }

  async function lookup(target) {
    put(card, h('div.skeleton', { style: { height: '90px', borderRadius: '50%', width: '90px', margin: '0 auto 14px' } }), h('div.skeleton.sk-line'), h('div.skeleton.sk-line', { style: { width: '60%', margin: '0 auto' } }));
    let p;
    try { p = await post('/api/join/preview', target); }
    catch (e) { return target.code ? renderCodeEntry(e.message) : renderProblem('⚠️', 'Something went wrong', e.message); }
    if (!p.ok && !p.isMember) {
      if (target.code && p.reason === 'invalid') return renderCodeEntry('No open room with that code. Double-check it with your partner.');
      const icons = { expired: '⌛', revoked: '🔁', full: '🔒', closed: '🌙', invalid: '🧭' };
      return renderProblem(icons[p.reason] || '🧭', p.reason === 'full' ? 'This room is full' : 'Invitation not available', p.message);
    }
    if (p.isMember) return ctx.navigate(`/room/${p.roomId}`, { replace: true });
    renderJoin(target, p);
  }

  function renderProblem(em, title, text) {
    put(card, h('div.center', { style: { fontSize: '52px' } }, em), h('h1', title), h('p.sub', text),
      h('div.stack', h('a.btn.btn-primary.btn-block', { href: '/join' }, 'Enter a room code'), h('a.btn.btn-block', { href: store.isRegistered ? '/home' : '/' }, store.isRegistered ? 'Go to my arcade' : 'Go home')));
  }

  function renderJoin(target, p) {
    const game = p.gameId ? GAME_MAP[p.gameId] : null;
    const err = h('div.form-error', { hidden: true, role: 'alert' });
    const head = [
      h('div', { style: { display: 'grid', placeItems: 'center', marginBottom: '10px' } }, avatarEl(p.host?.avatar, 84)),
      h('h1', `${p.host?.username || 'Your partner'} invited you 💗`),
      h('p.sub', game ? `Room ${p.code} · Up next: ${game.emoji} ${game.name}` : `Room ${p.code} · Pick a game together once you're in`),
    ];
    const doJoin = async (body, btn) => busy(btn, async () => {
      err.hidden = true;
      try {
        const r = await post('/api/join', { ...target, ...body });
        await store.refresh();
        toast(r.guest ? `You're in, ${body.nickname}! 🎉` : 'Joined the room 💌', 'success');
        ctx.navigate(`/room/${r.roomId}`, { replace: true });
      } catch (e) { err.textContent = e.message; err.hidden = false; }
    });

    if (store.isRegistered) {
      const btn = h('button.btn.btn-dark.btn-block.btn-lg', { onclick: () => doJoin({}, btn) }, `Join as ${store.user.username}`);
      put(card, ...head, err, h('div', { style: { display: 'grid', placeItems: 'center', marginBottom: '14px' } }, avatarEl(store.user.avatar, 56)), btn);
      return;
    }
    const nickname = h('input.input', { id: 'nick', maxlength: '20', placeholder: 'e.g. Honeybee', autocomplete: 'nickname', value: store.isGuest ? store.user.username : '' });
    const picker = avatarPicker(store.isGuest ? store.user.avatar : { animal: 'bear', color: 'mint' });
    const btn = h('button.btn.btn-dark.btn-block.btn-lg', { type: 'submit' }, 'Join as guest 💌');
    const form = h('form', { novalidate: true, onsubmit: (e) => {
      e.preventDefault();
      const nick = nickname.value.trim();
      if (nick.length < 2) { err.textContent = 'Pick a nickname (2+ characters)'; err.hidden = false; nickname.focus(); return; }
      doJoin({ nickname: nick, avatar: picker.value }, btn);
    } }, err, h('div.field', h('label', 'Choose your avatar'), picker.el), h('div.field', h('label', { for: 'nick' }, 'Your nickname'), nickname), btn);
    const next = target.token ? `/join/${target.token}` : '/join';
    put(card, ...head, form,
      h('p.auth-alt.tiny', 'No account needed. Have one? ', h('a', { href: `/login?next=${encodeURIComponent(next)}` }, 'Sign in instead')));
    setTimeout(() => nickname.focus(), 50);
  }

  return { title: 'Join a room' };
}
