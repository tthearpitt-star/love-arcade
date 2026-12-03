// Renderers for batch 3: quizzes, find games, word chain, Secret Word, Mystery Box, Build a Story.
import { h, put, sender, banner, dots, nameOf, partnerName, waiting, nextButton, scoreLine, timerBar, avatarEl } from './common.js';

const changed = () => { let last = ''; return (key) => { if (key === last) return false; last = key; return true; }; };
const P_COLORS = ['#F39BBE', '#7DC1EF'];

// ---------- Quiz (Guess the Movie, Picture Quiz, Number Puzzles) ----------
export const quizUI = (kind) => (ctx) => {
  const act = sender(ctx); const top = banner(); const timer = timerBar(ctx); const head = h('div'); const stage = h('div.riddle'); const after = h('div');
  const input = h('input.input', { placeholder: kind === 'number' ? 'Your answer (a number)' : 'Your guess…', inputmode: kind === 'number' ? 'numeric' : 'text', maxlength: '80', autocomplete: 'off', 'aria-label': 'Your guess' });
  const form = h('form.guess-form', { onsubmit: (e) => { e.preventDefault(); if (!input.value.trim()) return input.focus(); ctx.sfx.tap(); act({ type: 'guess', text: input.value }); } }, input, h('button.btn.btn-dark', { type: 'submit' }, 'Guess'));
  const skip = h('button.btn.btn-ghost', { type: 'button', onclick: () => act({ type: 'pass' }) }, 'Skip');
  const fresh = changed(); let lastI = -1, wasReveal = false;
  return {
    el: h('div', top.el, head, timer.el, stage, form, h('div.center', skip), after),
    update(m) {
      const v = m.view;
      timer.set(v.phase === 'guess' ? v.deadline : null, v.timeMs);
      if (!fresh(JSON.stringify([v.i, v.phase, v.stage, v.locked, v.partnerLocked, v.waitingNext, v.done]))) return;
      if (v.phase === 'reveal' && !wasReveal) (v.reveal?.guesses[ctx.meIdx].correct ? ctx.sfx.win : ctx.sfx.lose)();
      wasReveal = v.phase === 'reveal';
      if (v.i !== lastI) { input.value = ''; lastI = v.i; }
      top.set(v.done ? 'Final scores!' : `${v.category} ${Math.min(v.i + 1, v.total)} of ${v.total}${v.stageMs && v.phase === 'guess' ? ` · clue ${v.stage + 1}/${v.stages}` : ''}`);
      put(head, dots(v.i, v.total), scoreLine(ctx, v.scores));
      const guessing = v.phase === 'guess' && !v.done;
      form.hidden = !guessing || v.locked; skip.hidden = form.hidden;
      if (v.done) { put(stage); put(after); return; }
      if (kind === 'movie') put(stage, h('div.stack', { style: { maxWidth: '440px', margin: '0 auto', textAlign: 'left' } }, (v.clues || []).map((c, k) => h('div.reveal-row', { class: 'ok', style: { animation: 'tileIn .4s both' } }, h('b', `Clue ${k + 1}`), h('span.grow', { style: { whiteSpace: 'normal' } }, c)))),
        v.phase === 'guess' && v.stage < v.stages - 1 ? h('p.tiny.muted', { style: { fontWeight: 800, marginTop: '8px' } }, 'Guess early for more points — another clue is coming…') : null);
      if (kind === 'picture') {
        const scale = [9, 5, 2.6, 1][v.stage] ?? 1;
        put(stage, h('div', { style: { width: 'min(100%, 300px)', aspectRatio: '1', margin: '6px auto', borderRadius: '28px', overflow: 'hidden', background: 'var(--cream)', display: 'grid', placeItems: 'center', boxShadow: 'var(--shadow)' } },
          h('div', { role: 'img', 'aria-label': 'Zoomed-in mystery picture', style: { fontSize: '150px', lineHeight: 1, transform: `scale(${scale})`, transformOrigin: `${v.origin[0]}% ${v.origin[1]}%`, transition: 'transform .8s var(--ease)' } }, v.emoji)),
          h('p.tiny.muted', { style: { fontWeight: 800 } }, v.phase === 'guess' ? 'Zooming out… guess early for more points!' : ''));
      }
      if (kind === 'number') put(stage, h('span.pill.pill-peach', v.category), h('div', { style: { fontFamily: 'var(--font-display)', fontSize: 'clamp(1.8rem, 8vw, 2.6rem)', color: 'var(--plum)', margin: '14px 0' } }, v.prompt));
      if (v.phase === 'reveal' && v.reveal) {
        const r = v.reveal;
        put(after, h('div.answer-banner', `It was: ${r.answer}`), h('div.reveal-box', [0, 1].map((p) => h('div.reveal-row', { class: r.guesses[p].correct ? 'ok' : 'no' }, h('b', nameOf(ctx, p)), h('span.grow', r.guesses[p].text ? `“${r.guesses[p].text}”` : 'skipped'), h('span', r.guesses[p].correct ? `✓ +${r.points[p]}` : '✗')))), nextButton(act, v));
      } else if (v.locked) put(after, h('p.center', { style: { fontWeight: 800 } }, v.myGuess ? `Your answer: “${v.myGuess}” 🔒` : 'Skipped 🔒'), waiting(v.partnerLocked ? 'Revealing' : `Waiting for ${partnerName(ctx)}`));
      else put(after, h('p.waiting-note', v.partnerLocked ? `${partnerName(ctx)} has answered — your turn!` : 'Answers reveal together. Faster correct answers earn a bonus!'));
    },
    destroy() { timer.destroy(); },
  };
};

// ---------- Find (Hidden Object, Spot the Difference) ----------
export const findUI = (kind) => (ctx) => {
  const act = sender(ctx); const top = banner(); const timer = timerBar(ctx); const body = h('div'); let lastFound = -1;
  const tap = async (i, btn) => {
    try { await ctx.act({ type: 'tap', i }); ctx.sfx.win(); ctx.haptic(20); }
    catch (e) { if (e.code === 'wrong' || e.code === 'cooldown') { ctx.sfx.wrong(); ctx.haptic(50); btn.classList.remove('shake'); void btn.offsetWidth; btn.classList.add('shake'); } else if (e.code !== 'duplicate') ctx.toast(e.message, 'warn'); }
  };
  const cellEl = (c, i, { interactive, found, missed }) => {
    const b = h(interactive ? 'button.fo' : 'div.fo', { 'aria-label': interactive ? `Item ${i + 1}` : null, style: { outline: found !== undefined ? `3px solid ${P_COLORS[found]}` : missed ? '3px dashed var(--danger)' : null } },
      h('span', { style: { transform: `rotate(${c.r}deg) scale(${c.s / 100})`, display: 'inline-block' } }, c.e || ' '));
    if (interactive) b.addEventListener('click', () => tap(i, b));
    return b;
  };
  return {
    el: h('div', top.el, timer.el, body),
    update(m) {
      const v = m.view;
      timer.set(v.phase === 'play' ? v.deadline : null, v.roundMs);
      const nf = Object.keys(v.found).length;
      if (lastFound >= 0 && nf > lastFound && !Object.values(v.found).slice(-1).includes(ctx.meIdx)) ctx.sfx.move();
      lastFound = nf;
      top.set(v.done ? 'Final scores!' : v.phase === 'play' ? `Round ${v.round}/${v.rounds} · ${v.theme} · ${nf}/${v.total} found` : 'Round over!', v.phase === 'play');
      const grid = (cells, interactive) => h('div.find-grid', { style: { gridTemplateColumns: `repeat(${v.cols}, 1fr)` } }, cells.map((c, i) => cellEl(c, i, { interactive: interactive && v.phase === 'play', found: interactive ? v.found[i] : undefined, missed: interactive && v.missed.includes(i) })));
      const kids = [scoreLine(ctx, v.scores, 'found')];
      if (kind === 'hidden') {
        kids.push(h('div.row.wrap', { style: { justifyContent: 'center', gap: '6px', marginBottom: '10px' } }, v.wanted.map((w) => h('span.pill', { style: { fontSize: '1.3rem', background: w.by === null ? '#fff' : w.by === ctx.meIdx ? 'var(--mint-t)' : 'var(--pink-t)', textDecoration: w.by !== null ? 'line-through' : 'none' } }, w.emoji))),
          h('p.tiny.muted.center', { style: { fontWeight: 700, marginTop: '-4px' } }, 'Find these hidden items first! Wrong taps freeze you for a second.'), grid(v.cells, true));
      } else {
        kids.push(h('p.tiny.muted.center', { style: { fontWeight: 700 } }, 'Spot the 5 differences in the bottom picture!'), h('div', { class: 'find-ref' }, grid(v.left, false)), h('div', { style: { height: '8px' } }), grid(v.cells, true));
      }
      if (v.phase === 'reveal') kids.push(h('div.answer-banner', v.missed.length ? `${v.missed.length} left unfound (dashed)` : 'All found! ✨'), nextButton(act, v));
      put(body, ...kids);
    },
    destroy() { timer.destroy(); },
  };
};

// ---------- Word Association ----------
export const chainUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const timer = timerBar(ctx); const body = h('div');
  const input = h('input.input', { placeholder: 'One word…', maxlength: '24', autocomplete: 'off', autocapitalize: 'none', 'aria-label': 'Your word' });
  const form = h('form.guess-form', { onsubmit: async (e) => {
    e.preventDefault(); if (!input.value.trim()) return;
    const ok = await act({ type: 'say', word: input.value }, { onWrong: (err) => { ctx.toast(err.message, 'warn'); ctx.sfx.wrong(); form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake'); } });
    if (ok) { input.value = ''; ctx.sfx.move(); }
  } }, input, h('button.btn.btn-dark', { type: 'submit' }, 'Say it'));
  const fresh = changed();
  return {
    el: h('div', top.el, timer.el, body, form),
    update(m) {
      const v = m.view;
      timer.set(v.done ? null : v.deadline, v.turnMs);
      form.hidden = v.done || !v.yourTurn;
      if (!fresh(JSON.stringify([v.turn, v.chain.length, v.lives, v.done, v.length]))) return;
      if (v.yourTurn) { ctx.haptic(20); if (matchMedia('(min-width: 700px)').matches) setTimeout(() => input.focus(), 30); }
      top.set(v.done ? 'Chain complete!' : v.yourTurn ? `Your turn — what goes with “${v.last}”?` : `${partnerName(ctx)} is thinking…`, v.yourTurn);
      put(body,
        h('div.row', { style: { justifyContent: 'center', gap: '16px', fontWeight: 800, flexWrap: 'wrap' } }, ...[0, 1].map((i) => h('span', `${nameOf(ctx, i)} ${'❤️'.repeat(v.lives[i])}${'🤍'.repeat(Math.max(0, 3 - v.lives[i]))}`))),
        h('p.center', { style: { fontWeight: 800, margin: '6px 0' } }, `🔗 Chain: ${v.length}/${v.target}`),
        h('div.chain', v.chain.map((c) => h('span.pill', { style: { background: c.by === null ? 'var(--lavender-t)' : !c.word ? '#F1EEF4' : c.by === 0 ? 'var(--pink-t)' : 'var(--sky-t)', fontSize: '1rem' } }, c.word || '⏰'))),
        h('p.tiny.muted.center', { style: { fontWeight: 700, marginTop: '10px' } }, 'Say a word linked to the last one. No repeats! 10 seconds per turn.'));
    },
    destroy() { timer.destroy(); },
  };
};

// ---------- Secret Word ----------
export const secretWordUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const timer = timerBar(ctx); const body = h('div');
  const input = h('input.input', { maxlength: '120', autocomplete: 'off', 'aria-label': 'Message' });
  const form = h('form.guess-form', { onsubmit: async (e) => {
    e.preventDefault(); if (!input.value.trim()) return;
    const type = form.dataset.mode;
    const ok = await act(type === 'clue' ? { type, text: input.value } : { type: 'guess', text: input.value }, { onWrong: (err) => { ctx.toast(err.message, 'warn'); ctx.sfx.wrong(); } });
    if (ok) input.value = '';
  } }, input, h('button.btn.btn-dark', { type: 'submit' }, 'Send'));
  const fresh = changed();
  return {
    el: h('div', top.el, timer.el, body, form),
    update(m) {
      const v = m.view;
      timer.set(v.phase === 'play' ? v.deadline : null, 75_000);
      form.hidden = v.done || v.phase !== 'play';
      form.dataset.mode = v.youGive ? 'clue' : 'guess';
      input.placeholder = v.youGive ? 'Give a clue (no taboo words!)' : 'Guess the word…';
      if (!fresh(JSON.stringify([v.round, v.phase, v.log.length, v.done, v.word]))) return;
      top.set(v.done ? `Team score: ${v.team} ⭐` : `Round ${v.round} of ${v.rounds} · ${v.youGive ? 'You give clues' : 'You guess'} · Team ⭐ ${v.team}`, v.phase === 'play');
      if (v.done) return put(body, h('div.answer-banner', `You scored ${v.team} points together! 💞`));
      const wordCard = v.word ? h('div.tod-card.dare', { style: { minHeight: '120px' } }, h('div.kind', v.phase === 'play' ? '🤫 Secret word' : 'The word was'), h('div.text', v.word), v.taboo ? h('div.tiny', { style: { fontWeight: 800 } }, `🚫 Can't say: ${v.taboo.join(', ')}`) : null)
        : h('div.tod-card', { style: { background: 'var(--cream)', minHeight: '110px' } }, h('div', { style: { fontSize: '36px' } }, '🔍'), h('div.text', `Read ${partnerName(ctx)}'s clues and guess the word!`));
      const log = h('div.reveal-box', v.log.length ? v.log.map((l) => h('div.reveal-row', { class: l.kind === 'guess' ? (l.ok ? 'ok' : 'no') : '' }, h('b', l.kind === 'clue' ? `💬 ${nameOf(ctx, l.by)}` : `❓ ${nameOf(ctx, l.by)}`), h('span.grow', { style: { whiteSpace: 'normal' } }, l.text))) : h('p.center.muted', v.youGive ? 'Send your first clue!' : 'Waiting for the first clue…'));
      const kids = [wordCard, log];
      if (v.youGive && v.phase === 'play' && v.skips > 0) kids.push(h('div.center', { style: { marginTop: '8px' } }, h('button.btn.btn-ghost.btn-sm', { onclick: () => act({ type: 'skip' }) }, '🔄 Swap word')));
      if (v.phase === 'reveal') kids.push(h('div.answer-banner', v.points ? `Got it! +${v.points} ⭐` : 'Time\'s up! ⌛'), nextButton(act, v));
      put(body, ...kids);
    },
    destroy() { timer.destroy(); },
  };
};

// ---------- Mystery Box ----------
const BOX_ICON = { points: '💰', double: '✖️2', swap: '🔄', bomb: '💣', steal: '🦝', challenge: '🎯', gift: '🎁' };
export const mysteryBoxUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const body = h('div'); const fresh = changed();
  return {
    el: h('div', top.el, body),
    update(m) {
      const v = m.view;
      if (!fresh(JSON.stringify([v.boxes, v.phase, v.turn, v.scores, v.done]))) return;
      if (v.last) (v.last.note?.includes('💣') ? ctx.sfx.lose : ctx.sfx.win)();
      top.set(v.done ? 'All boxes opened!' : v.phase === 'challenge' ? 'Challenge time! 🎯' : v.yourTurn ? 'Your turn — open a box!' : `${partnerName(ctx)} is choosing…`, v.yourTurn && v.phase === 'open');
      const grid = h('div.box-grid', v.boxes.map((b, i) => b
        ? h('div.mbox.open', { style: { background: b.by === null ? '#F1EEF4' : b.by === 0 ? 'var(--pink-t)' : 'var(--sky-t)' } }, h('span', BOX_ICON[b.kind]), h('small', b.kind === 'points' || b.kind === 'gift' || b.kind === 'steal' ? String(b.value) : b.kind))
        : h('button.mbox', { disabled: !v.yourTurn || v.phase !== 'open', 'aria-label': `Mystery box ${i + 1}`, onclick: () => { ctx.sfx.tap(); act({ type: 'open', i }); } }, h('span', '🎁'))));
      const kids = [scoreLine(ctx, v.scores), grid];
      if (v.last && v.phase === 'open') kids.push(h('p.center', { style: { fontWeight: 800, marginTop: '12px' } }, `${nameOf(ctx, v.last.by)} ${v.last.note}`));
      if (v.phase === 'challenge') {
        const mine = v.pending.by === ctx.meIdx;
        kids.push(h('div.tod-card.dare', { style: { marginTop: '14px', minHeight: '120px' } }, h('div.kind', `🎯 Challenge for ${mine ? 'you' : nameOf(ctx, v.pending.by)}`), h('div.text', v.pending.text)),
          mine ? waiting(`${partnerName(ctx)} decides if you did it`) : h('div', { style: { display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '12px' } },
            h('button.btn', { onclick: () => act({ type: 'judge', done: false }) }, 'Skip'), h('button.btn.btn-dark', { onclick: () => act({ type: 'judge', done: true }) }, 'Done! +15')));
      }
      put(body, ...kids, h('p.tiny.muted.center', { style: { fontWeight: 700, marginTop: '10px' } }, 'Boxes hide points, doubles, swaps, bombs, steals, gifts and challenges!'));
    },
    destroy() {},
  };
};

// ---------- Build a Story Together ----------
export const storyUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const body = h('div'); const fresh = changed();
  const input = h('textarea.input', { rows: '2', maxlength: '180', placeholder: 'Add the next sentence…', 'aria-label': 'Next sentence' });
  const form = h('form', { style: { maxWidth: '480px', margin: '12px auto 0', display: 'grid', gap: '8px' }, onsubmit: async (e) => {
    e.preventDefault(); if (!input.value.trim()) return;
    const ok = await act({ type: 'add', text: input.value }, { onWrong: (err) => { ctx.toast(err.message, 'warn'); ctx.sfx.wrong(); } });
    if (ok) { input.value = ''; ctx.sfx.move(); }
  } }, input, h('button.btn.btn-dark', { type: 'submit' }, 'Add to the story ✍️'));
  return {
    el: h('div', top.el, body, form),
    update(m) {
      const v = m.view;
      form.hidden = v.done || !v.yourTurn;
      input.placeholder = v.twist ? `Include the word “${v.twist}”…` : 'Add the next sentence…';
      if (!fresh(JSON.stringify([v.lines.length, v.turn, v.twist, v.hearts, v.done]))) return;
      const last = v.lines[v.lines.length - 1];
      top.set(v.done ? 'The end! 📖' : v.yourTurn ? `Your line (${v.lines.length + 1}/${v.total})${v.twist ? ` — twist: “${v.twist}” 🌀` : ''}` : `${partnerName(ctx)} is writing…`, v.yourTurn);
      put(body, h('div.story', h('p', { style: { fontStyle: 'italic', color: 'var(--ink-2)' } }, v.starter),
        v.lines.map((l) => h('p', h('span', { style: { color: l.by === 0 ? '#C84F80' : '#3A7FB5', fontWeight: 800 } }, `${nameOf(ctx, l.by)}: `), l.text, l.hearted ? ' 💗' : ''))),
      last && last.by !== ctx.meIdx && !last.hearted && !v.done ? h('div.center', { style: { marginTop: '8px' } }, h('button.btn.btn-sm', { onclick: () => { ctx.sfx.win(); act({ type: 'heart' }); } }, '💗 Love that line')) : null);
    },
    destroy() {},
  };
};
