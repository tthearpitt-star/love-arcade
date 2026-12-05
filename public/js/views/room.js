import { h, icon, clear, clock, put, append } from '../lib/dom.js';
import { get, post } from '../lib/api.js';
import { store, prefs } from '../lib/store.js';
import { RoomSocket } from '../lib/socket.js';
import { toast, modal, confirmDialog, avatarEl, burst, confetti, sfx, haptic, copyText, shareLink, busy, empty, isLite, applyLite } from '../lib/ui.js';
import { LIVE_GAMES, GAME_MAP, CATEGORY_MAP, CATEGORIES } from '../shared/catalog.js';
import { RENDERERS } from '../games/index.js';

// Category tabs + game tiles (48 games is too many for one list on a phone).
let pickerCat = null;
function gamePicker(selected, onPick) {
  const wrap = h('div');
  const tabs = [{ id: 'new', emoji: '✨', name: 'New' }, { id: 'all', emoji: '🌈', name: 'All' }, ...CATEGORIES];
  const listFor = (cat) => (cat === 'all' ? LIVE_GAMES : cat === 'new' ? LIVE_GAMES.filter((g) => g.isNew) : LIVE_GAMES.filter((g) => g.category === cat));
  const draw = () => {
    const cat = pickerCat || (selected ? GAME_MAP[selected].category : 'new');
    const list = listFor(cat);
    const surprise = h('button.chip.surprise', { onclick: () => { const pool = list.filter((g) => g.id !== selected); const g = pool[Math.floor(Math.random() * pool.length)]; if (g) { haptic(12); onPick(g.id); } } }, '🎲 Surprise me');
    put(wrap,
      h('div.chips', { role: 'tablist', 'aria-label': 'Game zones' },
        tabs.map((c) => h('button.chip', { role: 'tab', 'aria-selected': String(cat === c.id), 'aria-pressed': String(cat === c.id), onclick: () => { pickerCat = c.id; draw(); wrap.querySelector('.chip[aria-pressed="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); } }, `${c.emoji} ${c.name.replace(' Zone', '')}`))),
      h('div.picker-meta', h('span.muted.tiny', `${list.length} game${list.length === 1 ? '' : 's'}`), surprise),
      h('div.lobby-games', list.map((g) => h('button.lobby-game', { 'aria-pressed': String(selected === g.id), onclick: () => onPick(g.id) },
        h('span.em', { style: { background: CATEGORY_MAP[g.category].tint } }, g.emoji),
        h('span.nm', h('b', g.name), h('small', `${g.duration} min`, g.adult ? h('i.new-tag.adult-tag', '18+') : g.isNew ? h('i.new-tag', 'NEW') : null))))));
  };
  draw();
  return wrap;
}

// ======================= /room/create =======================
export async function create(ctx) {
  let picked = ctx.query.get('game') || null;
  const page = h('div.page', { style: { maxWidth: '820px' } });
  ctx.el.append(page);
  const grid = h('div');
  const btn = h('button.btn.btn-dark.btn-lg.btn-block', { onclick: () => busy(btn, async () => {
    try { const r = await post('/api/rooms', picked ? { gameId: picked } : {}); ctx.navigate(`/room/${r.roomId}?new=1`); }
    catch (e) { toast(e.message, 'error'); }
  }) }, '💌 Create private room');
  function draw() { put(grid, gamePicker(picked, (id) => { picked = picked === id ? null : id; draw(); })); }
  draw();
  page.append(
    h('div.page-head', h('h1', 'Create a private room 💌'), h('p.muted', 'You\'ll get a room code and a secure invite link for your partner. Rooms hold exactly two players.')),
    h('div.card', h('h3', 'Pick a first game (optional)'), h('p.muted.tiny', 'You can switch games any time from the lobby.'), grid, h('div', { style: { height: '18px' } }), btn));
  return { title: 'Create room' };
}

// Fast games use the whole screen: the floating chat buttons move to the header.
const IMMERSIVE = new Set(['pong', 'snake-battle', 'whack-a-mole', 'tap-challenge', 'reaction-race', 'draw-and-guess', 'finish-my-drawing', 'hot-potato', 'tug-of-war', 'copycat-zoo']);

// ======================= /room/:id =======================
export default async function roomView(ctx) {
  const roomId = ctx.params.id;
  const S = { room: null, match: null, messages: [], quick: ['❤️', '😂', '🥰', '😭', '🎮', '✨', '👀', '🫶', '🔥', '👏'], offset: 0, unread: 0, chatOpen: false, typingTimer: null, ended: false, lastSeq: 0, rewardShown: null, game: null, countdownTimer: null };
  const root = h('div.room');
  ctx.el.append(root);
  root.append(h('div.page', h('div.skeleton', { style: { height: '70px', marginTop: '14px' } }), h('div', { style: { height: '14px' } }), h('div.skeleton', { style: { height: '420px', borderRadius: '32px' } })));

  // Validate membership over HTTP first (clear error messages), then go realtime.
  try { await get(`/api/rooms/${roomId}`); }
  catch (e) { renderGone(e.status === 403 ? '🔒' : '🌙', e.status === 403 ? 'This room is private' : 'Room unavailable', e.message); return { title: 'Room' }; }

  // ---------- static frame ----------
  const codeBtn = h('button.room-code', { 'aria-label': 'Copy room code', onclick: () => copyText(S.room.code, `Code ${S.room.code} copied`) }, h('span.code-text', '…'), icon('copy'));
  const connPill = h('span.pill.pill-mint', { 'aria-live': 'polite' }, '● Live');
  const menuWrap = h('div', { style: { position: 'relative' } });
  const menuBtn = h('button.icon-btn', { 'aria-label': 'Room menu', 'aria-haspopup': 'menu', onclick: (e) => { e.stopPropagation(); openMenu(); } }, icon('more'));
  menuWrap.append(menuBtn);
  const top = h('header.room-top',
    h('a.icon-btn', { href: store.isRegistered ? '/home' : '#', 'aria-label': 'Back to home', onclick: (e) => { if (!store.isRegistered) { e.preventDefault(); toast('Use the menu to leave or save your progress 💗'); } } }, icon('back')),
    codeBtn,
    h('button.icon-btn.share-btn', { 'aria-label': 'Share invitation', onclick: shareInvite }, icon('share')),
    h('button.icon-btn.top-heart', { 'aria-label': 'Send a quick reaction ❤️', onclick: () => sendBurst('❤️') }, '❤️'),
    h('button.icon-btn.top-chat', { 'aria-label': 'Open chat', onclick: () => toggleChat(true) }, icon('chat')),
    h('div', { style: { marginLeft: 'auto', display: 'flex', gap: '8px', alignItems: 'center' } }, connPill, menuWrap));
  const players = h('section.players', { 'aria-label': 'Players' });
  const stage = h('section.stage', { 'aria-live': 'polite' });
  const chat = buildChat();
  const fab = h('button.chat-fab', { 'aria-label': 'Open chat', onclick: () => toggleChat(true) }, icon('chat'));
  const reactFab = h('button.react-fab', { 'aria-label': 'Send a quick reaction ❤️', onclick: () => sendBurst('❤️') }, '❤️');
  const scrim = h('div.chat-scrim', { onclick: () => toggleChat(false) });
  put(root, top, h('div.room-body', players, stage, chat.panel), fab, reactFab, scrim);

  // ---------- realtime ----------
  const sock = new RoomSocket(roomId, {
    onStatus: (s) => {
      connPill.className = `pill ${s === 'open' ? 'pill-mint' : 'pill-peach'}`;
      connPill.textContent = s === 'open' ? '● Live' : s === 'reconnecting' ? '◌ Reconnecting…' : s === 'closed' ? '○ Offline' : '◌ Connecting…';
      connPill.title = connPill.textContent.slice(2);
      if (S.game) S.game.setOnline?.(s === 'open');
    },
    onDenied: (m) => { if (!S.ended) renderGone(m.code === 4410 ? '🌙' : '🔒', m.code === 4410 ? 'Room closed' : 'Can\'t open this room', m.message || 'This room is no longer available.'); },
    onMessage: handle,
  });

  function handle(m) {
    switch (m.t) {
      case 'snapshot':
        S.offset = m.serverNow - Date.now();
        S.quick = m.quickReactions || S.quick;
        S.room = m.room; S.messages = m.messages;
        renderAll(); setMatch(m.match, true); chat.renderAll();
        if (ctx.query.get('new') && S.room.members.length < 2 && S.room.hostId === S.room.me) { history.replaceState({}, '', `/room/${roomId}`); setTimeout(shareInvite, 350); }
        break;
      case 'room': {
        const before = S.room;
        S.room = m.room; renderPlayers(); if (!S.match || S.match.status === 'COMPLETED' || S.match.status === 'REMATCH') renderStage(); else updateResult();
        if (before && before.members.length < 2 && m.room.members.length === 2 && m.room.hostId === m.room.me) { sfx.turn(); haptic(30); }
        break;
      }
      case 'match': setMatch(m.match); break;
      case 'gstream': if (S.game && S.game.matchId === m.matchId) S.game.renderer.stream?.(m.ev); break;
      case 'chat': chat.add(m.message); break;
      case 'chat_update': chat.update(m.message); break;
      case 'history': S.messages = m.messages; chat.renderAll(); break;
      case 'burst': burst(m.emoji); if (m.from !== S.room?.me) haptic(8); break;
      case 'typing': chat.typing(m.userId); break;
      case 'toast': toast(m.text, m.kind || 'info'); break;
      case 'reward': showReward(m.reward, m.matchId); break;
      case 'error': toast(m.message, 'error'); break;
      case 'kicked': case 'closed':
        S.ended = true; sock.stop();
        renderGone(m.t === 'kicked' ? '👋' : '🌙', m.t === 'kicked' ? 'You were removed from the room' : 'Room closed', m.message);
        if (store.isGuest) post('/api/auth/logout').then(() => store.refresh()).catch(() => {});
        break;
      default: break;
    }
  }

  // ---------- helpers ----------
  const me = () => S.room?.me;
  const meMember = () => S.room?.members.find((x) => x.id === me());
  const partner = () => S.room?.members.find((x) => x.id !== me());
  const isHost = () => S.room?.hostId === me();
  const send = (msg) => { if (!sock.send(msg)) toast('Reconnecting… try again in a moment', 'warn'); };
  const inviteUrl = async () => (await get(`/api/rooms/${roomId}/invite`)).inviteUrl;
  function serverNow() { return Date.now() + S.offset; }

  function renderAll() { codeBtn.querySelector('.code-text').textContent = S.room.code; renderPlayers(); renderStage(); }

  function renderPlayers() {
    const r = S.room;
    const host = r.members.find((m) => m.role === 'host');
    const guest = r.members.find((m) => m.role !== 'host');
    const gameId = S.match?.gameId || r.lobby.gameId;
    const board = gameId ? r.scoreboard[gameId] : null;
    const turnIdx = S.match?.status === 'PLAYING' ? S.match.view?.turn : null;
    const side = (m, idx, right) => {
      if (!m) return h('div.player', { class: right ? 'right' : '' }, h('span.avatar', { style: { '--size': '48px', background: 'var(--cream)', boxShadow: 'none', border: '2px dashed var(--line-2)' } }, '💌'), h('div.info', h('span.name.muted', 'Waiting…'), h('div.tags', h('span.pill.pill-soon', 'Invite pending'))));
      return h('div.player', { class: [right ? 'right' : '', turnIdx === idx && S.match.view?.done !== true ? 'turn' : ''].join(' ') },
        avatarEl(m.avatar, 48, { online: m.online }),
        h('div.info', h('span.name', m.username),
          h('div.tags',
            m.id === r.me ? h('span.pill', 'You') : null,
            m.role === 'host' ? h('span.pill.pill-pink', '👑 Host') : h('span.pill.pill-sky', m.isGuest ? 'Guest' : 'Player'),
            r.phase === 'lobby' ? (m.ready ? h('span.pill.pill-mint', '✓ Ready') : h('span.pill.pill-soon', 'Not ready')) : null,
            !m.online ? h('span.pill.pill-peach', 'Offline') : null)));
    };
    const score = board && host ? `${board.wins[host.id] || 0} – ${guest ? board.wins[guest.id] || 0 : 0}` : 'VS';
    put(players, side(host, 0, false),
      h('div.vs', h('span.score', score), h('small', gameId ? GAME_MAP[gameId].name : 'Pick a game'), board?.draws ? h('small', `${board.draws} draw${board.draws > 1 ? 's' : ''}`) : null),
      side(guest, 1, true));
  }

  // ---------- stage ----------
  function setMatch(match, fromSnapshot = false) {
    const prev = S.match;
    S.match = match;
    root.classList.toggle('inlobby', !match);
    if (!match) { root.classList.remove('immersive', 'ingame'); wakeLock(false); S.chromeKey = null; destroyGame(); renderStage(); renderPlayers(); return; }
    if (match.status === 'STARTING') { destroyGame(); S.offset = match.serverNow - Date.now(); renderStage(); renderPlayers(); return; }
    S.offset = match.serverNow - Date.now();
    if (!S.game || S.game.matchId !== match.id) { renderStage(); }
    else S.game.renderer.update(match);
    // feedback
    const v = match.view;
    if (!fromSnapshot && prev?.id === match.id && match.status === 'PLAYING' && v?.yourTurn && !prev.view?.yourTurn) { sfx.turn(); haptic(20); }
    if (match.status === 'COMPLETED' && prev?.status === 'PLAYING' && !fromSnapshot) celebrate(match);
    // Fast games stream ~30 updates/s: only touch the chrome when something visible changed.
    root.classList.toggle('immersive', IMMERSIVE.has(match.gameId) && match.status === 'PLAYING');
    root.classList.toggle('ingame', ['PLAYING', 'COMPLETED', 'REMATCH'].includes(match.status));
    wakeLock(match.status === 'PLAYING');
    const chromeKey = JSON.stringify([match.id, match.status, match.paused, v?.turn, v?.done, match.rematch]);
    if (chromeKey !== S.chromeKey) { S.chromeKey = chromeKey; renderPlayers(); updateResult(); }
  }

  function destroyGame() { if (S.game) { S.game.renderer.destroy?.(); S.game = null; } clearInterval(S.countdownTimer); }

  function renderStage() {
    const r = S.room; if (!r) return;
    const m = S.match;
    if (m?.status === 'STARTING') return renderCountdown(m);
    if (m && (m.status === 'PLAYING' || m.status === 'COMPLETED' || m.status === 'REMATCH')) {
      if (S.game?.matchId === m.id) { updateResult(); return; }
      destroyGame();
      const make = RENDERERS[m.gameId];
      const playersArr = m.players.map((id) => r.members.find((x) => x.id === id) || { id, username: 'Player', avatar: {} });
      const renderer = make({
        meIdx: m.you, players: playersArr, options: m.options,
        act: (action) => sock.act(action),
        serverNow, toast, sfx, haptic,
      });
      S.game = { matchId: m.id, renderer, resultEl: h('div') };
      const g = GAME_MAP[m.gameId];
      const pausedBanner = h('div.paused-banner', { hidden: true }, h('div', h('div', { style: { fontSize: '40px' } }, '⏸️'), h('div', 'Paused — waiting for your partner to reconnect…')));
      S.game.paused = pausedBanner;
      put(stage, h('div.stage-title', h('h2', `${g.emoji} ${g.name}`)), renderer.el, S.game.resultEl, pausedBanner);
      renderer.update(m);
      updateResult();
      return;
    }
    destroyGame();
    renderLobby();
  }

  function renderCountdown(m) {
    destroyGame();
    const g = GAME_MAP[m.gameId];
    const num = h('b', '3');
    put(stage, h('div.stage-title', h('h2', `${g.emoji} ${g.name}`), h('p.muted', 'Get ready…')), h('div', { style: { minHeight: '300px' } }), h('div.countdown', num));
    const tick = () => {
      const left = Math.ceil((m.startsAt - serverNow()) / 1000);
      num.textContent = left > 0 ? String(left) : 'GO!';
      if (left > 0) sfx.tick();
    };
    tick();
    S.countdownTimer = setInterval(tick, 1000);
  }

  function updateResult() {
    if (!S.game || !S.match) return;
    const m = S.match;
    S.game.paused.hidden = !(m.paused && m.status === 'PLAYING');
    const box = S.game.resultEl;
    if (m.status !== 'COMPLETED' && m.status !== 'REMATCH') { clear(box); return; }
    const res = m.result;
    const myId = me();
    const names = m.players.map((id) => S.room.members.find((x) => x.id === id)?.username || 'Player');
    const won = res.winnerId === myId;
    const title = res.coop ? 'You did it together! 💞' : res.draw ? 'It\'s a draw! 🤝' : won ? 'You won! 🏆' : `${names[m.players.indexOf(res.winnerId)]} won! 🎉`;
    const iRequested = m.rematch.includes(myId);
    const theyRequested = m.rematch.some((id) => id !== myId);
    const bothHere = S.room.members.length === 2;
    const rematchBtn = h('button.btn.btn-dark', { disabled: iRequested || !bothHere, onclick: () => { send({ t: 'rematch' }); sfx.tap(); } },
      iRequested ? 'Waiting for partner…' : theyRequested ? '✅ Accept rematch' : '🔁 Rematch');
    const lobbyBtn = h('button.btn', { onclick: () => send({ t: 'lobby' }) }, '🏠 Back to lobby');
    const board = S.room.scoreboard[m.gameId];
    put(box, h('div.result-card',
      h('div.trophy', res.coop ? '💞' : res.draw ? '🤝' : won ? '🏆' : '🎉'),
      h('h2', title),
      res.coop && res.summary?.syncPct != null ? h('p', { style: { fontWeight: 800 } }, `You were ${res.summary.syncPct}% in sync 💗${res.summary.label ? ` — ${res.summary.label}` : ''}`) : null,
      res.coop && res.summary?.matches?.length ? h('p', { style: { fontWeight: 800 } }, `💌 ${res.summary.matches.length} date${res.summary.matches.length > 1 ? 's' : ''} planned: ${res.summary.matches.map((d) => d.text).join(' · ')}`) : null,
      h('div.final-score',
        ...m.players.map((id, i) => {
          const mem = S.room.members.find((x) => x.id === id);
          return [i === 1 ? h('span', { style: { fontWeight: 800, color: 'var(--ink-3)' } }, res.coop && m.gameId === 'truth-or-dare' ? '💗' : '–') : null,
            h('div.side', avatarEl(mem?.avatar, 44), h('span.num', String(res.scores[i])), h('span.tiny', names[i]))];
        })),
      board ? h('div.series', `Series: ${names[0]} ${board.wins[m.players[0]] || 0} · ${names[1]} ${board.wins[m.players[1]] || 0}${board.draws ? ` · ${board.draws} draws` : ''}`) : null,
      res.forfeit ? h('div.forfeit-card', { class: res.forfeit.wild ? 'wild' : '' },
        h('div.kind', res.forfeit.together ? (res.forfeit.wild ? '🔥 Celebrate together' : '🎉 Celebrate together') : res.forfeit.loserId === myId ? (res.forfeit.wild ? '😈 Your forfeit' : '🤡 Your forfeit') : `${res.forfeit.wild ? '😈' : '🤡'} ${names[m.players.indexOf(res.forfeit.loserId)]}'s forfeit`),
        h('div.ff-text', res.forfeit.text)) : null,
      S.game.rewardEl || null,
      h('div.result-actions', rematchBtn, lobbyBtn),
      theyRequested && !iRequested ? h('p.tiny.muted', { style: { marginTop: '8px', fontWeight: 800 } }, `${partner()?.username} wants a rematch!`) : null));
  }

  function celebrate(m) {
    const res = m.result;
    if (res.coop || res.winnerId === me()) { confetti(); sfx.win(); haptic(40); }
    else if (res.draw) sfx.tap(); else sfx.lose();
  }

  function showReward(reward, matchId) {
    const box = h('div.reward-box',
      ...reward.breakdown.map((b) => h('div.line', h('span', b.label), h('span', `+${b.xp} XP${b.coins ? ` · +${b.coins} 🪙` : ''}`))),
      reward.breakdown.length ? h('div.line.total', h('span', 'Total'), h('span', `+${reward.xp} XP · +${reward.coins} 🪙`)) : null,
      reward.leveledUp ? h('div.line', { style: { color: 'var(--plum)' } }, h('span', `🌟 Level up! You're now level ${reward.level}`)) : null);
    for (const a of reward.achievements || []) toast(`${a.icon} Achievement unlocked: ${a.name}`, 'success', 4500);
    if (reward.progress && store.me) store.me.progress = reward.progress;
    if (!reward.breakdown.length) return;
    if (S.game && S.match?.id === matchId) { S.game.rewardEl = box; updateResult(); }
  }

  // ---------- lobby ----------
  function renderLobby() {
    const r = S.room;
    const both = r.members.length === 2;
    const mine = meMember();
    const sel = r.lobby.gameId;
    const parts = [];
    if (!both) {
      parts.push(h('div.invite-card',
        h('div', { style: { fontSize: '40px' } }, '💌'),
        h('h2', { style: { margin: '4px 0' } }, isHost() ? 'Invite your favourite person' : 'Waiting for the host'),
        h('p.muted', { style: { marginBottom: '4px' } }, 'Share this code or the invite link. The room fits exactly two.'),
        h('div.big-code', r.code),
        isHost() ? h('div', { style: { display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' } },
          h('button.btn.btn-dark', { onclick: shareInvite }, icon('share'), 'Share invite'),
          h('button.btn', { onclick: async (e) => busy(e.currentTarget, async () => copyText(await inviteUrl(), 'Invite link copied 💌')) }, icon('copy'), 'Copy link')) : null));
    }
    parts.push(h('div', { style: { marginTop: both ? '0' : '18px' } },
      h('h2', { style: { fontSize: '1.3rem' } }, sel ? 'Up next' : 'Pick a game together'),
      h('p.muted.tiny', { style: { marginTop: '-4px' } }, 'Either of you can choose. Changing the game resets “ready”.'),
      gamePicker(sel, (id) => { if (sel !== id) { send({ t: 'select', gameId: id }); sfx.tap(); } })));
    if (sel) parts.push(optionsPanel(sel));
    const ready = !!mine?.ready;
    const adultBlocked = sel && GAME_MAP[sel].adult && !(r.lobby.consent.wild?.me && r.lobby.consent.wild?.partner);
    const canStart = r.status === 'READY' && !adultBlocked;
    parts.push(h('div.ready-bar',
      h('button.btn', { class: ready ? 'btn-mint' : 'btn-primary', disabled: !sel, onclick: () => { send({ t: 'ready', ready: !ready }); sfx.tap(); haptic(); } }, ready ? '✓ I\'m ready' : 'Ready up'),
      h('button.btn.btn-dark', { disabled: !canStart, onclick: () => send({ t: 'start' }) }, canStart ? '▶ Start game' : !both ? 'Waiting for partner' : !sel ? 'Pick a game' : adultBlocked ? '🔞 Both opt in first' : 'Both must be ready')));
    put(stage, ...parts);
  }

  function seg(label, key, values, current, fmt = (v) => v) {
    return h('div.opt-row', h('span.label', label), h('div.seg', { role: 'group', 'aria-label': label }, values.map((v) => h('button', { 'aria-pressed': String(current === v), onclick: () => send({ t: 'options', options: { [key]: v } }) }, fmt(v)))));
  }

  function optionsPanel(gameId) {
    const o = S.room.lobby.options || {};
    const c = S.room.lobby.consent;
    const rows = [];
    if (gameId === 'would-you-rather') rows.push(seg('Questions', 'count', [5, 10, 15], o.count));
    if (gameId === 'who-knows-better') rows.push(seg('Questions each', 'perPlayer', [3, 5, 7], o.perPlayer));
    if (gameId === 'memory-match') rows.push(seg('Pairs', 'pairs', [8, 10, 12], o.pairs));
    if (gameId === 'word-scramble') rows.push(seg('Words', 'count', [4, 6, 8], o.count));
    if (gameId === 'emoji-riddles') rows.push(seg('Riddles', 'count', [5, 8, 10], o.count), seg('Mode', 'timed', [false, true], o.timed, (v) => (v ? '⏱ Timed' : 'Relaxed')));
    const AGE_TEXT = {
      spicy: ['🌶️ Spicy 18+ cards', 'These flirty cards are for consenting adults only. They appear only if you BOTH turn them on, and you can always skip or pass. Are you 18 or older and happy to include them?'],
      wild: ['🔥 After Dark (18+)', 'After Dark is steamy, adults-only content for couples. It only unlocks when you BOTH confirm, and anything can be skipped at any time. Are you 18 or older and happy to play?'],
    };
    const pack = (key, title, desc, adult) => {
      const input = h('input', { type: 'checkbox', checked: c[key]?.me });
      input.addEventListener('change', async () => {
        if (input.checked && adult) {
          const [t, text] = AGE_TEXT[key];
          const ok = await confirmDialog({ title: t, text, confirm: 'Yes, I\'m 18+', cancel: 'Not now' });
          if (!ok) { input.checked = false; return; }
        }
        send({ t: 'consent', pack: key, on: input.checked });
      });
      const both = c[key]?.me && c[key]?.partner;
      return h('label.switch', { class: key === 'wild' ? 'adult-switch' : '' }, h('span', h('b', title), h('div.tiny.muted', desc),
        h('div.tiny', { style: { fontWeight: 800, color: both ? 'var(--success)' : 'var(--ink-3)' } },
          both ? '✓ On for both of you' : c[key]?.partner ? `${partner()?.username} turned this on — switch it on to include it` : c[key]?.me ? 'Waiting for your partner to opt in' : 'Off')), input);
    };
    if (GAME_MAP[gameId].adult) rows.push(pack('wild', '🔥 After Dark — 18+ only', 'Both of you confirm you\'re 18+ and want steamy content. Skip anything, any time.', true));
    if (gameId === 'truth-or-dare') {
      rows.push(seg('Rounds each', 'rounds', [5, 10, 15], o.rounds));
      rows.push(pack('midnight', '🌑 Midnight deck', 'Dark-romance mood: deep, intense, mysterious.', false));
      rows.push(pack('spicy', '🌶️ Spicy 18+ deck', 'Flirty adults-only cards. Both players must opt in.', true));
      rows.push(pack('wild', '🔥 Wild 18+ deck', 'The boldest After Dark cards. Both players must opt in.', true));
      const custom = S.room.custom;
      rows.push(h('div.opt-row', h('span', h('b', '✍️ Custom cards'), h('div.tiny.muted', `${custom.length} in this room`)),
        h('div.row', seg('', 'useCustom', [true, false], o.useCustom !== false, (v) => (v ? 'Use' : 'Skip')), h('button.btn.btn-sm', { onclick: addCustomCard }, '+ Add'))));
    }
    for (const o2 of GAME_MAP[gameId].opts || []) rows.push(h('div.opt-row', h('span.label', o2.label), h('div.seg', { role: 'group', 'aria-label': o2.label, style: { flexWrap: 'wrap' } }, o2.values.map(([val, lbl]) => h('button', { 'aria-pressed': String(o[o2.key] === val), onclick: () => send({ t: 'options', options: { [o2.key]: val } }) }, lbl)))));
    if (!rows.length) return h('div');
    return h('div.card.card-soft', { style: { marginTop: '16px' } }, h('h3', 'Options'), h('div.options', rows));
  }

  function addCustomCard() {
    let kind = 'truth';
    const text = h('textarea.input', { rows: '3', maxlength: '200', placeholder: 'e.g. What song makes you think of us?' });
    const kinds = h('div.seg');
    const drawKinds = () => put(kinds, ...['truth', 'dare'].map((k) => h('button', { type: 'button', 'aria-pressed': String(kind === k), onclick: () => { kind = k; drawKinds(); } }, k === 'truth' ? '💭 Truth' : '🔥 Dare')));
    drawKinds();
    const m = modal(h('form', { onsubmit: (e) => {
      e.preventDefault();
      if (text.value.trim().length < 5) return toast('Write at least a few words ✍️', 'warn');
      send({ t: 'custom', kind, text: text.value.trim() }); m.close(); toast('Card added to the deck 💌', 'success');
    } }, h('h2', 'Add a custom card'), h('p.muted', 'Custom cards join the deck for this room (and your future rooms if you have an account).'), kinds, h('div', { style: { height: '12px' } }), text,
    h('div.modal-actions', h('button.btn', { type: 'button', onclick: () => m.close() }, 'Cancel'), h('button.btn.btn-dark', { type: 'submit' }, 'Add card'))), { label: 'Add custom card' });
  }

  // ---------- invites & menu ----------
  async function shareInvite() {
    if (!isHost()) return copyText(S.room.code, `Code ${S.room.code} copied`);
    try {
      const url = await inviteUrl();
      const m = modal(h('div.center',
        h('div', { style: { fontSize: '44px' } }, '💌'), h('h2', 'Invite your partner'),
        h('p.muted', 'Send this link — it opens straight into your room. Or share the code.'),
        h('div.big-code', { style: { fontFamily: 'var(--font-display)', fontSize: '2.2rem', letterSpacing: '.12em', color: 'var(--plum)' } }, S.room.code),
        h('input.input', { value: url, readonly: true, onclick: (e) => e.target.select(), 'aria-label': 'Invite link' }),
        h('div.modal-actions',
          h('button.btn', { onclick: () => copyText(url, 'Invite link copied 💌') }, icon('copy'), 'Copy'),
          h('button.btn.btn-dark', { onclick: () => { shareLink({ title: 'Play with me on LOVE ARCADE 💗', text: `Join my room ${S.room.code} on LOVE ARCADE 💗`, url }); m.close(); } }, icon('share'), 'Share'))), { label: 'Invite' });
    } catch (e) { toast(e.message, 'error'); }
  }

  function openMenu() {
    const existing = menuWrap.querySelector('.menu');
    if (existing) return existing.remove();
    const p = partner();
    const items = [
      h('button', { onclick: shareInvite }, icon('share'), 'Share invitation'),
      h('button', { onclick: () => copyText(S.room.code, `Code ${S.room.code} copied`) }, icon('copy'), `Copy code ${S.room.code}`),
      isHost() ? h('button', { onclick: regenerate }, icon('refresh'), 'New invite link') : null,
      S.match && (S.match.status === 'PLAYING' || S.match.status === 'STARTING') ? h('button', { onclick: endToLobby }, icon('home'), 'End game & return to lobby') : null,
      h('button', { onclick: soundToggle }, prefs.get('sound', true) ? '🔊' : '🔇', prefs.get('sound', true) ? 'Sound on' : 'Sound off'),
      h('button', { onclick: () => { const on = !isLite(); prefs.set('lite', on ? 'on' : 'off'); applyLite(); toast(on ? 'Lite mode on ⚡ smoother on older phones' : 'Lite mode off ✨'); } }, '⚡', isLite() ? 'Lite mode: on' : 'Lite mode: off'),
      store.isGuest ? h('button', { onclick: upgradeGuest }, icon('star'), 'Save my progress (free account)') : null,
      p ? h('button', { onclick: () => send({ t: 'block', blocked: !S.room.blockedPartner }) }, icon('ban'), S.room.blockedPartner ? `Unblock ${p.username}'s chat` : `Block ${p.username}'s chat`) : null,
      p ? h('button', { onclick: () => report() }, icon('flag'), 'Report a problem') : null,
      isHost() && p ? h('button.danger', { onclick: kick }, icon('kick'), `Remove ${p.username}`) : null,
      h('button.danger', { onclick: leave }, icon('door'), isHost() ? 'Close room' : 'Leave room'),
    ];
    const menu = h('div.menu', { role: 'menu' }, items);
    menuWrap.append(menu);
    setTimeout(() => document.addEventListener('click', () => menu.remove(), { once: true }), 0);
  }

  async function endToLobby() {
    if (await confirmDialog({ title: 'End this game?', text: 'You\'ll both go back to the lobby. Unfinished games don\'t count towards stats.', confirm: 'End game' })) send({ t: 'lobby' });
  }

  function soundToggle() { const on = !prefs.get('sound', true); prefs.set('sound', on); toast(on ? 'Sound on 🔊' : 'Sound off 🔇'); }

  async function regenerate() {
    if (!(await confirmDialog({ title: 'Create a new invite link?', text: 'The old link will stop working. The room code stays the same.', confirm: 'New link' }))) return;
    try { const r = await post(`/api/rooms/${roomId}/invite`); copyText(r.inviteUrl, 'New invite link copied 💌'); } catch (e) { toast(e.message, 'error'); }
  }

  async function kick() {
    const p = partner();
    if (await confirmDialog({ title: `Remove ${p.username}?`, text: 'They\'ll be removed from this room. Create a new invite link afterwards if needed.', confirm: 'Remove', danger: true })) send({ t: 'kick' });
  }

  async function leave() {
    const ok = await confirmDialog({ title: isHost() ? 'Close this room?' : 'Leave this room?', text: isHost() ? 'The room closes for both of you. Your progress is saved.' : 'You can rejoin with the invite link while the room is open.', confirm: isHost() ? 'Close room' : 'Leave', danger: true });
    if (!ok) return;
    try {
      S.ended = true;
      await post(`/api/rooms/${roomId}/leave`);
      sock.stop();
      if (store.isGuest) { await post('/api/auth/logout').catch(() => {}); await store.refresh(); ctx.navigate('/'); }
      else ctx.navigate('/home');
    } catch (e) { S.ended = false; toast(e.message, 'error'); }
  }

  function report(messageId) {
    const reason = h('textarea.input', { rows: '3', maxlength: '300', placeholder: 'What happened?' });
    const m = modal(h('form', { onsubmit: (e) => { e.preventDefault(); if (reason.value.trim().length < 3) return; send({ t: 'report', messageId, reason: reason.value.trim() }); m.close(); } },
      h('h2', 'Report a problem'), h('p.muted', 'Reports are saved for review. You can also block chat from this player in the room menu.'), reason,
      h('div.modal-actions', h('button.btn', { type: 'button', onclick: () => m.close() }, 'Cancel'), h('button.btn.btn-danger', { type: 'submit' }, 'Send report'))), { label: 'Report' });
  }

  function upgradeGuest() {
    const err = h('div.form-error', { hidden: true });
    const email = h('input.input', { type: 'email', placeholder: 'Email', autocomplete: 'email', required: true });
    const username = h('input.input', { placeholder: 'Username', value: store.user.username, required: true });
    const pw = h('input.input', { type: 'password', placeholder: 'Password (8+ characters)', autocomplete: 'new-password', required: true });
    const btn = h('button.btn.btn-dark', { type: 'submit' }, 'Create account');
    const m = modal(h('form', { onsubmit: (e) => { e.preventDefault(); busy(btn, async () => {
      try { const me2 = await post('/api/auth/upgrade', { email: email.value, username: username.value, password: pw.value }); store.set(me2); await store.refresh(); m.close(); toast('Account created — your progress is saved! 🎉 +50 coins', 'success', 4500); }
      catch (e2) { err.textContent = e2.message; err.hidden = false; }
    }); } }, h('h2', 'Save your progress 💾'), h('p.muted', 'Keep your XP, coins and match history, host your own rooms and unlock cosmetics. You stay in this room.'),
    err, h('div.stack', username, email, pw), h('div.modal-actions', h('button.btn', { type: 'button', onclick: () => m.close() }, 'Later'), btn)), { label: 'Save progress' });
  }

  function sendBurst(emoji) { send({ t: 'burst', emoji }); haptic(8); }

  // ---------- chat ----------
  function buildChat() {
    const log = h('div.chat-log', { role: 'log', 'aria-label': 'Chat messages', 'aria-live': 'polite' });
    const typingEl = h('div.typing');
    const input = h('textarea.input', { rows: '1', maxlength: '300', placeholder: 'Send a sweet message…', 'aria-label': 'Message' });
    const count = h('span.tiny.muted', { style: { minWidth: '52px', textAlign: 'right', fontWeight: 800 } });
    const sendBtn = h('button.icon-btn', { type: 'submit', 'aria-label': 'Send message', style: { background: 'var(--plum)', color: '#fff', width: '46px', height: '46px', borderRadius: '50%' } }, icon('send'));
    const quick = h('div.quick-reacts', { role: 'toolbar', 'aria-label': 'Quick reactions' });
    const closeBtn = h('button.icon-btn.chat-close', { 'aria-label': 'Close chat', onclick: () => toggleChat(false) }, icon('x'));
    const form = h('form.chat-form', { onsubmit: (e) => { e.preventDefault(); submit(); } }, input, sendBtn);
    const panel = h('aside.chat.chat-panel', { 'aria-label': 'Room chat' },
      h('div.chat-head', h('h3', '💬 Chat'), h('div.row', count, closeBtn)), log, typingEl, quick, form);
    let lastTyping = 0;
    input.addEventListener('input', () => {
      input.style.height = 'auto'; input.style.height = `${Math.min(120, input.scrollHeight)}px`;
      count.textContent = input.value.length > 240 ? `${input.value.length}/300` : '';
      if (Date.now() - lastTyping > 1500 && input.value) { lastTyping = Date.now(); sock.send({ t: 'typing' }); }
    });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } });
    function submit() {
      const body = input.value.trim();
      if (!body) return;
      if (body.length > 300) return toast('Messages can be up to 300 characters', 'warn');
      if (!sock.send({ t: 'chat', body, cid: Math.random().toString(36).slice(2) })) return toast('Reconnecting… your message wasn\'t sent', 'warn');
      input.value = ''; input.style.height = 'auto'; count.textContent = '';
    }
    const nearBottom = () => log.scrollHeight - log.scrollTop - log.clientHeight < 120;
    const scrollDown = () => { log.scrollTop = log.scrollHeight; };
    function msgEl(m) {
      if (m.kind === 'system') return h('div.msg.system', { dataset: { id: m.id } }, h('div.bubble', m.body));
      const mine = m.userId === S.room?.me;
      const bubble = h('div.bubble', { tabindex: '0', role: 'button', 'aria-label': `Message from ${m.username}: ${m.body}. Press to react.` }, m.body);
      const reactions = h('div.reactions', Object.entries(m.reactions || {}).map(([e, users]) => h('button', { class: users.includes(S.room?.me) ? 'me' : '', 'aria-label': `${e} ${users.length}`, onclick: () => sock.send({ t: 'react', messageId: m.id, emoji: e }) }, `${e} ${users.length}`)));
      const wrapEl = h('div', { style: { position: 'relative', minWidth: 0 } }, bubble, reactions, h('div.meta', `${mine ? 'You' : m.username} · ${clock(m.createdAt)}`));
      const open = () => {
        if (wrapEl.querySelector('.react-pop')) return;
        const pop = h('div.react-pop', S.quick.map((e) => h('button', { 'aria-label': `React ${e}`, onclick: (ev) => { ev.stopPropagation(); sock.send({ t: 'react', messageId: m.id, emoji: e }); pop.remove(); } }, e)),
          !mine ? h('button.more', { onclick: (ev) => { ev.stopPropagation(); pop.remove(); report(m.id); } }, 'Report') : null);
        wrapEl.append(pop);
        setTimeout(() => document.addEventListener('click', () => pop.remove(), { once: true }), 0);
      };
      bubble.addEventListener('click', open);
      bubble.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
      return h('div.msg', { class: mine ? 'mine' : '', dataset: { id: m.id } }, avatarEl(m.avatar, 30), wrapEl);
    }
    function renderAll() {
      clear(log);
      if (!S.messages.length) log.append(empty('💬', 'Say hi!', 'Messages and reactions are private to this room.'));
      else append(log, S.messages.map(msgEl));
      put(quick, ...S.quick.map((e) => h('button', { 'aria-label': `Send ${e}`, onclick: () => sendBurst(e) }, e)));
      requestAnimationFrame(scrollDown);
    }
    function add(m) {
      const stick = nearBottom() || m.userId === S.room?.me;
      if (!S.messages.length) clear(log);
      S.messages.push(m);
      if (S.messages.length > 200) { S.messages.shift(); log.firstChild?.remove(); }
      log.append(msgEl(m));
      typingEl.textContent = '';
      if (stick) requestAnimationFrame(scrollDown);
      if (m.userId !== S.room?.me && m.kind !== 'system') {
        sfx.msg();
        if (!S.chatOpen && matchMedia('(max-width: 899px)').matches) { S.unread++; drawBadge(); }
      }
    }
    function update(m) {
      const i = S.messages.findIndex((x) => x.id === m.id);
      if (i < 0) return;
      S.messages[i] = m;
      const old = log.querySelector(`[data-id="${m.id}"]`);
      old?.replaceWith(msgEl(m));
    }
    function typing(userId) {
      const p = S.room?.members.find((x) => x.id === userId);
      if (!p) return;
      typingEl.textContent = `${p.username} is typing…`;
      clearTimeout(S.typingTimer);
      S.typingTimer = setTimeout(() => { typingEl.textContent = ''; }, 2500);
    }
    return { panel, renderAll, add, update, typing, focus: () => input.focus() };
  }

  function drawBadge() {
    for (const b of [fab, top.querySelector('.top-chat')]) {
      b.querySelector('.badge-dot')?.remove();
      if (S.unread) b.append(h('span.badge-dot', String(Math.min(S.unread, 9))));
    }
  }

  // Keep the screen awake while a match is running (phones dim mid-game otherwise).
  let lock = null, wantLock = false;
  async function wakeLock(on) {
    wantLock = on;
    try {
      if (on && !lock && 'wakeLock' in navigator && document.visibilityState === 'visible') { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); }
      else if (!on && lock) { const l = lock; lock = null; await l.release(); }
    } catch { lock = null; }
  }
  const onVis = () => { if (document.visibilityState === 'visible' && wantLock) wakeLock(true); };
  document.addEventListener('visibilitychange', onVis);

  // Keep the chat sheet above the on-screen keyboard (iOS doesn't resize the page).
  const vv = window.visualViewport;
  const onViewport = () => {
    if (!vv) return;
    const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    chat.panel.style.setProperty('--kb', `${kb > 80 ? kb : 0}px`);
  };
  vv?.addEventListener('resize', onViewport); vv?.addEventListener('scroll', onViewport);
  document.documentElement.classList.add('in-room');

  function toggleChat(open) {
    S.chatOpen = open;
    chat.panel.classList.toggle('open', open);
    scrim.classList.toggle('open', open);
    if (open) { S.unread = 0; drawBadge(); setTimeout(() => { chat.panel.querySelector('.chat-log').scrollTop = 1e9; if (matchMedia('(min-width: 600px)').matches) chat.focus(); }, 320); }
  }

  function renderGone(em, title, text) {
    S.ended = true;
    destroyGame();
    put(root, h('div.page', h('div.empty', { style: { marginTop: '60px', maxWidth: '520px', marginInline: 'auto' } },
      h('div.em', em), h('h3', title), h('p', text),
      h('div', { style: { display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' } },
        store.isRegistered ? h('a.btn.btn-dark', { href: '/home' }, 'Back to my arcade') : h('a.btn.btn-dark', { href: '/' }, 'Go home'),
        h('a.btn', { href: '/join' }, 'Join another room')))));
  }

  return {
    title: 'Room',
    destroy() {
      S.ended = true; sock.stop(); destroyGame(); clearTimeout(S.typingTimer); wakeLock(false);
      document.removeEventListener('visibilitychange', onVis); vv?.removeEventListener('resize', onViewport); vv?.removeEventListener('scroll', onViewport);
      document.documentElement.classList.remove('in-room');
    },
  };
}
