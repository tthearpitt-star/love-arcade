// Renderers for the no-typing batch: every interaction is a tap.
import { h, put, sender, banner, dots, nameOf, partnerName, waiting, nextButton, scoreLine, timerBar, avatarEl, optionGrid } from './common.js';

const changed = () => { let last = ''; return (key) => { if (key === last) return false; last = key; return true; }; };
const shake = (el) => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
const secs = (ms) => Math.max(0, Math.ceil(ms / 1000));

// ======================= Multiple choice (Riddles, Mystery Riddles, Fact or Fake) =======================
export const mcQuizUI = (kind) => (ctx) => {
  const act = sender(ctx); const top = banner(); const timer = timerBar(ctx); const body = h('div'); const fresh = changed(); let wasReveal = false;
  return {
    el: h('div', top.el, timer.el, body),
    update(m) {
      const v = m.view;
      timer.set(v.phase === 'pick' && v.timeMs ? v.deadline : null, v.timeMs);
      if (!fresh(JSON.stringify([v.i, v.phase, v.myPick, v.partnerLocked, v.waitingNext, v.done]))) return;
      const r = v.reveal;
      if (r && !wasReveal) { (r.picks[ctx.meIdx] === r.correct ? ctx.sfx.win : ctx.sfx.lose)(); ctx.haptic(15); }
      wasReveal = !!r;
      top.set(v.done ? 'Final scores!' : `${kind === 'mystery' ? 'Case' : kind === 'fact' ? 'Statement' : 'Riddle'} ${Math.min(v.i + 1, v.total)} of ${v.total}`, v.phase === 'pick' && v.myPick === null);
      if (v.done) return put(body, scoreLine(ctx, v.scores));
      let card;
      if (kind === 'mystery') card = h('div.case-card', h('div.case-emoji', v.emoji), h('div.kind', v.title), h('p.case-story', v.story), h('div.case-q', `🔍 ${v.q}`));
      else if (kind === 'fact') card = h('div.fact-card', h('div.kind', 'Fact or fake?'), h('div.fact-text', v.q));
      else card = h('div.riddle-card', h('div.kind', '🧩 Riddle'), h('div.riddle-text', v.q));
      const grid = kind === 'fact'
        ? h('div.fact-row', v.options.map((o, i) => {
          let cls = i === 0 ? 'yes' : 'no';
          if (r) cls += i === r.correct ? ' answer' : ' faded';
          const who = r ? [0, 1].filter((p) => r.picks[p] === i).map((p) => avatarEl(ctx.players[p]?.avatar, 26)) : [];
          return h('button.fact-btn', { class: cls, 'aria-pressed': String(v.myPick === i && !r), disabled: !!r || v.myPick !== null, onclick: () => { ctx.sfx.tap(); ctx.haptic(10); act({ type: 'pick', choice: i }); } }, o, who.length ? h('span.who-mini', who) : null);
        }))
        : optionGrid(ctx, { options: v.options, myPick: v.myPick, reveal: r ? { correct: r.correct, picks: r.picks } : null, onPick: (i) => act({ type: 'pick', choice: i }), cols: kind === 'mystery' ? 1 : 2 });
      let foot;
      if (r) {
        const mine = r.picks[ctx.meIdx] === r.correct;
        foot = h('div', h('div.answer-banner', mine ? `Correct! +${r.points[ctx.meIdx]} ✨` : r.picks[ctx.meIdx] === -1 ? 'Too slow! ⏰' : `Nope — ${r.answer}`),
          r.why ? h('p.why', `💡 ${r.why}`) : null, nextButton(act, v));
      } else if (v.myPick !== null) foot = waiting(v.partnerLocked ? 'Revealing' : `Locked in! Waiting for ${partnerName(ctx)}`);
      else foot = h('p.waiting-note', v.partnerLocked ? `${partnerName(ctx)} has answered — your turn!` : 'Tap your answer — both reveal together.');
      put(body, dots(v.i, v.total), scoreLine(ctx, v.scores), card, grid, foot);
    },
    destroy() { timer.destroy(); },
  };
};

// ======================= Whodunit =======================
export const whodunitUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const body = h('div'); const clueBtn = h('button.btn.btn-ghost.btn-sm.clue-btn');
  let v = null, crossed = new Set(), caseNo = 0, armed = null, armT = 0, tick = 0, lastClues = 0, lastKey = '', animFrom = 99;
  const draw = () => {
    if (!v) return;
    top.set(v.done ? 'Case files closed' : `${v.emoji} Case ${v.n} of ${v.cases} · ${v.clues.length}/${v.totalClues} clues`, v.phase === 'investigate' && v.myAccuse === null);
    if (v.done) {
      return put(body, scoreLine(ctx, v.scores), h('div.list', v.history.map((c) => h('div.list-item', h('div.grow', h('div.title', c.title), h('div.sub', `Culprit: ${c.culprit} · You +${c.points[ctx.meIdx]} · ${partnerName(ctx)} +${c.points[1 - ctx.meIdx]}`))))));
    }
    const sol = v.solution;
    const suspects = h('div.suspects', v.suspects.map((p, i) => {
      const isCulprit = sol && sol.culprit === i;
      const accusedBy = sol ? [0, 1].filter((q) => sol.accuse[q] === i) : v.myAccuse === i ? [ctx.meIdx] : [];
      const out = !sol && crossed.has(i);
      const accuseBtn = !sol && v.myAccuse === null && !out
        ? h('button.accuse-btn', { class: armed === i ? 'armed' : '', onclick: (e) => { e.stopPropagation(); accuse(i); } }, armed === i ? 'Sure? ⚖️' : '👉 Accuse')
        : null;
      return h('div.suspect', { class: [out ? 'out' : '', isCulprit ? 'culprit' : '', sol && !isCulprit ? 'cleared' : ''].join(' '), role: 'button', tabindex: '0', 'aria-label': `${p.name}${out ? ' (crossed out)' : ''}`,
        onclick: () => { if (sol || v.myAccuse !== null) return; if (crossed.has(i)) crossed.delete(i); else crossed.add(i); ctx.sfx.tap(); ctx.haptic(6); draw(); } },
      h('div.s-top', h('span.s-emoji', p.emoji), h('b.s-name', p.name)),
      h('div.s-traits', p.traits.map(([em, word]) => h('span', `${em} ${word}`))),
      accusedBy.length ? h('div.s-accused', accusedBy.map((q) => avatarEl(ctx.players[q]?.avatar, 22)), h('small', sol ? 'accused' : 'your pick')) : null,
      isCulprit ? h('div.s-stamp', 'GUILTY') : null,
      accuseBtn);
    }));
    const clues = h('ol.clues', v.clues.map((c, k) => h('li', { class: k >= animFrom ? 'new' : '' }, c)));
    animFrom = 99;
    let status;
    if (sol) {
      const me = ctx.meIdx; const name = v.suspects[sol.culprit].name;
      status = h('div', h('div.answer-banner', sol.accuse[me] === sol.culprit ? `You cracked it! It was ${name} 🎉` : `It was ${name}! 😱`),
        h('p.center.muted', { style: { fontWeight: 800 } }, `You +${sol.points[me]} · ${partnerName(ctx)} +${sol.points[1 - me]}`), nextButton(act, v));
    } else if (v.myAccuse !== null) status = waiting(v.partnerAccused ? 'Opening the case file' : `You accused ${v.suspects[v.myAccuse].name} 🔒 — waiting for ${partnerName(ctx)}`);
    else status = h('p.waiting-note', v.partnerAccused ? `${partnerName(ctx)} has made an accusation! 👀` : 'Tap suspects to cross them out. Accuse when you\'re sure!');
    put(body,
      scoreLine(ctx, v.scores),
      h('details.case-intro', { open: v.clues.length <= 1 && !sol }, h('summary', `${v.emoji} ${v.title}`), h('p', v.intro)),
      h('div.clue-head', h('b', '🗒️ Clues'), sol ? null : clueBtn), clues, status, suspects);
  };
  function accuse(i) {
    if (armed !== i) { armed = i; ctx.haptic(10); clearTimeout(armT); armT = setTimeout(() => { armed = null; draw(); }, 3000); return draw(); }
    armed = null; clearTimeout(armT); ctx.sfx.turn(); ctx.haptic([20, 30, 20]); act({ type: 'accuse', suspect: i });
  }
  clueBtn.addEventListener('click', () => { ctx.sfx.tap(); act({ type: 'clue' }, { silent: true }); });
  const countdown = () => {
    if (!v || v.phase !== 'investigate') return;
    if (v.endAt) { clueBtn.disabled = true; clueBtn.textContent = `⏳ Accuse within ${secs(v.endAt - ctx.serverNow())}s`; }
    else if (v.clueAt) { clueBtn.disabled = false; clueBtn.textContent = `🔎 Next clue (${secs(v.clueAt - ctx.serverNow())}s)`; }
  };
  tick = setInterval(countdown, 500);
  return {
    el: h('div.whodunit', top.el, body),
    update(m) {
      v = m.view;
      if (v.n !== caseNo) { caseNo = v.n; crossed = new Set(); armed = null; lastClues = 0; }
      if (v.clues.length > lastClues) { animFrom = lastClues; }
      const key = JSON.stringify([v.n, v.phase, v.clues.length, v.myAccuse, v.partnerAccused, v.waitingNext, v.done, !!v.endAt]);
      if (key === lastKey) return countdown();
      const prev = lastKey; lastKey = key;
      if (prev && v.clues.length > lastClues && v.phase === 'investigate') { ctx.sfx.move(); ctx.haptic(10); }
      lastClues = v.clues.length;
      if (v.solution && !prev.includes('"solved"')) { (v.solution.accuse[ctx.meIdx] === v.solution.culprit ? ctx.sfx.win : ctx.sfx.lose)(); }
      draw(); countdown();
    },
    destroy() { clearInterval(tick); clearTimeout(armT); },
  };
};

// ======================= Hot Takes =======================
export const hotTakesUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const body = h('div'); const fresh = changed(); let wasReveal = false;
  return {
    el: h('div', top.el, body),
    update(m) {
      const v = m.view;
      if (!fresh(JSON.stringify([v.i, v.phase, v.myRate, v.partnerLocked, v.waitingNext, v.done]))) return;
      top.set(`🌶️ In tune: ${v.sync}/${v.max || 0}`, v.phase === 'rate' && v.myRate === null);
      if (v.done) {
        return put(body, h('h3.center', 'Your hot takes'), h('div.list', v.results.map((r) => h('div.list-item', h('span.big-emoji', { style: { fontSize: '28px' } }, r.item.emoji), h('div.grow', h('div.title', r.item.text)),
          h('b', `${r.rates[ctx.meIdx]} vs ${r.rates[1 - ctx.meIdx]}`)))));
      }
      const r = v.reveal;
      if (r && !wasReveal) { (r.pts >= 2 ? ctx.sfx.giggle : ctx.sfx.boing)(); ctx.haptic(15); }
      wasReveal = !!r;
      const card = h('div.take-card', h('div.take-emoji', v.item.emoji), h('div.take-text', v.item.text));
      let mid;
      if (r) {
        const mark = (p) => h('div.take-mark', { style: { left: `${((r.rates[p] - 1) / 9) * 100}%` } }, avatarEl(ctx.players[p]?.avatar, 30), h('b', r.rates[p]));
        mid = h('div', h('div.take-scale', h('div.take-track'), mark(0), mark(1)),
          h('div.answer-banner', r.pts === 3 ? 'Same score! +3 🧠💞' : r.pts === 2 ? 'So close! +2 🎶' : r.pts === 1 ? 'Pretty close +1' : 'Total opposites! 😜'), nextButton(act, v));
      } else if (v.myRate !== null) mid = h('div', h('div.center.big-num', v.myRate), waiting(v.partnerLocked ? 'Revealing' : `Waiting for ${partnerName(ctx)}`));
      else {
        mid = h('div', h('p.center.muted', { style: { fontWeight: 800 } }, '1 = hate it · 10 = obsessed'),
          h('div.rate-10', Array.from({ length: 10 }, (_, k) => h('button', { style: `--k:${k}`, onclick: () => { ctx.sfx.tap(); ctx.haptic(8); act({ type: 'rate', n: k + 1 }); } }, k + 1))),
          v.partnerLocked ? h('p.waiting-note', `${partnerName(ctx)} has rated — your turn!`) : null);
      }
      put(body, dots(v.i, v.total), card, mid);
    },
    destroy() {},
  };
};

// ======================= Love Dice =======================
export const loveDiceUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const body = h('div'); const fresh = changed(); let rolling = 0, lastRoll = '';
  return {
    el: h('div', top.el, body),
    update(m) {
      const v = m.view;
      if (!fresh(JSON.stringify([v.turnNo, v.phase, v.roll, v.done]))) return;
      top.set(v.done ? 'All rolled out! 💞' : `Roll ${Math.min(v.turnNo, v.total)} of ${v.total} · ${v.yourTurn ? 'Your roll' : `${partnerName(ctx)}'s roll`}`, v.yourTurn && v.phase === 'roll');
      const hearts = scoreLine(ctx, v.hearts, '💗');
      if (v.done) return put(body, hearts, h('div.list', v.history.map((x) => h('div.list-item', h('div.grow', h('div.title', { style: { whiteSpace: 'normal' } }, `${x.by === ctx.meIdx ? 'You' : partnerName(ctx)}: ${x.text}`)), h('span', x.done ? '💗' : '⏭')))));
      const rk = JSON.stringify(v.roll);
      const newRoll = v.roll && rk !== lastRoll; lastRoll = rk;
      const die = (cls, label, text) => h('div.love-die', { class: `${cls}${newRoll ? ' roll' : ''}` }, h('small', label), h('b', text || '🎲'));
      const dice = h('div.dice-row', die('task', 'Do this', v.roll?.task), die('twist', 'Twist', v.roll?.twist));
      if (newRoll) { ctx.sfx.boing(); ctx.haptic([10, 40, 10]); clearTimeout(rolling); }
      let actions;
      if (v.phase === 'roll') {
        actions = v.yourTurn ? h('div.center', h('button.btn.btn-dark.btn-lg.roll-btn', { onclick: () => { ctx.sfx.tap(); act({ type: 'roll' }); } }, '🎲 Roll the love dice!'))
          : waiting(`${partnerName(ctx)} is about to roll`);
      } else if (v.yourTurn) {
        actions = h('div.center', h('p', { style: { fontWeight: 900, fontSize: '1.1rem' } }, 'Your dare — go for it! 😘'),
          h('button.btn.btn-ghost.btn-sm', { disabled: v.rerolled, onclick: () => act({ type: 'reroll' }) }, v.rerolled ? 'Re-roll used' : '🔄 Re-roll (1)'),
          h('p.waiting-note', `${partnerName(ctx)} taps 💗 when you've done it`));
      } else {
        actions = h('div', h('p.center', { style: { fontWeight: 900, fontSize: '1.1rem' } }, `Did ${partnerName(ctx)} do it?`),
          h('div.row', { style: { justifyContent: 'center', gap: '10px' } },
            h('button.btn.btn-dark.btn-lg', { onclick: () => { ctx.sfx.win(); act({ type: 'confirm', done: true }); } }, '💗 Done!'),
            h('button.btn', { onclick: () => act({ type: 'confirm', done: false }) }, '⏭ Skip')));
      }
      put(body, hearts, h('div.pill.center-pill', v.mode === 'apart' ? '📱 Long-distance dice' : '🏠 Together dice'), dice, actions);
    },
    destroy() { clearTimeout(rolling); },
  };
};

// ======================= Odd One Out =======================
export const oddOneOutUI = () => (ctx) => {
  const top = banner(); const timer = timerBar(ctx); const status = h('div.status-line'); const grid = h('div.odd-grid'); const head = h('div');
  let v = null, gridKey = '', lastPhase = '';
  async function tap(i, btn) {
    try { await ctx.act({ type: 'tap', cell: i }); ctx.sfx.win(); ctx.haptic(20); }
    catch (e) {
      if (e.code === 'wrong' || e.code === 'cooldown') { ctx.sfx.wrong(); ctx.haptic(60); shake(btn); grid.classList.add('frozen'); setTimeout(() => grid.classList.remove('frozen'), 1200); }
      else if (e.code !== 'wait' && e.code !== 'duplicate') ctx.toast(e.message, 'warn');
    }
  }
  return {
    el: h('div', top.el, head, timer.el, status, grid, h('p.tiny.muted.center', { style: { fontWeight: 700, marginTop: '10px' } }, 'One emoji is different. Tap it first! Wrong taps freeze you.')),
    update(m) {
      v = m.view;
      timer.set(v.phase === 'hunt' ? v.deadline : null, v.roundMs);
      top.set(v.done ? 'Game over!' : `Round ${v.round} of ${v.rounds}`, v.phase === 'hunt');
      put(head, scoreLine(ctx, v.scores));
      const key = `${v.round}:${v.phase === 'ready' ? 'r' : 'g'}`;
      if (key !== gridKey) {
        gridKey = key;
        grid.style.setProperty('--cols', v.cols);
        put(grid, ...Array.from({ length: v.cells }, (_, i) => { const b = h('button.odd-cell', { 'aria-label': `Cell ${i + 1}`, onpointerdown: (e) => { e.preventDefault(); tap(i, b); }, onclick: (e) => { if (e.detail === 0) tap(i, b); } }, v.phase === 'ready' ? '❔' : i === v.oddAt ? v.odd : v.base); return b; }));
      }
      grid.classList.toggle('found', v.phase === 'found');
      if (v.phase === 'found') { const c = grid.children[v.at]; if (c) { c.classList.add('hit'); c.textContent = v.odd; } }
      if (v.phase === 'found' && lastPhase === 'hunt' && v.winner !== ctx.meIdx) (v.winner === null ? ctx.sfx.boing : ctx.sfx.lose)();
      if (v.phase === 'hunt' && lastPhase !== 'hunt') ctx.sfx.go();
      status.textContent = v.phase === 'ready' ? 'Get ready… 👀' : v.phase === 'hunt' ? 'Find the odd one out!' : v.winner === null ? 'Nobody found it! 🙈' : v.winner === ctx.meIdx ? 'You found it! +1 ⚡' : `${partnerName(ctx)} found it first!`;
      status.className = v.phase === 'hunt' ? 'status-line you' : 'status-line';
      lastPhase = v.phase;
    },
    destroy() { timer.destroy(); },
  };
};

// ======================= Reversi =======================
export const reversiUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const board = h('div.rv-board'); const info = h('div'); let lastKey = '';
  const cells = Array.from({ length: 64 }, (_, i) => { const b = h('button.rv-cell', { 'aria-label': `Square ${String.fromCharCode(97 + (i % 8))}${8 - Math.floor(i / 8)}`, onclick: () => act({ type: 'place', cell: i }) }); board.append(b); return b; });
  return {
    el: h('div', top.el, info, board),
    update(m) {
      const v = m.view;
      const key = JSON.stringify([v.board, v.turn, v.done]);
      if (key === lastKey) return; const first = !lastKey; lastKey = key;
      const colour = (p) => (p === v.dark ? 'dark' : 'light');
      top.set(v.done ? 'Game over!' : v.yourTurn ? 'Your move' : `${partnerName(ctx)} is thinking…`, v.yourTurn);
      put(info, h('div.rv-score', [ctx.meIdx, 1 - ctx.meIdx].map((p) => h('span', { class: v.turn === p && !v.done ? 'on' : '' }, h('i.rv-disc', { class: colour(p) }), `${p === ctx.meIdx ? 'You' : partnerName(ctx)} ${v.counts[p]}`))),
        v.passed !== null ? h('p.center.muted', { style: { fontWeight: 800 } }, `${v.passed === ctx.meIdx ? 'You have' : `${partnerName(ctx)} has`} no moves — turn skipped!`) : null);
      const moves = new Set(v.moves);
      v.board.forEach((p, i) => {
        const c = cells[i];
        const flipped = v.last?.flips.includes(i);
        c.className = `rv-cell${moves.has(i) ? ' can' : ''}${v.last?.cell === i ? ' last' : ''}`;
        c.disabled = !moves.has(i);
        const disc = p === null ? null : h('i.rv-disc', { class: `${colour(p)}${flipped && !first ? ' flip' : ''}` });
        put(c, disc);
      });
      if (!first && v.last) { ctx.sfx.move(); if (v.yourTurn) ctx.haptic(15); }
    },
    destroy() {},
  };
};

// ======================= Higher or Lower =======================
const RANK = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
const cardEl = (c, cls = '') => h('div.play-card', { class: `${cls} ${c.s === '♥' || c.s === '♦' ? 'red' : ''}` }, h('span.pc-r', RANK[c.r] || c.r), h('span.pc-s', c.s), h('span.pc-r.bottom', RANK[c.r] || c.r));
export const higherLowerUI = () => (ctx) => {
  const act = sender(ctx); const top = banner(); const body = h('div'); let lastKey = '';
  return {
    el: h('div', top.el, body),
    update(m) {
      const v = m.view;
      const key = JSON.stringify([v.card, v.turn, v.pot, v.scores, v.done, v.last]);
      if (key === lastKey) return; const first = !lastKey; lastKey = key;
      top.set(v.done ? 'Game over!' : v.yourTurn ? `Your turn · pot 💰 ${v.pot}` : `${partnerName(ctx)}'s turn · pot 💰 ${v.pot}`, v.yourTurn);
      const L = v.last;
      if (!first && L) {
        if (L.result === 'right') { ctx.sfx.win(); ctx.haptic(15); } else if (L.result === 'wrong') { ctx.sfx.boing(); ctx.haptic([40, 30, 40]); } else if (L.result === 'bank') ctx.sfx.giggle();
      }
      const who = L ? (L.by === ctx.meIdx ? 'You' : partnerName(ctx)) : '';
      const lastLine = !L ? 'Will the next card be higher or lower?'
        : L.result === 'right' ? `${who} said ${L.dir} — correct! Pot 💰 ${L.pot}`
          : L.result === 'wrong' ? `${who} said ${L.dir}… wrong! Lost 💰 ${L.lost} 😱`
            : L.result === 'same' ? 'Same card — free pass! 😅' : `${who} banked 💰 ${L.banked}!`;
      put(body,
        h('p.center.tiny.muted', { style: { fontWeight: 800 } }, `First to ${v.target} wins`), scoreLine(ctx, v.scores, '💰'),
        h('div.card-stage', L?.prev && L.result !== 'bank' ? cardEl(L.prev, 'prev') : null, cardEl(v.card, first ? '' : 'deal')),
        h('div.status-line', { class: v.yourTurn ? 'you' : '' }, lastLine),
        v.done ? null : v.yourTurn ? h('div', h('div.hl-row',
          h('button.hl-btn.up', { onclick: () => { ctx.sfx.tap(); act({ type: 'guess', dir: 'higher' }); } }, '⬆️', h('small', 'Higher')),
          h('button.hl-btn.down', { onclick: () => { ctx.sfx.tap(); act({ type: 'guess', dir: 'lower' }); } }, '⬇️', h('small', 'Lower'))),
        h('div.center', { style: { marginTop: '12px' } }, h('button.btn.btn-mint', { disabled: !v.pot, onclick: () => act({ type: 'bank' }) }, `💰 Bank ${v.pot} & pass`)))
          : waiting(`${partnerName(ctx)} is pushing their luck`));
    },
    destroy() {},
  };
};
