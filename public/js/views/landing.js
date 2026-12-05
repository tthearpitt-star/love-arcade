import { h, icon } from '../lib/dom.js';
import { heroArt } from '../lib/art.js';
import { store } from '../lib/store.js';
import { CATEGORIES, GAMES, LIVE_GAMES } from '../shared/catalog.js';
import { gameCard } from './components.js';

export default function landing(ctx) {
  const start = store.isRegistered ? '/room/create' : store.isGuest && store.me.guestRoomId ? `/room/${store.me.guestRoomId}` : '/signup';
  const featured = GAMES.filter((g) => g.featured);

  const el = h('div',
    // HERO
    h('section.hero',
      h('div',
        h('span.eyebrow', '💗 The arcade for two'),
        h('h1', 'Play, Laugh & ', h('span', 'Connect'), ' 💗'),
        h('p.lead', 'Your favourite person. Your favourite games. One little arcade.'),
        h('div.ctas',
          h('a.btn.btn-primary.btn-lg', { href: start }, icon('sparkles'), 'Start Playing'),
          h('a.btn.btn-lg', { href: '/games' }, icon('games'), 'Explore Games')),
        h('div.hero-stats',
          h('div', h('b', `${LIVE_GAMES.length}`), 'games ready now'),
          h('div', h('b', `${GAMES.length}`), 'in the library'),
          h('div', h('b', '2'), 'players, always')),
        h('p.tiny.muted', { style: { marginTop: '14px' } }, 'Have a room code? ', h('a', { href: '/join' }, 'Join your partner →'))),
      h('div.hero-art', heroArt())),

    // FEATURED
    h('section.section',
      h('div.section-head', h('span.eyebrow', '✨ Featured'), h('h2', 'Fan favourites'), h('p.muted', 'Real-time, fully playable two-player games — no downloads, no waiting.')),
      h('div.scroller', featured.map((g) => gameCard(g, { compact: true })))),

    // CATEGORIES
    h('section.section',
      h('div.section-head', h('span.eyebrow', `🗺️ ${CATEGORIES.length} zones`), h('h2', 'Explore the arcade'), h('p.muted', 'From sweet Love Zone questions to Brain Zone battles.')),
      h('div.cat-grid', CATEGORIES.map((c) => {
        const all = GAMES.filter((g) => g.category === c.id);
        const live = all.filter((g) => g.live).length;
        return h('a.cat-card', { href: `/games?category=${c.id}`, style: { background: `linear-gradient(160deg, ${c.tint}, ${c.color})` } },
          h('div.em', c.emoji), h('h3', c.name), h('p', c.blurb), h('span.count', live ? `${live} playable · ${all.length} total` : `${all.length} coming soon`));
      }))),

    // HOW IT WORKS
    h('section.section#how',
      h('div.section-head', h('span.eyebrow', '🔗 How multiplayer works'), h('h2', 'Together in three taps')),
      h('div.steps',
        step('1', 'Create a private room', 'Sign up and open a room. You get a unique code like LA-7KQ2 and a secure invite link.', 'var(--pink-t)'),
        step('2', 'Invite your person', 'Share the link. They pick a nickname and avatar — no account needed to join as a guest.', 'var(--lavender-t)'),
        step('3', 'Play in real time', 'Chat, react and play live. Every move is checked by the server so it\'s always fair.', 'var(--mint-t)'))),

    // WHY
    h('section.section',
      h('div.section-head', h('span.eyebrow', '🌷 Why LOVE ARCADE'), h('h2', 'Made for two, on purpose')),
      h('div.features',
        feature('🔒', 'Truly private rooms', 'Exactly two players per room. Invite links expire and strangers can\'t wander in.', 'var(--pink-t)'),
        feature('⚡', 'Real-time & fair', 'Moves sync instantly. The server referees every game, so nobody can fake a win.', 'var(--sky-t)'),
        feature('💬', 'Chat & reactions', 'Send messages, float emoji reactions across both screens, and react to each other.', 'var(--lavender-t)'),
        feature('🏆', 'Grow together', 'Earn XP, coins and achievements. Unlock cute cosmetics — never pay-to-win.', 'var(--peach-t)'),
        feature('📱', 'Phone-first', 'Designed for thumbs. Works beautifully on phones, tablets and laptops.', 'var(--mint-t)'),
        feature('🔁', 'Drop-proof', 'Lost signal? Rejoin and pick up exactly where you left off.', 'var(--sky-t)'))),

    // FAQ
    h('section.section#faq',
      h('div.section-head', h('span.eyebrow', '💭 FAQ'), h('h2', 'Questions, answered')),
      h('div.faq', { style: { maxWidth: '760px', margin: '0 auto' } },
        faq('Does my partner need an account?', 'Nope! The host creates a free account; your partner can join from the invite link as a guest with just a nickname and avatar. Guests can save their progress into an account any time.'),
        faq('Is it really just two players?', 'Yes — every room holds exactly two people. A third person can\'t join, even with the code.'),
        faq('Which games can we play?', `All ${LIVE_GAMES.length} of them — across zones like Love, Arcade, Brain, Mystery, Date Night, Funny and the 18+ After Dark zone. That includes Truth or Dare, Whodunit, Pong, Draw and Guess, Balloon Pop, Love Libs and many more — and every game is tap-only.`),
        faq('What about the spicy Truth or Dare cards?', 'They\'re optional, for adults only, and appear only if BOTH players switch them on. You can always skip or pass a card.'),
        faq('What happens if my connection drops?', 'Your seat is saved. Reopen the room and the game continues from the same state. Fast-paced games pause until you\'re both back.'),
        faq('Is it free?', 'Yes. Coins are earned by playing and only unlock cosmetics like avatar accessories and profile themes.'))),

    // CTA
    h('section.section', h('div.cta-band',
      h('h2', 'Ready for game night? 🌙'),
      h('p.muted', { style: { maxWidth: '44ch', margin: '0 auto 18px' } }, 'Open a room in seconds and send your favourite person the invite.'),
      h('div', { style: { display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' } },
        h('a.btn.btn-dark.btn-lg', { href: start }, 'Start Playing'), h('a.btn.btn-lg', { href: '/join' }, 'I have a code')))),
  );
  ctx.el.append(el);
  return { title: null };
}

const step = (n, title, text, bg) => h('div.step', h('div.num', { style: { background: bg } }, n), h('h3', title), h('p.muted', { style: { margin: 0 } }, text));
const feature = (em, title, text, bg) => h('div.feature', h('div.em', { style: { background: bg } }, em), h('div', h('h3', title), h('p', text)));
const faq = (q, a) => h('details', h('summary', q), h('p', a));
