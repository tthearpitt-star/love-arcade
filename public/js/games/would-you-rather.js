import { h, put, sender, banner, dots, partnerName, waiting, nextButton, avatarEl } from './common.js';

export default function wouldYouRather(ctx) {
  const act = sender(ctx);
  const top = banner();
  const body = h('div');
  const el = h('div', top.el, body);
  let lastKey = '';
  return {
    el,
    update(m) {
      const v = m.view;
      const key = JSON.stringify([v.i, v.phase, v.myPick, v.partnerLocked, v.waitingNext, v.done]);
      if (key === lastKey) return;
      if (v.phase === 'reveal' && !lastKey.includes('"reveal"')) { (v.reveal[0] === v.reveal[1] ? ctx.sfx.win : ctx.sfx.move)(); ctx.haptic(15); }
      lastKey = key;
      top.set(`💞 Sync: ${v.agree}/${v.answered}`, false);
      if (v.done) { put(body, h('p.center.muted', 'All done — see how in sync you are below!')); return; }
      const q = v.question;
      const who = (choice) => (v.reveal ? [0, 1].filter((p) => v.reveal[p] === choice).map((p) => avatarEl(ctx.players[p].avatar, 30)) : []);
      const card = (choice, text, bg) => h('button.choice', {
        style: { background: bg }, 'aria-pressed': String(v.myPick === choice), disabled: v.phase !== 'pick' || v.myPick !== null,
        onclick: () => { ctx.sfx.tap(); ctx.haptic(); act({ type: 'pick', choice }); },
      }, text, h('div.who', who(choice)));
      let footer;
      if (v.phase === 'reveal') {
        const same = v.reveal[0] === v.reveal[1];
        footer = h('div', h('div.answer-banner', same ? 'Same choice! 💞' : 'Opposites attract 😜'), nextButton(act, v));
      } else if (v.myPick !== null) footer = waiting(v.partnerLocked ? 'Revealing' : `Locked in! Waiting for ${partnerName(ctx)}`);
      else footer = h('p.waiting-note', v.partnerLocked ? `${partnerName(ctx)} has chosen — your turn!` : 'Choose secretly — answers reveal together.');
      put(body, dots(v.i, v.total), h('h3.center', 'Would you rather…'),
        h('div.choice-grid', card(0, q.a, 'linear-gradient(160deg, #fff, var(--pink-t))'), h('div.or', 'or'), card(1, q.b, 'linear-gradient(160deg, #fff, var(--sky-t))')),
        footer);
    },
    destroy() {},
  };
}
