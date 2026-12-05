// Funny Zone renderers: Love Libs, Most Likely To, Balloon Pop, Hot Potato,
// Tug of War, Bluff Battle, write & rate games and Copycat Zoo.
// Phone-first: big thumbs-sized targets, haptics and silly sounds everywhere.
import { h, put, sender, banner, dots, nameOf, partnerName, waiting, nextButton, scoreLine, timerBar, avatarEl } from './common.js';

const changed = () => { let last = ''; return (key) => { if (key === last) return false; last = key; return true; }; };
const fire = (ctx, action) => ctx.act(action).catch(() => {});
const shake = (el) => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
const realName = (ctx, i) => ctx.players[i]?.username || (i === 0 ? 'Player 1' : 'Player 2');
const winsLine = (ctx, v, extra = '') => `Round ${v.round} · You ${v.wins[ctx.meIdx]} – ${v.wins[1 - ctx.meIdx]} ${partnerName(ctx)}${extra}`;

// ======================= Love Libs =======================
const WORD_BANK = {
  noun: ['toaster', 'rubber duck', 'burrito', 'trampoline', 'lava lamp', 'kazoo', 'traffic cone', 'disco ball'],
  nouns: ['socks', 'pickles', 'marshmallows', 'tiny hats', 'spoons', 'jellybeans', 'garden gnomes', 'bubbles'],
  adj: ['sparkly', 'soggy', 'majestic', 'wobbly', 'sassy', 'crunchy', 'suspicious', 'fluffy'],
  verb: ['dance', 'wiggle', 'moonwalk', 'yodel', 'cartwheel', 'sneeze', 'boogie', 'tiptoe'],
  verbing: ['wiggling', 'yodelling', 'moonwalking', 'giggling', 'sneezing', 'twerking', 'juggling', 'snoring'],
  animal: ['llama', 'penguin', 'raccoon', 'goose', 'sloth', 'hamster', 'walrus', 'pug'],
  animals: ['pigeons', 'ducks', 'squirrels', 'goats', 'flamingos', 'ferrets', 'alpacas', 'crabs'],
  food: ['spaghetti', 'pickles', 'nachos', 'cheesecake', 'mashed potato', 'sushi', 'waffles', 'jelly'],
  place: ['the moon', 'IKEA', 'a haunted castle', 'the bus stop', 'Antarctica', 'a bouncy castle', 'grandma\'s attic', 'the beach'],
  body: ['elbow', 'nostril', 'pinky toe', 'belly button', 'eyebrow', 'kneecap', 'earlobe', 'chin'],
  num: ['7', '42', '3', '99', '1,000', '12', '0', '68'],
  sound: ['boing', 'squelch', 'honk', 'bloop', 'kaboom', 'zoink', 'meep', 'splat'],
  exclaim: ['Holy guacamole', 'Yikes', 'Great Scott', 'Oh my noodles', 'Wowzers', 'Cowabunga', 'Jeepers', 'Shiver me timbers'],
  clothing: ['sombrero', 'tutu', 'onesie', 'bow tie', 'cape', 'fanny pack', 'crocs', 'tiara'],
  silly: ['Sir Wobbles', 'Captain Noodle', 'Princess Pickle', 'Mr. Fluffington', 'Lady Snoot', 'Baron von Waffle', 'Tiny Kevin', 'Duchess Bubbles'],
  feeling: ['grumpy', 'giddy', 'confused', 'smitten', 'hangry', 'sleepy', 'dramatic', 'bouncy'],
};
function storyEl(ctx, story, { animate = false } = {}) {
  const el = h('p.lib-story');
  let k = 0;
  for (const part of story.text.split(/(\{[A-Za-z0-9]+\})/)) {
    const m = part.match(/^\{([A-Za-z0-9]+)\}$/);
    if (!m) { if (part) el.append(part); continue; }
    if (m[1] === 'P1' || m[1] === 'P2') { el.append(h('b', realName(ctx, m[1] === 'P1' ? 0 : 1))); continue; }
    const owner = story.owners[k];
    el.append(h('mark.lib-word', { class: `p${owner}`, style: animate ? { animationDelay: `${150 + k * 140}ms` } : null }, story.words[k] || '???'));
    k++;
  }
  return el;
}
export const loveLibsUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const body = h('div'); const fresh = changed(); let drafts = {}; let lastRound = 0;
  function fillForm(v) {
    if (v.round !== lastRound) { drafts = {}; lastRound = v.round; }
    const err = h('div.form-error', { hidden: true });
    const inputs = v.blanks.map((b) => {
      const inp = h('input.input', { value: drafts[b.k] || '', placeholder: b.hint, maxlength: '30', autocomplete: 'off', enterkeyhint: 'next', 'aria-label': b.label, oninput: () => { drafts[b.k] = inp.value; } });
      const dice = h('button.icon-btn.dice', { type: 'button', 'aria-label': `Random ${b.label.toLowerCase()}`, onclick: () => { const bank = WORD_BANK[b.type] || WORD_BANK.noun; inp.value = bank[Math.floor(Math.random() * bank.length)]; drafts[b.k] = inp.value; ctx.sfx.boing(); ctx.haptic(8); } }, '🎲');
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); const all = [...body.querySelectorAll('.lib-field input')]; const next = all[all.indexOf(inp) + 1]; if (next) next.focus(); else send.click(); } });
      return h('label.lib-field', h('span', b.label), h('div.row', inp, dice));
    });
    const send = h('button.btn.btn-dark.btn-block', { onclick: async () => {
      const words = inputs.map((l) => l.querySelector('input').value);
      send.disabled = true;
      const ok = await act({ type: 'fill', words }, { onWrong: (e) => { err.textContent = e.message; err.hidden = false; } });
      if (!ok) { send.disabled = false; err.textContent ||= 'Fill in every blank first ✍️'; err.hidden = false; ctx.haptic(40); }
      else ctx.sfx.giggle();
    } }, 'Lock in my words 🔒');
    const surprise = h('button.btn.btn-ghost.btn-sm', { type: 'button', onclick: () => { for (const l of inputs) l.querySelector('.dice').click(); } }, '🎲 Fill all randomly');
    return [h('div.lib-head', h('div.kind', `Story ${v.round} of ${v.rounds}`), h('h3', v.title), h('p.muted.tiny', 'No peeking — you can\'t see the story yet! Be as silly as you like.')),
      err, h('div.lib-fields', inputs), h('div.center', { style: { margin: '6px 0 12px' } }, surprise), send];
  }
  return {
    el: h('div', top.el, body),
    update(m) {
      const v = m.view;
      if (!fresh(JSON.stringify([v.round, v.phase, v.filled, v.partnerFilled, v.myRating, v.partnerRated, v.done]))) return;
      top.set(v.done ? `Giggle meter: ${v.laughs} 😂` : `😂 Giggle meter: ${v.laughs}`, v.phase === 'fill' && !v.filled);
      if (v.done) {
        return put(body, h('h3.center', '📚 Your story collection'), ...v.history.map((st) => h('details.lib-done', h('summary', st.title), storyEl(ctx, st))));
      }
      if (v.phase === 'fill') {
        if (!v.filled) return put(body, ...fillForm(v));
        return put(body, h('div.lib-head', h('h3', v.title)), h('div.center.big-emoji.bob', '📝'), waiting(v.partnerFilled ? 'Building your story' : `Words locked! Waiting for ${partnerName(ctx)}`));
      }
      // reveal
      if (v.myRating === null) { ctx.sfx.giggle(); ctx.haptic([10, 40, 10]); }
      const rate = v.myRating === null
        ? h('div.rate-row', [[1, '😐', 'Meh'], [2, '😂', 'LOL'], [3, '🤣', 'Crying']].map(([n, e, t]) => h('button.rate-btn', { onclick: () => { ctx.sfx.tap(); ctx.haptic(10); act({ type: 'laugh', n }); } }, h('span', e), h('small', t))))
        : waiting(v.partnerRated ? 'Next story' : `Waiting for ${partnerName(ctx)} to stop laughing`);
      put(body, h('div.lib-card', h('div.kind', v.title), storyEl(ctx, v.story, { animate: v.myRating === null })),
        h('p.center.tiny.muted', { style: { fontWeight: 800, margin: '8px 0' } }, h('mark.lib-word.p0', realName(ctx, 0)), ' & ', h('mark.lib-word.p1', realName(ctx, 1)), ' wrote the highlighted words'),
        h('h3.center', { style: { marginTop: '8px' } }, 'How hard did you laugh?'), rate);
    },
    destroy() {},
  };
};

// ======================= Who's Most Likely To =======================
export const mostLikelyUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const body = h('div'); const fresh = changed(); let wasReveal = false;
  const me = ctx.meIdx, them = 1 - me;
  return {
    el: h('div', top.el, body),
    update(m) {
      const v = m.view;
      if (!fresh(JSON.stringify([v.i, v.phase, v.myPick, v.partnerLocked, v.waitingNext, v.done]))) return;
      top.set(`👉 You've been picked ${v.tally[me]}× · ${partnerName(ctx)} ${v.tally[them]}×`);
      if (v.phase === 'reveal' && !wasReveal) { (v.reveal.same ? ctx.sfx.giggle : ctx.sfx.boing)(); ctx.haptic(15); }
      wasReveal = v.phase === 'reveal';
      if (v.done) {
        const champ = v.tally[0] === v.tally[1] ? null : v.tally[0] > v.tally[1] ? 0 : 1;
        return put(body, h('div.likely-champ', h('div.big-emoji', '🏅'), h('h3', champ === null ? 'It\'s a perfect tie! 🤝' : `${nameOf(ctx, champ)} ${champ === me ? 'are' : 'is'} most likely to… everything!`),
          h('p.muted', `You agreed on ${v.agree} of ${v.answered}.`)),
        h('div.list', v.results.map((r) => h('div.list-item', h('div.grow', h('div.sub', 'Most likely to…'), h('div.title', { style: { whiteSpace: 'normal' } }, r.q)),
          h('div.row', { style: { gap: '2px' } }, r.targets.map((t) => avatarEl(ctx.players[t].avatar, 26)))))));
      }
      const pickBtn = (who, idx, label) => {
        const picked = v.reveal ? v.reveal.targets.filter((t) => t === idx).length : 0;
        return h('button.likely-btn', { 'aria-pressed': String(v.myPick === who), disabled: v.phase !== 'pick' || v.myPick !== null, class: v.reveal && picked ? 'hit' : '',
          onclick: () => { ctx.sfx.tap(); ctx.haptic(12); act({ type: 'pick', who }); } },
        avatarEl(ctx.players[idx].avatar, 64), h('b', label), v.reveal ? h('div.fingers', '👉'.repeat(picked) || '—') : null);
      };
      let foot;
      if (v.reveal) {
        const mine = v.reveal.targets[me];
        foot = h('div', h('div.answer-banner', v.reveal.same ? `You both said ${mine === me ? 'you' : partnerName(ctx)}! 😂` : 'You disagree! 🤔'),
          !v.reveal.same ? h('p.center.muted', { style: { fontWeight: 700 } }, `You pointed at ${mine === me ? 'yourself' : partnerName(ctx)} · ${partnerName(ctx)} pointed at ${v.reveal.targets[them] === them ? 'themselves' : 'you'}`) : null,
          nextButton(act, v));
      } else if (v.myPick !== null) foot = waiting(v.partnerLocked ? 'Revealing' : `Pointed! Waiting for ${partnerName(ctx)}`);
      else foot = h('p.waiting-note', v.partnerLocked ? `${partnerName(ctx)} has pointed — your turn!` : 'Point honestly — answers reveal together 🙈');
      put(body, dots(v.i, v.total), h('div.likely-card', h('div.kind', 'Who\'s most likely to…'), h('div.text', `${v.prompt}?`)),
        h('div.likely-grid', pickBtn('me', me, 'Me!'), pickBtn('partner', them, partnerName(ctx))), foot);
    },
    destroy() {},
  };
};

// ======================= Balloon Pop =======================
const BALLOON_COLORS = ['#F39BBE', '#7DC1EF', '#7FD6BB', '#FFCB73', '#AE98EE', '#FF9E7A'];
export const balloonUI = () => (ctx) => {
  const act = sender(ctx); const top = banner();
  const balloon = h('div.balloon', h('i.knot'), h('i.shine'));
  const string = h('div.balloon-string');
  const scene = h('div.balloon-scene', balloon, string);
  const status = h('div.status-line');
  const controls = h('div');
  let shown = 0, anim = 0, lastKey = '', round = 0;
  const scale = (n) => Math.min(1.6, 0.55 + n * 0.07);
  function setSize(n) { balloon.style.setProperty('--s', scale(n)); balloon.style.setProperty('--wob', `${Math.max(0.6, 2.2 - n * 0.09)}s`); scene.dataset.tension = n > 12 ? 'high' : n > 7 ? 'mid' : 'low'; }
  function animatePumps(from, to, done) {
    clearInterval(anim); let n = from;
    anim = setInterval(() => {
      if (n >= to) { clearInterval(anim); done?.(); return; }
      n++; shown = n; setSize(n); ctx.sfx.pump(n); ctx.haptic(10);
      balloon.classList.remove('puff'); void balloon.offsetWidth; balloon.classList.add('puff');
    }, 260);
  }
  return {
    el: h('div', top.el, scene, status, controls),
    update(m) {
      const v = m.view;
      const key = JSON.stringify([v.round, v.phase, v.pumps, v.turn, v.waitingNext, v.done]);
      if (key === lastKey) return; lastKey = key;
      if (v.round !== round) { round = v.round; shown = 0; clearInterval(anim); balloon.style.setProperty('--c', BALLOON_COLORS[(v.round - 1) % BALLOON_COLORS.length]); scene.classList.remove('popped'); setSize(0); }
      top.set(`${winsLine(ctx, v)} · first to ${v.target}`, v.yourTurn);
      const drawControls = () => {
        if (v.phase === 'popped') {
          const loserIsMe = v.loser === ctx.meIdx;
          return put(controls,
            h('div.answer-banner', loserIsMe ? 'You popped it! 💥' : `${partnerName(ctx)} popped it! 💥`),
            h('p.center.muted', { style: { fontWeight: 700 } }, `It burst on pump #${v.popAt}.`),
            h('div.forfeit', h('div.kind', `🤡 Silly forfeit for ${loserIsMe ? 'you' : partnerName(ctx)}`), h('div', v.forfeit)),
            v.done ? null : nextButton(act, v));
        }
        const pumpBtn = (n) => h('button.pump-btn', { disabled: !v.yourTurn, onclick: () => { ctx.sfx.tap(); act({ type: 'pump', n }); } }, h('b', `×${n}`), h('small', n === 1 ? 'Safe-ish' : n === 2 ? 'Brave' : 'Wild!'));
        put(controls, h('div.pump-row', pumpBtn(1), pumpBtn(2), pumpBtn(3)),
          h('p.tiny.muted.center', { style: { fontWeight: 700, marginTop: '10px' } }, 'It pops at a secret moment. Whoever pops it does a forfeit!'));
      };
      const target = v.phase === 'popped' ? v.popAt : v.pumps;
      const after = () => {
        if (v.phase === 'popped') {
          scene.classList.add('popped'); ctx.sfx.pop(); ctx.haptic([40, 30, 80]);
          if (v.loser !== ctx.meIdx) ctx.sfx.giggle();
        }
        status.textContent = v.phase === 'popped' ? '' : v.yourTurn ? `Your turn — how many pumps? (${v.pumps} so far)` : `${partnerName(ctx)} is deciding… (${v.pumps} pumps so far)`;
        status.className = v.yourTurn ? 'status-line you' : 'status-line';
        drawControls();
      };
      if (target > shown) { status.textContent = v.last && v.last.by !== ctx.meIdx ? `${partnerName(ctx)} pumps ×${v.last.n}…` : 'Pumping…'; put(controls); animatePumps(shown, v.phase === 'popped' ? v.pumps : target, after); }
      else { shown = target; setSize(shown); after(); }
      if (v.yourTurn && v.phase === 'play') ctx.haptic(15);
    },
    destroy() { clearInterval(anim); },
  };
};

// ======================= Hot Potato =======================
export const hotPotatoUI = () => (ctx) => {
  const act = sender(ctx); const top = banner();
  const potato = h('div.potato', '🥔');
  const field = h('div.potato-field', h('div.potato-side.them', avatarEl(ctx.players[1 - ctx.meIdx]?.avatar, 40), h('b', partnerName(ctx))), potato,
    h('div.potato-side.me', avatarEl(ctx.players[ctx.meIdx]?.avatar, 40), h('b', 'You')));
  const msg = h('div.status-line');
  const grid = h('div.potato-grid');
  let v = null, raf = 0, lastHolder = null, lastPhase = '', lastTick = 0, countdown = 0;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    if (!v) return;
    if (v.phase === 'play' && v.startedAt) {
      const heat = Math.min(1, (ctx.serverNow() - v.startedAt) / v.fuseMax);
      potato.style.setProperty('--heat', heat.toFixed(3));
      const every = 900 - heat * 650;
      if (v.youHold && performance.now() - lastTick > every) { lastTick = performance.now(); ctx.sfx.tick(); }
    } else if (v.phase === 'ready' && v.at) {
      const n = Math.max(1, Math.ceil((v.at - ctx.serverNow()) / 600));
      if (n !== countdown) { countdown = n; msg.textContent = `Round ${v.round} — ${'3 2 1'.split(' ')[3 - Math.min(3, n)] || 'Ready'}…`; }
    }
  };
  raf = requestAnimationFrame(loop);
  async function pass(i, btn) {
    try { await ctx.act({ type: 'pass', choice: i }); ctx.sfx.whoosh(); ctx.haptic(15); }
    catch (e) {
      if (e.code === 'wrong' || e.code === 'cooldown') { ctx.sfx.wrong(); ctx.haptic(70); shake(btn); grid.classList.add('frozen'); setTimeout(() => grid.classList.remove('frozen'), 900); }
      else if (e.code !== 'duplicate' && e.code !== 'not_your_turn') ctx.toast(e.message, 'warn');
    }
  }
  return {
    el: h('div.potato-game', top.el, field, msg, grid),
    update(m) {
      v = m.view;
      top.set(`${winsLine(ctx, v)} · first to ${v.target}`, v.youHold && v.phase === 'play');
      field.dataset.holder = v.holder === ctx.meIdx ? 'me' : 'them';
      if (v.phase !== lastPhase || v.holder !== lastHolder) {
        if (lastHolder !== null && v.holder !== lastHolder && v.phase === 'play') { potato.classList.remove('toss'); void potato.offsetWidth; potato.classList.add('toss'); if (v.youHold) { ctx.haptic([20, 30, 20]); ctx.sfx.boing(); } }
        if (v.phase === 'boom' && lastPhase !== 'boom') { ctx.sfx.boom(); ctx.haptic(v.loser === ctx.meIdx ? [100, 50, 200] : 30); }
        if (v.phase === 'play' && lastPhase === 'ready') ctx.sfx.go();
        lastHolder = v.holder; lastPhase = v.phase;
      }
      field.classList.toggle('boom', v.phase === 'boom');
      potato.textContent = v.phase === 'boom' ? '💥' : '🥔';
      if (v.phase === 'boom') { msg.textContent = v.loser === ctx.meIdx ? 'You got cooked! 🍟' : `${partnerName(ctx)} got mashed! 😂`; msg.className = 'status-line you'; }
      else if (v.phase === 'play') { msg.textContent = v.youHold ? 'HOT HOT HOT! Toss it! 🔥' : `Phew… ${partnerName(ctx)} has it 😈`; msg.className = v.youHold ? 'status-line you hot' : 'status-line'; }
      else if (v.phase === 'ready') { msg.className = 'status-line'; }
      if (v.task) {
        const key = v.task.target + v.task.options.join('');
        if (grid.dataset.key !== key) {
          grid.dataset.key = key;
          put(grid, h('div.potato-ask', 'Tap the ', h('span.big', v.task.target), ' to toss!'),
            ...v.task.options.map((e, i) => { const b = h('button.potato-btn', { 'aria-label': e, onpointerdown: (ev) => { ev.preventDefault(); pass(i, b); }, onclick: (ev) => { if (ev.detail === 0) pass(i, b); } }, e); return b; }));
        }
      } else if (grid.dataset.key !== 'none') { grid.dataset.key = 'none'; put(grid, h('div.potato-wait', v.phase === 'play' ? 'Get ready to catch it… 👀' : '')); }
    },
    destroy() { cancelAnimationFrame(raf); },
  };
};

// ======================= Tug of War =======================
export const tugUI = () => (ctx) => {
  const top = banner(); const timer = timerBar(ctx);
  const knot = h('div.tug-knot', '🎀');
  const rope = h('div.tug-rope', h('i.tug-line.l'), h('i.tug-line.r'), knot);
  const ends = h('div.tug-ends', h('span', avatarEl(ctx.players[ctx.meIdx]?.avatar, 36), 'You'), h('span', partnerName(ctx), avatarEl(ctx.players[1 - ctx.meIdx]?.avatar, 36)));
  const big = h('span'); const small = h('small');
  const pad = h('button.rr-pad.tug-pad.wait', { 'aria-label': 'Pull!' }, big, small);
  let v = null, pending = 0, round = -1, goT = 0, lastPhase = '';
  const flush = () => { if (pending) { const n = pending; pending = 0; fire(ctx, { type: 'pull', n }); } };
  const iv = setInterval(flush, 120);
  pad.addEventListener('pointerdown', (e) => { e.preventDefault(); if (v?.phase !== 'pull') return; pending++; ctx.haptic(5); pad.classList.remove('pulse'); void pad.offsetWidth; pad.classList.add('pulse'); });
  const myRope = () => (v ? v.rope * (ctx.meIdx === 0 ? 1 : -1) : 0);
  return {
    el: h('div', top.el, timer.el, h('div.tug-arena', ends, rope), pad, h('p.tiny.muted.center', { style: { fontWeight: 700, marginTop: '10px' } }, 'Pull the bow past the line on your side! Best of 3.')),
    update(m) {
      v = m.view;
      if (v.round !== round) { round = v.round; pending = 0; }
      timer.set(v.phase === 'pull' ? v.deadline : null, v.pullMs);
      top.set(v.done ? 'Game over!' : winsLine(ctx, v), v.phase === 'pull');
      const pos = myRope() / v.line; // +1 = all the way to my side (left)
      knot.style.setProperty('--x', `${50 - pos * 42}%`);
      rope.dataset.lean = pos > 0.05 ? 'me' : pos < -0.05 ? 'them' : '';
      if (v.phase === 'ready') {
        pad.className = 'rr-pad tug-pad wait'; big.textContent = 'Get ready…'; small.textContent = 'Tap like crazy on GO!';
        if (lastPhase !== 'ready') { clearTimeout(goT); if (v.at) goT = setTimeout(() => ctx.sfx.go(), Math.max(0, v.at - ctx.serverNow())); }
      } else if (v.phase === 'pull') { pad.className = 'rr-pad tug-pad go'; big.textContent = 'PULL! 💪'; small.textContent = pos > 0 ? 'You\'re winning — keep going!' : pos < 0 ? 'Pull harder!!' : 'Neck and neck!'; }
      else if (v.phase === 'result' || v.phase === 'done') {
        const w = v.roundWinner;
        pad.className = 'rr-pad tug-pad result';
        big.textContent = w === null || w === undefined ? 'Tie! 🤝' : w === ctx.meIdx ? 'You win! 💪' : `${partnerName(ctx)} wins`;
        small.textContent = `You ${v.counts[ctx.meIdx]} pulls · ${partnerName(ctx)} ${v.counts[1 - ctx.meIdx]} pulls`;
        if (lastPhase === 'pull') { (w === ctx.meIdx ? ctx.sfx.win : ctx.sfx.boing)(); ctx.haptic(30); }
      }
      lastPhase = v.phase;
    },
    destroy() { clearInterval(iv); clearTimeout(goT); timer.destroy(); flush(); },
  };
};

// ======================= Bluff Battle =======================
export const bluffUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const body = h('div'); const fresh = changed(); let wasReveal = false;
  const factEl = (q, fill) => { const [a, b] = q.split('___'); return h('div.bluff-fact', a, h('span.blank', fill || '______'), b ?? ''); };
  return {
    el: h('div', top.el, body),
    update(m) {
      const v = m.view;
      if (!fresh(JSON.stringify([v.i, v.phase, v.myFake, v.partnerWrote, v.myPick, v.partnerPicked, v.waitingNext, v.done]))) return;
      top.set(v.done ? 'Final scores!' : v.phase === 'write' ? 'Write a fake answer 🎭' : v.phase === 'pick' ? 'Which one is REAL? 🔍' : 'The truth is out!', (v.phase === 'write' && !v.myFake) || (v.phase === 'pick' && v.myPick === null));
      if (v.done) return put(body, scoreLine(ctx, v.scores));
      const head = [dots(v.i, v.total), scoreLine(ctx, v.scores)];
      if (v.phase === 'write') {
        if (v.myFake) return put(body, ...head, factEl(v.q), h('p.center', { style: { fontWeight: 800 } }, `Your bluff: “${v.myFake}”`), waiting(v.partnerWrote ? 'Shuffling answers' : `Waiting for ${partnerName(ctx)}'s bluff`));
        const err = h('div.form-error', { hidden: true });
        const inp = h('input.input', { placeholder: 'A believable fake answer…', maxlength: '40', autocomplete: 'off', enterkeyhint: 'send' });
        const go = async () => { if (!inp.value.trim()) return inp.focus(); btn.disabled = true; const ok = await act({ type: 'fake', text: inp.value }, { onWrong: (e) => { err.textContent = e.message; err.hidden = false; ctx.haptic(40); } }); if (!ok) btn.disabled = false; else ctx.sfx.tap(); };
        const btn = h('button.btn.btn-dark', { onclick: go }, 'Bluff 🎭');
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
        return put(body, ...head, factEl(v.q), h('p.center.muted', { style: { fontWeight: 700 } }, 'Make up an answer that sounds true — fool your partner!'), err, h('div.guess-form', inp, btn));
      }
      const r = v.reveal;
      if (r && !wasReveal) { const found = r.picks[ctx.meIdx] === 'truth'; (found ? ctx.sfx.win : ctx.sfx.boing)(); ctx.haptic(20); }
      wasReveal = !!r;
      const opts = h('div.opt-grid.bluff-opts', v.options.map((o, i) => {
        let cls = ''; let tag = null;
        if (r) { if (i === r.truthIndex) { cls = 'answer'; tag = h('span.tagline', '✅ Real'); } else { cls = 'guess-wrong'; tag = h('span.tagline', `🎭 ${partnerName(ctx)}'s bluff`); } }
        return h('button', { class: cls, 'aria-pressed': String(v.myPick === i && !r), disabled: v.phase !== 'pick' || v.myPick !== null, onclick: () => { ctx.sfx.tap(); ctx.haptic(10); act({ type: 'pick', choice: i }); } }, tag, o);
      }));
      let foot;
      if (r) {
        const me = ctx.meIdx, them = 1 - me;
        const lines = [r.picks[me] === 'truth' ? 'You found the truth! +2 🔍' : `${partnerName(ctx)} fooled you! +1 to them 😂`,
          r.picks[them] === 'truth' ? `${partnerName(ctx)} saw through your bluff “${r.fakes[me]}”` : `Your bluff “${r.fakes[me]}” fooled ${partnerName(ctx)}! +1 🎭`];
        foot = h('div', h('div.answer-banner', { style: { fontSize: '1.2rem' } }, lines[0]), h('p.center.muted', { style: { fontWeight: 700 } }, lines[1]), nextButton(act, v));
      } else foot = v.myPick !== null ? waiting(v.partnerPicked ? 'Revealing' : `Locked in! Waiting for ${partnerName(ctx)}`) : h('p.waiting-note', 'One is true, one is your partner\'s bluff 🤔');
      put(body, ...head, factEl(v.q, r ? r.truth : null), opts, foot);
    },
    destroy() {},
  };
};

// ======================= Write & rate =======================
const RATE_COPY = {
  excuse: { icon: '🙊', kind: 'Silly situation', ph: 'Your excuse…', send: 'Send excuse', mine: 'Your excuse', theirs: (n) => `${n}'s excuse` },
  pickup: { icon: '🧀', kind: 'Cheesy pickup line', ph: 'Your cheesiest line…', send: 'Send line', mine: 'Your line', theirs: (n) => `${n}'s line` },
  caption: { icon: '💬', kind: 'Caption this!', ph: 'Your funniest caption…', send: 'Send caption', mine: 'Your caption', theirs: (n) => `${n}'s caption` },
};
const FACES = [[1, '😐', 'Meh'], [2, '😂', 'Funny'], [3, '🤣', 'Hilarious']];
export const rateUI = (mode) => (ctx) => {
  const act = sender(ctx); const top = banner(); const timer = timerBar(ctx); const body = h('div'); const fresh = changed(); const c = RATE_COPY[mode]; let draft = ''; let wasReveal = false; let lastI = -1;
  const promptEl = (p) => h('div.rate-prompt', h('div.kind', `${c.icon} ${c.kind}`), p.scene ? h('div.cap-scene', p.scene) : null, h('div.text', p.text));
  const bubble = (label, text, rating) => h('div.bubble-card', h('div.sub', label), h('div.say', text ? `“${text}”` : '🦗 …crickets (nothing written)'), rating !== undefined && rating !== null ? h('div.faces', rating ? FACES[rating - 1][1].repeat(rating) : '—') : null);
  return {
    el: h('div', top.el, timer.el, body),
    update(m) {
      const v = m.view;
      timer.set(v.phase === 'write' && !v.myAnswer ? v.deadline : null, v.writeMs);
      if (!fresh(JSON.stringify([v.i, v.phase, v.myAnswer, v.partnerWrote, v.myRating, v.partnerRated, v.waitingNext, v.done]))) return;
      if (v.i !== lastI) { lastI = v.i; draft = ''; }
      top.set(v.done ? 'Final scores!' : `Round ${v.i + 1} of ${v.total}`, (v.phase === 'write' && v.myAnswer === null) || (v.phase === 'rate' && v.myRating === null));
      if (v.done) return put(body, scoreLine(ctx, v.scores, '😂'), h('div.list', v.results.map((r) => h('div.list-item', h('div.grow',
        h('div.sub', r.prompt.scene ? `${r.prompt.scene} ${r.prompt.text}` : r.prompt.text),
        ...[ctx.meIdx, 1 - ctx.meIdx].map((p) => h('div.title', { style: { whiteSpace: 'normal' } }, `${p === ctx.meIdx ? 'You' : partnerName(ctx)}: ${r.answers[p] || '🦗'} ${'😂'.repeat(r.ratings[1 - p] || 0)}`)))))));
      const head = [scoreLine(ctx, v.scores, '😂'), promptEl(v.prompt)];
      if (v.phase === 'write') {
        if (v.myAnswer !== null) return put(body, ...head, bubble(c.mine, v.myAnswer), waiting(v.partnerWrote ? 'Getting ready to rate' : `Waiting for ${partnerName(ctx)} to finish`));
        const err = h('div.form-error', { hidden: true });
        const t = h('textarea.input', { rows: '3', maxlength: '160', placeholder: c.ph, oninput: () => { draft = t.value; } }, draft);
        const btn = h('button.btn.btn-dark.btn-block', { onclick: async () => { btn.disabled = true; const ok = await act({ type: 'write', text: t.value }, { onWrong: (e) => { err.textContent = e.message; err.hidden = false; } }); if (!ok) { btn.disabled = false; if (err.hidden) { err.textContent = 'Write something funny first ✍️'; err.hidden = false; } ctx.haptic(40); } else ctx.sfx.tap(); } }, `${c.send} ✨`);
        return put(body, ...head, err, t, h('div', { style: { height: '10px' } }), btn);
      }
      if (v.phase === 'rate') {
        if (v.myRating !== null) return put(body, ...head, bubble(c.theirs(partnerName(ctx)), v.partnerAnswer, v.myRating), waiting(v.partnerRated ? 'Revealing' : `Waiting for ${partnerName(ctx)} to rate yours`));
        return put(body, ...head, bubble(c.theirs(partnerName(ctx)), v.partnerAnswer), h('h3.center', 'Rate it!'),
          h('div.rate-row', FACES.map(([n, e, label]) => h('button.rate-btn', { onclick: () => { ctx.sfx.tap(); ctx.haptic(10); act({ type: 'rate', n }); } }, h('span', e), h('small', label)))));
      }
      const r = v.reveal;
      if (!wasReveal) { const got = r.ratings[1 - ctx.meIdx]; (got === 3 ? ctx.sfx.giggle : got >= 2 ? ctx.sfx.win : ctx.sfx.boing)(); }
      wasReveal = v.phase === 'reveal';
      put(body, ...head, bubble(`${c.mine} · ${partnerName(ctx)} gave`, r.answers[ctx.meIdx], r.ratings[1 - ctx.meIdx]), bubble(`${c.theirs(partnerName(ctx))} · you gave`, r.answers[1 - ctx.meIdx], r.ratings[ctx.meIdx]), nextButton(act, v));
    },
    destroy() { timer.destroy(); },
  };
};

// ======================= Copycat Zoo =======================
export const ZOO = [
  { e: '🐸', name: 'Frog', c: '#A7E38B' }, { e: '🐔', name: 'Chicken', c: '#FFD66B' }, { e: '🐷', name: 'Pig', c: '#F9AFCB' },
  { e: '🐮', name: 'Cow', c: '#C4CCF6' }, { e: '🦆', name: 'Duck', c: '#8FD0F2' }, { e: '🐶', name: 'Dog', c: '#E9C29A' },
];
export const copycatUI = () => (ctx) => {
  const top = banner(); const status = h('div.status-line'); const chain = h('div.zoo-chain'); const grid = h('div.zoo-grid');
  let v = null, pads = [], timers = [], lastShowKey = '', lastLastKey = '', lastPhase = '', busy = false;
  const light = (i, ms = 380) => { const p = pads[i]; if (!p) return; p.classList.add('lit'); setTimeout(() => p.classList.remove('lit'), ms); };
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
  function build(n) {
    if (pads.length === n) return;
    pads = ZOO.slice(0, n).map((z, i) => h('button.zoo-pad', { style: `--c:${z.c}`, 'aria-label': z.name, onpointerdown: (e) => { e.preventDefault(); tap(i); }, onclick: (e) => { if (e.detail === 0) tap(i); } }, h('span', z.e), h('small', z.name)));
    grid.dataset.n = n; put(grid, ...pads);
  }
  async function tap(i) {
    if (!v || busy || !v.yourTurn || (v.phase !== 'input' && v.phase !== 'add')) { if (v?.phase === 'show' && v.yourTurn) ctx.toast('Watch first! 👀', 'info'); return; }
    light(i, 260); ctx.sfx.animal(i); ctx.haptic(10);
    busy = true;
    try { await ctx.act({ type: 'tap', pad: i }); } catch (e) { if (e.code !== 'duplicate' && e.code !== 'wait') ctx.toast(e.message, 'warn'); } finally { busy = false; }
  }
  function play(seq) {
    clearTimers();
    seq.forEach((p, k) => timers.push(setTimeout(() => { light(p, 420); ctx.sfx.animal(p); }, 300 + k * (v.showStep || 620))));
  }
  return {
    el: h('div', top.el, status, chain, grid, h('p.tiny.muted.center', { style: { fontWeight: 700, marginTop: '12px' } }, 'Copy the whole chain in order, then add one more. Best of 3!')),
    update(m) {
      v = m.view; build(v.pads);
      top.set(v.done ? 'Game over!' : winsLine(ctx, v), v.yourTurn && (v.phase === 'input' || v.phase === 'add'));
      grid.classList.toggle('locked', !(v.yourTurn && (v.phase === 'input' || v.phase === 'add')));
      const showKey = `${v.round}:${v.len}:${v.phase}`;
      if (v.phase === 'show' && showKey !== lastShowKey && v.seq) play(v.seq);
      lastShowKey = showKey;
      // Watch your partner copy, live.
      const lk = JSON.stringify(v.last);
      if (v.last && lk !== lastLastKey && v.last.by !== ctx.meIdx && v.phase !== 'show') { light(v.last.pad, 260); ctx.sfx.animal(v.last.pad); }
      lastLastKey = lk;
      if (v.phase === 'fail' && lastPhase !== 'fail') { (v.failBy === ctx.meIdx ? ctx.sfx.lose : ctx.sfx.win)(); ctx.haptic(v.failBy === ctx.meIdx ? [80, 40, 80] : 20); }
      if ((v.phase === 'input' || v.phase === 'add') && v.yourTurn && lastPhase !== v.phase) ctx.haptic(15);
      lastPhase = v.phase;
      const texts = {
        add: v.yourTurn ? (v.len ? 'Nice! Now add ONE more animal ➕' : 'You start! Tap any animal 🐾') : `${partnerName(ctx)} is adding an animal…`,
        show: v.yourTurn ? 'Watch closely… 👀' : `${partnerName(ctx)} is memorising…`,
        input: v.yourTurn ? `Your turn — copy the chain! (${v.pos}/${v.len})` : `${partnerName(ctx)} is copying… (${v.pos}/${v.len})`,
        fail: v.failBy === ctx.meIdx ? (v.why === 'slow' ? 'Too slow! 🐌' : 'Oops — wrong animal! 🙈') : `${partnerName(ctx)} ${v.why === 'slow' ? 'ran out of time 🐌' : 'forgot the chain! 🙈'}`,
        done: 'Game over!',
      };
      status.textContent = texts[v.phase] || ''; status.className = v.yourTurn && v.phase !== 'fail' ? 'status-line you' : 'status-line';
      if (v.phase === 'fail' && v.seq) put(chain, h('span.sub', 'The chain was: '), ...v.seq.map((p) => h('span', ZOO[p].e)));
      else put(chain, h('span.sub', `Chain: ${v.len}${v.best ? ` · best ${v.best}` : ''}`), ...Array.from({ length: v.len }, (_, k) => h('i', { class: v.phase === 'input' && k < v.pos ? 'done' : '' })));
    },
    destroy() { clearTimers(); },
  };
};
