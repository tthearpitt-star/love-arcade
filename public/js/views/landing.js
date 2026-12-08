import { h, icon } from '../lib/dom.js';
import { store } from '../lib/store.js';
import { wizardSVG } from '../lib/wizard.js';
import { GAMES, CATEGORY_MAP } from '../shared/catalog.js';
import { HEROES, VILLAINS, MAPS, SPELL_IDS } from '../shared/spellduel.js';
import { gameCard } from './components.js';

export default function landing(ctx) {
  const start = store.isRegistered ? '/home' : store.isGuest && store.me.guestRoomId ? `/room/${store.me.guestRoomId}` : '/signup';
  const adult = GAMES.filter((g) => g.adult);
  const el = h('div.landing',
    // HERO
    h('section.hero.neon-hero',
      h('div.hero-copy',
        h('span.eyebrow', '🔞 Adults only · for two'),
        h('h1', 'Game night,', h('br'), h('span.glow', 'after dark.')),
        h('p.lead', 'Steamy dares, secret fantasies and wizard duels — played live on your two phones.'),
        h('div.ctas',
          h('a.btn.btn-primary.btn-lg', { href: start }, icon('flame'), 'Start the night'),
          h('a.btn.btn-lg', { href: '/duel' }, icon('wand'), 'Try Spell Duel')),
        h('p.tiny.muted', { style: { marginTop: '14px' } }, 'Got a room code? ', h('a', { href: '/join' }, 'Join your partner →'))),
      h('div.hero-duel', { 'aria-hidden': 'true' },
        h('div.hd-wiz.l', wizardSVG({ robe: 3, aura: 0, skin: 1, hat: 'bow', staff: 'rose' }, { hero: 'siren', cls: 'idle' })),
        h('div.hd-spark', '⚡'),
        h('div.hd-wiz.r', wizardSVG({ robe: 6, aura: 1, skin: 3, hat: 'pointy', staff: 'orb' }, { hero: 'frost', flip: true, cls: 'idle' })),
        h('div.hd-floor'))),

    // TWO ZONES
    h('section.section',
      h('div.zone-pair',
        h('a.zone-card.magic', { href: '/duel' },
          h('span.zc-em', '🪄'), h('h2', 'Spell Duel'),
          h('p', `Turn-based wizard battles. ${SPELL_IDS.length} spells, ${Object.keys(HEROES).length} wizard classes, ${MAPS.length} battlefields and ${VILLAINS.length} villains to beat.`),
          h('ul.zc-list', h('li', '🤖 Play the robot or a villain campaign'), h('li', '💞 Duel your partner online'), h('li', '🧙 Customize your wizard')),
          h('span.zc-go', 'Enter the arena →')),
        h('a.zone-card.adult', { href: '/games' },
          h('span.zc-em', '🔥'), h('h2', 'After Dark'),
          h('p', CATEGORY_MAP.adult.blurb),
          h('ul.zc-list', adult.slice(0, 4).map((g) => h('li', `${g.emoji} ${g.name}`))),
          h('span.zc-go', `${adult.length} spicy games →`)))),

    // HOW
    h('section.section#how',
      h('div.section-head', h('span.eyebrow', '🔗 How it works'), h('h2', 'Two phones. One room.')),
      h('div.steps',
        step('1', 'Open a private room', 'Make a free account and open a room. You get a code and a secret invite link.'),
        step('2', 'Invite your person', 'They tap the link and pick a nickname — no account needed for them.'),
        step('3', 'Both opt in, then play', 'Spicy games only unlock when you BOTH say yes. Skip anything, any time.'))),

    // AFTER DARK GAMES
    h('section.section',
      h('div.section-head', h('span.eyebrow', '🔥 After Dark'), h('h2', 'Tonight\'s menu')),
      h('div.scroller', adult.map((g) => gameCard(g)))),

    // VILLAINS
    h('section.section',
      h('div.section-head', h('span.eyebrow', '👑 Villain campaign'), h('h2', 'Six villains. One crown.')),
      h('div.villain-strip', VILLAINS.map((v) => h('div.vs-card', wizardSVG(v.look, { hero: v.hero, face: v.emoji, flip: true }), h('b', v.name.split(',')[0]))))),

    // FAQ
    h('section.section#faq',
      h('div.section-head', h('span.eyebrow', '💭 FAQ'), h('h2', 'Questions, answered')),
      h('div.faq', { style: { maxWidth: '760px', margin: '0 auto' } },
        faq('Is this really adults only?', 'Yes. LOVE ARCADE is for consenting adults (18+). The After Dark games only start when BOTH players confirm they\'re 18+ and opt in, every single room.'),
        faq('Can we skip a dare?', 'Always. Every card can be skipped or passed, and nothing is ever posted or shared outside your private room.'),
        faq('Does my partner need an account?', 'No — they join from your invite link as a guest with just a nickname. They can save their progress into an account later.'),
        faq('How does Spell Duel work?', 'Each round you both pick a spell in secret, then they clash: fire, frost, lightning, shields, mirrors, curses and big ultimates. Play your partner online or practise against robots and villains.'),
        faq('What if a connection drops?', 'Your seat is saved. Reopen the room and carry on; duel timers pause until you\'re both back.'),
        faq('Is it free?', 'Yes. Coins are earned by playing and only unlock cosmetics.'))),

    h('section.section', h('div.cta-band',
      h('h2', 'Dim the lights. 🌙'),
      h('p.muted', { style: { maxWidth: '44ch', margin: '0 auto 18px' } }, 'Open a room in seconds and send your person the invite.'),
      h('div', { style: { display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' } },
        h('a.btn.btn-primary.btn-lg', { href: start }, 'Start the night'), h('a.btn.btn-lg', { href: '/join' }, 'I have a code')))),
  );
  ctx.el.append(el);
  return { title: null };
}

const step = (n, title, text) => h('div.step', h('div.num', n), h('h3', title), h('p.muted', { style: { margin: 0 } }, text));
const faq = (q, a) => h('details', h('summary', q), h('p', a));
