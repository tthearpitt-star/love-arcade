// Client renderers for the shared game kits. Each export returns a renderer
// factory (ctx) => ({ el, update(match), destroy() }).
import { h, put, sender, banner, dots, nameOf, partnerName, waiting, nextButton, scoreLine, timerBar, avatarEl } from './common.js';

const BG = ['var(--pink-t)', 'var(--sky-t)', 'var(--mint-t)', 'var(--peach-t)'];
const changed = () => { let last = ''; return (key) => { if (key === last) return false; last = key; return true; }; };
const input = (attrs) => h('input.input', { autocomplete: 'off', ...attrs });
const area = (attrs) => h('textarea.input', { rows: '2', ...attrs });
const card = (...kids) => h('div.tod-card.truth', { style: { minHeight: '150px' } }, ...kids);

// ---------- choice (This or That, Love Compatibility) ----------
export const choiceUI = ({ title } = {}) => (ctx) => {
  const act = sender(ctx); const top = banner(); const timer = timerBar(ctx); const body = h('div'); const fresh = changed(); let wasReveal = false;
  return {
    el: h('div', top.el, timer.el, body),
    update(m) {
      const v = m.view;
      timer.set(v.phase === 'pick' && v.pickMs ? v.deadline : v.phase === 'reveal' && v.autoNextMs ? v.deadline : null, v.phase === 'pick' ? v.pickMs : v.autoNextMs);
      if (!fresh(JSON.stringify([v.i, v.phase, v.myPick, v.partnerLocked, v.waitingNext, v.done]))) return;
      if (v.phase === 'reveal' && !wasReveal) { (v.reveal[0] === v.reveal[1] && v.reveal[0] >= 0 ? ctx.sfx.win : ctx.sfx.move)(); ctx.haptic(15); }
      wasReveal = v.phase === 'reveal';
      top.set(`💞 In sync: ${v.agree}/${v.answered}`);
      if (v.done) {
        if (!v.plan) return put(body, h('p.center.muted', 'All done — see your result below!'));
        return put(body, h('h3.center', '💌 Your plan together'), h('div.list', v.plan.map((st) => {
          const [a, b] = st.picks; const same = a === b && a >= 0;
          return h('div.list-item', h('div.grow', h('div.sub', st.prompt), h('div.title', { style: { whiteSpace: 'normal' } }, same ? `💞 ${st.options[a]}` : `${a >= 0 ? st.options[a] : '—'}  or  ${b >= 0 ? st.options[b] : '—'}`)));
        })));
      }
      const q = v.question;
      const who = (c) => (v.reveal ? [0, 1].filter((p) => v.reveal[p] === c).map((p) => avatarEl(ctx.players[p].avatar, 28)) : []);
      const btns = q.options.map((o, c) => h('button.choice', {
        style: { background: `linear-gradient(160deg, #fff, ${BG[c % 4]})`, minHeight: q.options.length > 2 ? '74px' : '96px', fontSize: q.options.length > 2 ? '1rem' : '1.1rem' },
        'aria-pressed': String(v.myPick === c), disabled: v.phase !== 'pick' || v.myPick !== null,
        onclick: () => { ctx.sfx.tap(); ctx.haptic(); act({ type: 'pick', choice: c }); },
      }, o, h('div.who', who(c))));
      const grid = q.options.length === 2 ? h('div.choice-grid', btns[0], h('div.or', 'or'), btns[1]) : h('div.grid', { style: { gridTemplateColumns: '1fr 1fr', gap: '10px' } }, btns);
      let foot;
      if (v.phase === 'reveal') {
        const same = v.reveal[0] === v.reveal[1] && v.reveal[0] >= 0;
        foot = h('div', h('div.answer-banner', v.reveal.includes(-1) ? 'Too slow! ⏰' : same ? 'Same answer! 💞' : 'Different — interesting! 😜'), v.autoNextMs ? h('p.waiting-note', 'Next one coming…') : nextButton(act, v));
      } else if (v.myPick !== null) foot = waiting(v.partnerLocked ? 'Revealing' : `Locked in! Waiting for ${partnerName(ctx)}`);
      else foot = h('p.waiting-note', v.partnerLocked ? `${partnerName(ctx)} has answered — your turn!` : v.pickMs ? 'Quick — pick before time runs out!' : 'Answer honestly — both answers reveal together.');
      put(body, dots(v.i, v.total), h('h3.center', title || q.prompt), title && title !== q.prompt ? h('p.center.muted', { style: { fontWeight: 700 } }, q.prompt) : null, grid, foot);
    },
    destroy() { timer.destroy(); },
  };
};

// ---------- predict (Guess My Favourite, Guess My Choice) ----------
export const predictUI = ({ mine = 'Pick your real answer', guess = (n) => `What would ${n} pick?` } = {}) => (ctx) => {
  const act = sender(ctx); const top = banner(); const body = h('div'); const fresh = changed(); let wasReveal = false;
  return {
    el: h('div', top.el, body),
    update(m) {
      const v = m.view;
      if (!fresh(JSON.stringify([v.i, v.phase, v.myAnswer, v.partnerLocked, v.waitingNext, v.done]))) return;
      if (v.phase === 'reveal' && !wasReveal && v.reveal) (v.reveal.correct ? ctx.sfx.win : ctx.sfx.move)();
      wasReveal = v.phase === 'reveal';
      const subjectName = nameOf(ctx, v.subject);
      top.set(v.done ? 'Final scores!' : v.youAreSubject ? mine : guess(partnerName(ctx)), !v.done && v.myAnswer === null);
      if (v.done) return put(body, scoreLine(ctx, v.scores));
      const r = v.reveal;
      const opts = h('div.opt-grid', v.question.options.map((o, i) => {
        let cls = '', tag = null;
        if (r) { if (i === r.answer) { cls = 'answer'; tag = h('span.tagline', v.youAreSubject ? 'Your pick' : `${subjectName}'s pick`); } else if (i === r.guess) { cls = 'guess-wrong'; tag = h('span.tagline', 'Guess'); } }
        return h('button', { class: cls, 'aria-pressed': String(v.myAnswer === i && !r), disabled: v.phase !== 'answer' || v.myAnswer !== null, onclick: () => { ctx.sfx.tap(); act({ type: 'answer', choice: i }); } }, tag, o);
      }));
      const foot = r ? h('div', h('div.answer-banner', r.correct ? 'Mind reader! +1 🔮' : 'Not quite! 🙈'), nextButton(act, v))
        : v.myAnswer !== null ? waiting(v.partnerLocked ? 'Revealing' : `Locked in! Waiting for ${partnerName(ctx)}`)
          : h('p.waiting-note', v.youAreSubject ? `${partnerName(ctx)} is trying to guess this…` : `Guess what ${subjectName} picked!`);
      put(body, dots(v.i, v.total), scoreLine(ctx, v.scores), h('div.wk-q', v.question.text), h('div.wk-sub', v.youAreSubject ? mine : guess(subjectName)), opts, foot);
    },
    destroy() {},
  };
};

// ---------- author writes / partner guesses / author judges ----------
const MEMORY_IDEAS = ['Where did we first meet?', 'What was our first meal together?', 'Who texted first?', 'What was the first movie we watched together?', 'What did I wear on our first date?', 'What was our first inside joke?'];
const EMOJI_PAD = ['💑', '❤️', '🌧️', '☀️', '🏖️', '🍕', '☕', '🚗', '✈️', '🏠', '🐶', '🎂', '🎉', '😂', '😭', '😱', '🔥', '🌙', '⭐', '🎶', '💃', '🍳', '🛒', '🌹'];
const COPY = {
  sentence: { write: 'Finish this sentence your way', guess: (n) => `How did ${n} finish it?`, wait: (n) => `${n} is finishing a sentence…` },
  memory: { write: 'Ask about a memory you share', guess: () => 'Answer the memory question', wait: (n) => `${n} is picking a memory…` },
  emoji: { write: 'Tell this scene using ONLY emojis', guess: () => 'What story do these emojis tell?', wait: (n) => `${n} is writing an emoji story…` },
  song: { write: 'Pick a song, then clue it with emojis or hints', guess: () => 'Which song is it?', wait: (n) => `${n} is choosing a song…` },
};

export const authorUI = (mode) => (ctx) => {
  const act = sender(ctx); const top = banner(); const body = h('div'); const fresh = changed(); const c = COPY[mode];
  function writeForm(v) {
    const err = h('div.form-error', { hidden: true });
    const fail = (e) => { err.textContent = e.message; err.hidden = false; ctx.sfx.wrong(); };
    const submit = async (payload, btn) => { btn.disabled = true; const ok = await act({ type: 'write', ...payload }, { onWrong: fail, silent: false }); if (!ok) btn.disabled = false; };
    const kids = [h('h3.center', c.write)];
    if (mode === 'sentence' || mode === 'emoji') {
      kids.push(card(h('div.kind', mode === 'emoji' ? '🎬 Secret scene' : '✍️ Sentence'), h('div.text', v.prompt)),
        h('div.center', { style: { marginTop: '8px' } }, h('button.btn.btn-ghost.btn-sm', { disabled: v.rerolls <= 0, onclick: () => act({ type: 'reroll' }) }, `🔄 Another one (${v.rerolls})`)));
    }
    let fields;
    if (mode === 'sentence') { const t = area({ placeholder: '…finish it here', maxlength: '120' }); fields = [t]; kids.push(t); const b = h('button.btn.btn-dark.btn-block', { onclick: () => submit({ secret: t.value }, b) }, 'Lock it in 🔒'); kids.push(b); }
    if (mode === 'memory') {
      const q = input({ placeholder: 'Your question, e.g. Where did we first meet?', maxlength: '160' }); const a = input({ placeholder: 'The answer (kept secret)', maxlength: '120' });
      kids.push(h('div.chips', MEMORY_IDEAS.map((idea) => h('button.chip', { onclick: () => { q.value = idea; a.focus(); } }, idea))), h('div.stack', q, a));
      const b = h('button.btn.btn-dark.btn-block', { style: { marginTop: '12px' }, onclick: () => submit({ clue: q.value, secret: a.value }, b) }, 'Ask it 💭'); kids.push(b);
    }
    if (mode === 'emoji') {
      const t = input({ placeholder: '🌧️🏖️💑…', maxlength: '60', style: { fontSize: '1.6rem', textAlign: 'center' } });
      kids.push(t, h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '4px', justifyContent: 'center', margin: '8px 0' } }, EMOJI_PAD.map((e) => h('button.chip', { style: { padding: '.35em .5em', fontSize: '1.2rem' }, onclick: () => { t.value += e; } }, e))));
      const b = h('button.btn.btn-dark.btn-block', { onclick: () => submit({ clue: t.value }, b) }, 'Send emoji story ✨'); kids.push(b);
    }
    if (mode === 'song') {
      const title = input({ placeholder: 'Song title (secret)', maxlength: '120' }); const clue = input({ placeholder: 'Clue: 🎤🌧️💔 or a hint (no title words)', maxlength: '160' });
      kids.push(h('div.stack', title, clue)); const b = h('button.btn.btn-dark.btn-block', { style: { marginTop: '12px' }, onclick: () => submit({ secret: title.value, clue: clue.value }, b) }, 'Send clue 🎵'); kids.push(b);
    }
    kids.splice(1, 0, err);
    return kids;
  }
  function guessForm(v) {
    const t = input({ placeholder: 'Your answer…', maxlength: '160' });
    const b = h('button.btn.btn-dark', { type: 'submit' }, 'Guess');
    return [h('h3.center', c.guess(nameOf(ctx, v.author))), clueCard(v), h('form.guess-form', { onsubmit: (e) => { e.preventDefault(); if (t.value.trim()) { b.disabled = true; act({ type: 'guess', text: t.value }); } } }, t, b)];
  }
  function clueCard(v) {
    if (mode === 'emoji') return h('div.riddle', h('div.emojis', v.clue));
    return card(h('div.kind', mode === 'memory' ? '💭 Memory' : mode === 'song' ? '🎵 Clue' : '✍️ Sentence'), h('div.text', v.clue));
  }
  function revealBox(v) {
    const label = ['Nope 🙈', 'Close! ✨', 'Nailed it! 💞'][v.verdict];
    return [clueCard(v), h('div.reveal-box',
      h('div.reveal-row.ok', h('b', mode === 'emoji' ? 'Scene' : mode === 'song' ? 'Song' : 'Answer'), h('span.grow', v.secret)),
      h('div.reveal-row', { class: v.verdict ? 'ok' : 'no' }, h('b', 'Guess'), h('span.grow', v.guess), v.verdict !== null ? h('span', `+${v.verdict}`) : null)),
    v.verdict !== null ? h('div.answer-banner', label) : null];
  }
  return {
    el: h('div', top.el, body),
    update(m) {
      const v = m.view;
      if (!fresh(JSON.stringify([v.round, v.phase, v.prompt, v.waitingNext, v.done]))) return;
      const authorName = nameOf(ctx, v.author);
      top.set(v.done ? 'Final scores!' : `Round ${v.round} of ${v.rounds} · ${v.youAreAuthor ? 'You write' : 'You guess'}`, (v.youAreAuthor && (v.phase === 'write' || v.phase === 'judge')) || (!v.youAreAuthor && v.phase === 'guess'));
      if (v.done) return put(body, scoreLine(ctx, v.scores));
      let kids;
      if (v.phase === 'write') kids = v.youAreAuthor ? writeForm(v) : [h('div.tod-card', { style: { background: 'var(--cream)' } }, h('div', { style: { fontSize: '44px' } }, '✍️'), h('div.text', c.wait(authorName)))];
      else if (v.phase === 'guess') kids = v.youAreAuthor ? [clueCard(v), waiting(`${partnerName(ctx)} is guessing`)] : guessForm(v);
      else if (v.phase === 'judge') {
        kids = v.youAreAuthor
          ? [h('h3.center', 'How close were they?'), ...revealBox(v), v.auto ? h('p.center', { style: { fontWeight: 800, color: 'var(--success)' } }, '✓ That matches the title!') : null,
            h('div', { style: { display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap', marginTop: '12px' } },
              h('button.btn', { onclick: () => act({ type: 'judge', score: 0 }) }, 'Nope'), h('button.btn.btn-peach', { onclick: () => act({ type: 'judge', score: 1 }) }, 'Close +1'), h('button.btn.btn-dark', { onclick: () => { ctx.sfx.win(); act({ type: 'judge', score: 2 }); } }, 'Nailed it +2'))]
          : [clueCard(v), h('p.center', { style: { fontWeight: 800 } }, `Your guess: “${v.guess}”`), waiting(`${authorName} is judging`)];
      } else kids = [...revealBox(v), nextButton(act, v)];
      put(body, scoreLine(ctx, v.scores), ...kids);
    },
    destroy() {},
  };
};

// ---------- Two Truths and a Lie ----------
export const twoTruthsUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const body = h('div'); const fresh = changed();
  return {
    el: h('div', top.el, body),
    update(m) {
      const v = m.view;
      if (!fresh(JSON.stringify([v.round, v.phase, v.waitingNext, v.done]))) return;
      top.set(v.done ? 'Final scores!' : `Round ${v.round} of ${v.rounds} · ${v.youAreAuthor ? 'Fool your partner!' : 'Spot the lie!'}`, (v.youAreAuthor && v.phase === 'write') || (!v.youAreAuthor && v.phase === 'guess'));
      if (v.done) return put(body, scoreLine(ctx, v.scores));
      let kids;
      if (v.phase === 'write') {
        if (!v.youAreAuthor) kids = [h('div.tod-card', { style: { background: 'var(--cream)' } }, h('div', { style: { fontSize: '44px' } }, '🤥'), h('div.text', `${partnerName(ctx)} is writing two truths and a lie…`))];
        else {
          let lie = 2; const err = h('div.form-error', { hidden: true });
          const fields = [0, 1, 2].map((i) => input({ placeholder: ['A true fact about you', 'Another true fact', 'A believable lie 😈'][i], maxlength: '120' }));
          const radios = h('div.seg', { role: 'group', 'aria-label': 'Which one is the lie' });
          const drawRadios = () => put(radios, [0, 1, 2].map((i) => h('button', { 'aria-pressed': String(lie === i), onclick: () => { lie = i; drawRadios(); } }, `#${i + 1} is the lie`)));
          drawRadios();
          const b = h('button.btn.btn-dark.btn-block', { onclick: async () => { b.disabled = true; const ok = await act({ type: 'write', statements: fields.map((f) => f.value), lie }, { onWrong: (e) => { err.textContent = e.message; err.hidden = false; } }); if (!ok) b.disabled = false; } }, 'Send them 🤫');
          kids = [h('h3.center', 'Write two truths and one lie'), err, h('div.stack', fields.map((f, i) => h('div.row', h('b', `#${i + 1}`), f))), h('div.center', { style: { margin: '12px 0' } }, radios), h('p.tiny.muted.center', 'They\'ll be shuffled before your partner sees them.'), b];
        }
      } else {
        const rows = v.statements.map((st, i) => {
          const isLie = v.lie === i, picked = v.pick === i;
          return h('button.choice', {
            style: { background: v.phase === 'reveal' ? (isLie ? 'var(--pink-t)' : 'var(--mint-t)') : '#fff', textAlign: 'left', minHeight: '64px', fontSize: '1rem' },
            'aria-pressed': String(picked), disabled: v.youAreAuthor || v.phase !== 'guess', onclick: () => { ctx.sfx.tap(); act({ type: 'guess', pick: i }); },
          }, `${v.phase === 'reveal' || v.youAreAuthor ? (isLie ? '🤥 ' : '✅ ') : ''}${st}`, picked ? h('div.tiny', { style: { marginTop: '4px', fontWeight: 800 } }, '👆 Picked') : null);
        });
        const correct = v.pick === v.lie;
        kids = [h('h3.center', v.youAreAuthor ? (v.phase === 'guess' ? `${partnerName(ctx)} is hunting for the lie…` : 'The verdict') : v.phase === 'guess' ? 'Which one is the lie?' : 'The verdict'), h('div.choice-grid', { style: { gridTemplateColumns: '1fr' } }, rows),
          v.phase === 'reveal' ? h('div', h('div.answer-banner', correct ? `${v.youAreAuthor ? partnerName(ctx) : 'You'} spotted the lie! 🔍` : `${v.youAreAuthor ? 'You' : nameOf(ctx, v.author)} fooled ${v.youAreAuthor ? partnerName(ctx) : 'you'}! 😈`), nextButton(act, v)) : null];
      }
      put(body, scoreLine(ctx, v.scores), ...kids);
    },
    destroy() {},
  };
};

// ---------- prompt cards (Conversation Cards, Mystery Question) ----------
export const cardUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const body = h('div'); const fresh = changed();
  return {
    el: h('div', top.el, body),
    update(m) {
      const v = m.view;
      if (!fresh(JSON.stringify([v.turnNo, v.phase, v.card?.text, v.answer, v.skips, v.done]))) return;
      const turnName = nameOf(ctx, v.turn);
      top.set(v.done ? 'All done 💞' : `Card ${Math.min(v.turnNo, v.total)} of ${v.total} · ${v.yourTurn ? 'Your turn' : `${turnName}'s turn`}`, v.yourTurn && !v.done);
      const hearts = h('div.row', { style: { justifyContent: 'center', gap: '16px', fontWeight: 800, marginBottom: '12px' } }, ...[0, 1].map((i) => h('span.row', { style: { gap: '6px' } }, avatarEl(ctx.players[i].avatar, 26), `${nameOf(ctx, i)}: ${v.hearts[i]} 💗`)));
      if (v.done) return put(body, hearts);
      let kids;
      if (v.phase === 'draw') {
        if (!v.yourTurn) kids = [h('div.tod-card', { style: { background: 'var(--cream)' } }, h('div', { style: { fontSize: '44px' } }, v.mystery ? '❓' : '🃏'), h('div.text', `${turnName} is drawing a card…`))];
        else if (v.mystery) kids = [h('div.tod-pick', { style: { gridTemplateColumns: '1fr' } }, h('button', { style: { background: 'linear-gradient(160deg, #3E2E52, #65456F)', color: '#fff', minHeight: '190px' }, onclick: () => { ctx.sfx.tap(); act({ type: 'draw' }); } }, h('span', '🎁'), 'Open the mystery'))];
        else kids = [h('h3.center', 'Pick a deck'), h('div.tod-pick', Object.entries(v.decks).map(([k, d], i) => h('button', { style: { background: `linear-gradient(160deg, #fff, ${BG[i % 4]})`, minHeight: '110px', fontSize: '1.2rem' }, onclick: () => { ctx.sfx.tap(); act({ type: 'draw', deck: k }); } }, h('span', d.emoji), d.name)))];
      } else {
        const deck = v.decks[v.card.deck];
        const cardEl = h('div.tod-card', { class: v.mystery ? 'pack-midnight' : 'truth' }, h('div.kind', `${deck.emoji} ${deck.name}`), h('div.text', v.card.text), h('div.tiny', { style: { fontWeight: 800, opacity: 0.8 } }, `for ${v.yourTurn ? 'you' : turnName}`));
        const ans = v.answer ? h('div.reveal-row.ok', { style: { maxWidth: '420px', margin: '12px auto 0' } }, h('b', v.yourTurn ? 'You:' : `${turnName}:`), h('span.grow', { style: { whiteSpace: 'normal' } }, v.answer)) : null;
        if (v.yourTurn) {
          const t = input({ placeholder: 'Type your answer (or say it out loud!)', maxlength: '280' });
          kids = [cardEl, ans, h('form.guess-form', { onsubmit: (e) => { e.preventDefault(); if (t.value.trim()) act({ type: 'answer', text: t.value }); } }, t, h('button.btn.btn-dark', { type: 'submit' }, 'Share')),
            h('div.center', { style: { marginTop: '10px' } }, h('button.btn.btn-ghost.btn-sm', { disabled: v.skips[ctx.meIdx] <= 0, onclick: () => act({ type: 'skip' }) }, `⏭ Skip (${v.skips[ctx.meIdx]} left)`)),
            h('p.waiting-note', `${partnerName(ctx)} sends a 💗 when you've answered`)];
        } else {
          kids = [cardEl, ans, h('div', { style: { display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '16px', flexWrap: 'wrap' } },
            h('button.btn.btn-dark.btn-lg', { onclick: () => { ctx.sfx.win(); act({ type: 'react', heart: true }); } }, '💗 Loved it'), h('button.btn', { onclick: () => act({ type: 'react', heart: false }) }, 'Next →'))];
        }
      }
      put(body, hearts, ...kids, h('div.center', { style: { marginTop: '14px' } }, h('button.btn.btn-ghost.btn-sm', { onclick: () => act({ type: 'end' }) }, 'End game')));
    },
    destroy() {},
  };
};

// ---------- Compliment Challenge ----------
export const complimentUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const timer = timerBar(ctx); const body = h('div'); const fresh = changed();
  const t = input({ placeholder: 'Type a compliment…', maxlength: '160' });
  const form = h('form.guess-form', { onsubmit: async (e) => {
    e.preventDefault(); if (!t.value.trim()) return;
    const ok = await act({ type: 'say', text: t.value }, { onWrong: (err) => { ctx.toast(err.message, 'warn'); ctx.sfx.wrong(); form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake'); } });
    if (ok) { t.value = ''; ctx.sfx.win(); }
  } }, t, h('button.btn.btn-dark', { type: 'submit' }, 'Send 💗'));
  return {
    el: h('div', top.el, timer.el, body, form),
    update(m) {
      const v = m.view;
      timer.set(v.done ? null : v.deadline, v.turnMs);
      form.hidden = v.done || !v.yourTurn;
      if (!fresh(JSON.stringify([v.turn, v.said.length, v.lives, v.done]))) return;
      if (v.yourTurn && !v.done) { ctx.haptic(20); if (matchMedia('(min-width: 700px)').matches) setTimeout(() => t.focus(), 50); }
      top.set(v.done ? 'Game over!' : v.yourTurn ? 'Your turn — compliment them! 💗' : `${partnerName(ctx)} is thinking…`, v.yourTurn && !v.done);
      put(body,
        h('div.row', { style: { justifyContent: 'center', gap: '16px', fontWeight: 800, marginBottom: '6px', flexWrap: 'wrap' } }, ...[0, 1].map((i) => h('span.row', { style: { gap: '6px' } }, avatarEl(ctx.players[i].avatar, 26), `${nameOf(ctx, i)}: ${v.counts[i]}/${v.target} · ${'❤️'.repeat(v.lives[i])}${'🤍'.repeat(Math.max(0, 3 - v.lives[i]))}`))),
        h('p.tiny.muted.center', { style: { fontWeight: 700 } }, 'No repeats! Running out of time costs a life.'),
        h('div.reveal-box', v.said.length ? v.said.slice().reverse().map((x) => h('div.reveal-row', { class: x.text ? 'ok' : 'no' }, h('b', nameOf(ctx, x.by)), h('span.grow', { style: { whiteSpace: 'normal' } }, x.text || '⏰ ran out of time'))) : h('p.center.muted', 'The first compliment is the hardest… 🥺')));
    },
    destroy() { timer.destroy(); },
  };
};

// ---------- Daily Couple Challenge ----------
export const dailyUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const body = h('div'); const fresh = changed();
  const TIER = { sweet: ['💗 Sweet', 'var(--pink-t)'], fun: ['🎉 Fun', 'var(--sky-t)'], bold: ['🔥 Bold', 'var(--peach-t)'] };
  return {
    el: h('div', top.el, body),
    update(m) {
      const v = m.view;
      if (!fresh(JSON.stringify([v.list, v.swaps, v.done]))) return;
      const doneCount = v.list.filter((c) => c.done[0] && c.done[1]).length;
      top.set(`📅 ${v.day} · ${doneCount}/3 done together`);
      put(body, h('div.stack', v.list.map((c, i) => {
        const mine = c.done[ctx.meIdx], theirs = c.done[1 - ctx.meIdx];
        return h('div.card', { style: { background: `linear-gradient(160deg, #fff, ${TIER[c.tier][1]})`, padding: '16px' } },
          h('div.row-between', h('span.pill', TIER[c.tier][0]), h('span.tiny', { style: { fontWeight: 800 } }, `${mine ? '✅' : '⬜'} You · ${theirs ? '✅' : '⬜'} ${partnerName(ctx)}`)),
          h('div', { style: { fontWeight: 800, fontSize: '1.08rem', margin: '10px 0' } }, c.text),
          h('div.row.wrap', h('button.btn.btn-sm', { class: mine ? 'btn-mint' : 'btn-dark', disabled: v.done, onclick: () => { ctx.sfx.win(); act({ type: 'done', i }); } }, mine ? '✓ Done (undo)' : 'We did it ✓'),
            !c.done[0] && !c.done[1] && v.swaps > 0 && !v.done ? h('button.btn.btn-ghost.btn-sm', { onclick: () => act({ type: 'swap', i }) }, '🔄 Swap') : null));
      })), h('p.tiny.muted.center', { style: { marginTop: '12px', fontWeight: 700 } }, 'New challenges every day. Both of you tick a challenge to complete it.'),
      !v.done && doneCount ? h('div.center', h('button.btn.btn-ghost.btn-sm', { onclick: () => act({ type: 'finish', i: 0 }) }, 'Finish for today')) : null);
    },
    destroy() {},
  };
};

// ---------- Date Spinner ----------
export const spinnerUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const body = h('div'); const fresh = changed(); let spinning = false;
  return {
    el: h('div', top.el, body),
    update(m) {
      const v = m.view;
      if (!fresh(JSON.stringify([v.phase, v.current?.id, v.myVote, v.partnerVoted, v.matches.length, v.done]))) return;
      top.set(`🎡 ${v.matches.length}/${v.target} dates found · spin ${v.spins}/${v.maxSpins}`);
      const wheel = h('div', { style: { fontSize: '86px', textAlign: 'center', margin: '6px 0', transition: 'transform 1s cubic-bezier(.2,.8,.2,1)' } }, '🎡');
      let main;
      if (v.phase === 'vote') {
        main = h('div', h('div.tod-card.dare', h('div.kind', 'Date idea'), h('div', { style: { fontSize: '48px' } }, v.current.emoji), h('div.text', v.current.text), h('span.pill', { style: { justifySelf: 'center' } }, `#${v.current.tag}`)),
          v.myVote === null ? h('div', { style: { display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '16px' } },
            h('button.btn.btn-lg', { onclick: () => act({ type: 'vote', yes: false }) }, '👎 Nah'), h('button.btn.btn-dark.btn-lg', { onclick: () => { ctx.sfx.tap(); act({ type: 'vote', yes: true }); } }, '👍 Yes!'))
            : waiting(v.partnerVoted ? 'Revealing' : `Waiting for ${partnerName(ctx)}'s vote`));
      } else {
        const last = v.last;
        main = h('div', wheel,
          last ? h('p.center', { style: { fontWeight: 800 } }, last.votes[0] && last.votes[1] ? `💞 It's a date: ${last.idea.text}!` : `Not this one — ${last.votes.filter(Boolean).length}/2 liked it`) : h('p.center.muted', 'Spin for a surprise date idea. You both vote — matches get saved!'),
          h('div.center', h('button.btn.btn-dark.btn-lg', { disabled: v.done, onclick: () => { if (spinning) return; spinning = true; wheel.style.transform = 'rotate(720deg)'; ctx.sfx.tick(); setTimeout(() => { spinning = false; act({ type: 'spin' }); }, 700); } }, '🎡 Spin!')),
          v.matches.length ? h('div.center', { style: { marginTop: '10px' } }, h('button.btn.btn-ghost.btn-sm', { onclick: () => act({ type: 'finish' }) }, 'We\'re happy with these')) : null);
      }
      put(body, main, v.matches.length ? h('div', h('h3', { style: { marginTop: '18px' } }, '💌 Your dates'), h('div.list', v.matches.map((d) => h('div.list-item', h('span', { style: { fontSize: '26px' } }, d.emoji), h('div.grow', h('div.title', { style: { whiteSpace: 'normal' } }, d.text)))))) : null);
    },
    destroy() {},
  };
};
