// Renderers for batch 3: tap-to-answer quizzes, find games and Mystery Box.
import { h, put, sender, banner, dots, nameOf, partnerName, waiting, nextButton, scoreLine, timerBar, avatarEl, optionGrid } from './common.js';

const changed = () => { let last = ''; return (key) => { if (key === last) return false; last = key; return true; }; };
const P_COLORS = ['#F39BBE', '#7DC1EF'];

// ---------- Quiz (Guess the Movie, Picture Quiz, Number Puzzles) ----------
export const quizUI = (kind) => (ctx) => {
  const act = sender(ctx); const top = banner(); const timer = timerBar(ctx); const head = h('div'); const stage = h('div.riddle'); const choices = h('div'); const after = h('div');
  const fresh = changed(); let wasReveal = false;
  return {
    el: h('div', top.el, head, timer.el, stage, choices, after),
    update(m) {
      const v = m.view;
      timer.set(v.phase === 'guess' ? v.deadline : null, v.timeMs);
      if (!fresh(JSON.stringify([v.i, v.phase, v.stage, v.locked, v.partnerLocked, v.waitingNext, v.done]))) return;
      if (v.phase === 'reveal' && !wasReveal) { (v.reveal?.guesses[ctx.meIdx].correct ? ctx.sfx.win : ctx.sfx.lose)(); ctx.haptic(15); }
      wasReveal = v.phase === 'reveal';
      top.set(v.done ? 'Final scores!' : `${v.category} ${Math.min(v.i + 1, v.total)} of ${v.total}${v.stageMs && v.phase === 'guess' ? ` · clue ${v.stage + 1}/${v.stages}` : ''}`);
      put(head, dots(v.i, v.total), scoreLine(ctx, v.scores));
      if (v.done) { put(stage); put(choices); put(after); return; }
      if (kind === 'movie') put(stage, h('div.stack', { style: { maxWidth: '440px', margin: '0 auto', textAlign: 'left' } }, (v.clues || []).map((c, k) => h('div.reveal-row', { class: 'ok', style: { animation: 'tileIn .4s both' } }, h('b', `Clue ${k + 1}`), h('span.grow', { style: { whiteSpace: 'normal' } }, c)))),
        v.phase === 'guess' && v.stage < v.stages - 1 ? h('p.tiny.muted', { style: { fontWeight: 800, marginTop: '8px' } }, 'Answer early for more points — another clue is coming…') : null);
      if (kind === 'picture') {
        const scale = [9, 5, 2.6, 1][v.stage] ?? 1;
        put(stage, h('div', { 'data-clip': '', style: { width: 'min(100%, 260px, 26dvh)', aspectRatio: '1', margin: '6px auto', borderRadius: '28px', overflow: 'hidden', background: 'var(--cream)', display: 'grid', placeItems: 'center', boxShadow: 'var(--shadow)' } },
          h('div', { role: 'img', 'aria-label': 'Zoomed-in mystery picture', style: { fontSize: '130px', lineHeight: 1, transform: `scale(${scale})`, transformOrigin: `${v.origin[0]}% ${v.origin[1]}%`, transition: 'transform .8s var(--ease)' } }, v.emoji)),
          h('p.tiny.muted', { style: { fontWeight: 800 } }, v.phase === 'guess' ? 'Zooming out… answer early for more points!' : ''));
      }
      if (kind === 'number') put(stage, h('span.pill.pill-peach', v.category), h('div', { style: { fontFamily: 'var(--font-display)', fontSize: 'clamp(1.8rem, 8vw, 2.6rem)', color: 'var(--plum)', margin: '14px 0' } }, v.prompt));
      const r = v.phase === 'reveal' ? v.reveal : null;
      const opts = r?.options || v.options || [];
      put(choices, opts.length ? optionGrid(ctx, { options: opts, myPick: v.myPick, locked: v.locked, reveal: r ? { correct: r.correct, picks: r.picks || [-1, -1] } : null, onPick: (i) => act({ type: 'guess', choice: i }) }) : null);
      if (r) {
        put(after, h('div.answer-banner', `It was: ${r.answer}`),
          h('p.center.muted', { style: { fontWeight: 800 } }, [0, 1].map((p) => `${nameOf(ctx, p)} ${r.guesses[p].correct ? `✓ +${r.points[p]}` : '✗'}`).join('  ·  ')), nextButton(act, v));
      } else if (v.locked) put(after, waiting(v.partnerLocked ? 'Revealing' : `Locked in! Waiting for ${partnerName(ctx)}`));
      else put(after, h('p.waiting-note', v.partnerLocked ? `${partnerName(ctx)} has answered — your turn!` : 'Tap your answer. Faster correct answers earn a bonus!'), h('div.center', h('button.btn.btn-ghost.btn-sm', { onclick: () => act({ type: 'pass' }) }, 'No idea 🤷')));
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
      const grid = (cells, interactive) => h('div.find-grid', { style: { gridTemplateColumns: `repeat(${v.cols}, 1fr)`, '--ratio': String(v.cols / Math.ceil(cells.length / v.cols)) } }, cells.map((c, i) => cellEl(c, i, { interactive: interactive && v.phase === 'play', found: interactive ? v.found[i] : undefined, missed: interactive && v.missed.includes(i) })));
      const kids = [scoreLine(ctx, v.scores, 'found')];
      if (kind === 'hidden') {
        kids.push(h('div.row.wrap', { style: { justifyContent: 'center', gap: '6px', marginBottom: '10px' } }, v.wanted.map((w) => h('span.pill', { style: { fontSize: '1.3rem', background: w.by === null ? '#fff' : w.by === ctx.meIdx ? 'var(--mint-t)' : 'var(--pink-t)', textDecoration: w.by !== null ? 'line-through' : 'none' } }, w.emoji))),
          h('p.tiny.muted.center', { style: { fontWeight: 700, marginTop: '-4px' } }, 'Find these hidden items first! Wrong taps freeze you for a second.'), grid(v.cells, true));
      } else {
        kids.push(h('p.tiny.muted.center', { style: { fontWeight: 700 } }, 'Spot the 5 differences in the bottom picture!'), h('div.find-pair', h('div', { class: 'find-ref' }, grid(v.left, false)), h('div', { style: { height: '8px' } }), grid(v.cells, true)));
      }
      if (v.phase === 'reveal') kids.push(h('div.answer-banner', v.missed.length ? `${v.missed.length} left unfound (dashed)` : 'All found! ✨'), nextButton(act, v));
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

