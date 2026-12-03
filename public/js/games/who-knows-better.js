import { h, put, sender, banner, dots, nameOf, partnerName, waiting, nextButton, scoreLine } from './common.js';

export default function whoKnowsBetter(ctx) {
  const act = sender(ctx);
  const top = banner();
  const body = h('div');
  const el = h('div', top.el, body);
  let lastKey = '';
  return {
    el,
    update(m) {
      const v = m.view;
      const key = JSON.stringify([v.i, v.phase, v.myAnswer, v.partnerLocked, v.waitingNext, v.done]);
      if (key === lastKey) return;
      if (v.phase === 'reveal' && !lastKey.includes('"reveal"') && v.reveal) { (v.reveal.correct ? ctx.sfx.win : ctx.sfx.move)(); }
      lastKey = key;
      const subjectName = nameOf(ctx, v.subject);
      const predictor = 1 - v.subject;
      top.set(v.done ? 'Final scores!' : v.youAreSubject ? 'Answer honestly about YOU' : `Predict ${partnerName(ctx)}'s answer`, !v.done && v.myAnswer === null);
      if (v.done) { put(body, scoreLine(ctx, v.scores)); return; }
      const q = v.question;
      const r = v.reveal;
      const opts = h('div.opt-grid', q.options.map((o, i) => {
        let cls = '';
        let tag = null;
        if (r) {
          if (i === r.answer) { cls = 'answer'; tag = h('span.tagline', `${subjectName === 'You' ? 'Your' : `${subjectName}'s`} answer`); }
          else if (i === r.guess) { cls = 'guess-wrong'; tag = h('span.tagline', 'Guess'); }
        }
        return h('button', { class: cls, 'aria-pressed': String(v.myAnswer === i && !r), disabled: v.phase !== 'answer' || v.myAnswer !== null, onclick: () => { ctx.sfx.tap(); act({ type: 'answer', choice: i }); } }, tag, o);
      }));
      let footer;
      if (r) footer = h('div', h('div.answer-banner', r.correct ? `${nameOf(ctx, predictor)} ${predictor === ctx.meIdx ? 'know' : 'knows'} ${predictor === ctx.meIdx ? partnerName(ctx) : 'you'} so well! +1 💞` : 'Not quite! 🙈'), nextButton(act, v));
      else if (v.myAnswer !== null) footer = waiting(v.partnerLocked ? 'Revealing' : `Locked in! Waiting for ${partnerName(ctx)}`);
      else footer = h('p.waiting-note', v.partnerLocked ? `${partnerName(ctx)} has answered — your turn!` : 'Answers stay hidden until you both lock in.');
      put(body, 
        dots(v.i, v.total),
        v.i === v.perPlayer && v.phase === 'answer' ? h('p.center', { style: { fontWeight: 800, color: 'var(--plum)' } }, '🔄 Roles reversed!') : null,
        scoreLine(ctx, v.scores),
        h('div.wk-q', `About ${v.youAreSubject ? 'you' : subjectName}: ${q.text}`),
        h('div.wk-sub', v.youAreSubject ? 'Pick your real answer' : `What would ${subjectName} pick?`),
        opts, footer);
    },
    destroy() {},
  };
}
