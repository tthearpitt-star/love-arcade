// Shared game catalog — imported by both the server (seeds the `games` table
// and validates selections) and the browser (library UI). Every game here is
// live with a full server-authoritative implementation.
import { MAPS, LENGTHS } from './spellduel.js';

export const CATEGORIES = [
  { id: 'adult', name: 'After Dark', emoji: '🔥', color: '#FF3D8B', tint: '#2B0F24', blurb: '18+ only. Steamy games for two — both of you must opt in.', adult: true },
  { id: 'magic', name: 'Spell Duel', emoji: '🪄', color: '#8B5CFF', tint: '#1B1236', blurb: 'Wizard battles: pick your powers, outsmart your partner or a villain.' },
];

const G = (id, name, category, emoji, description, duration, extra = {}) => ({
  id, name, category, emoji, description, duration, players: 2, live: true, featured: false, isNew: false, popularity: 50, ...extra,
});
const seg = (key, label, values, fmt = (v) => String(v)) => ({ key, label, values: values.map((v) => [v, fmt(v)]) });
const mapLabel = (v) => { if (v === 'random') return '🎲 Random'; const m = MAPS.find((x) => x.id === v); return `${m.emoji} ${m.short}`; };

export const GAMES = [
  G('spell-duel', 'Spell Duel', 'magic', '🪄', 'Turn-based wizard battles. Secretly pick a spell each round — fire, frost, lightning, shields, mirrors, curses — then watch them clash.', 8, {
    featured: true, isNew: true, popularity: 100, duel: true,
    rules: ['Each round you both secretly pick one spell, then they clash.', 'Spells cost mana; you gain mana every round (or Channel for more).', 'Shield blocks attacks, Lightning pierces shields, Mirror bounces them back, Counterspell cancels anything.', 'Charge your ultimate and bring your rival\'s HP to zero!'],
    opts: [seg('map', 'Battlefield', ['random', ...MAPS.map((m) => m.id)], mapLabel), seg('length', 'Length', Object.keys(LENGTHS), (v) => LENGTHS[v].label)],
  }),
  G('tod-after-dark', 'Truth or Dare: After Dark', 'adult', '😈', 'The wildest truths and boldest dares. 18+, no chickening out… unless you skip.', 10, {
    featured: true, adult: true, popularity: 99,
    rules: ['18+ only — you both confirm your age and opt in first.', 'Take turns picking truth or dare from the wild decks.', 'Your partner taps 💗 when you\'ve done it.', 'Skip anything, any time. Consent first, always.'],
    opts: [seg('heat', 'Heat', ['spicy', 'wild', 'mix'], (v) => ({ spicy: '🌶️ Spicy', wild: '🔥 Wild', mix: '😈 Both' })[v]), seg('rounds', 'Rounds each', [5, 10, 15])],
  }),
  G('fantasy-match', 'Fantasy Match', 'adult', '💞', 'Secretly swipe yes, maybe or no. Only the things you BOTH want get revealed.', 6, {
    featured: true, adult: true, popularity: 98,
    rules: ['You each get the same steamy ideas, one at a time.', 'Tap 🔥 Yes, 🤔 Maybe or ❌ No — in private.', 'Only things you BOTH said yes or maybe to are revealed.', 'A "no" is never shown. Zero awkwardness.'],
    opts: [seg('count', 'Ideas', [12, 18, 24])],
  }),
  G('strip-spinner', 'Strip Spinner', 'adult', '🎡', 'Spin the wheel: wild truth, dare, kiss… or lose a piece of clothing.', 8, {
    adult: true, popularity: 97,
    rules: ['Take turns spinning the wheel.', 'Land on a wild truth, dare, kiss, massage… or lose a piece of clothing.', 'Your partner confirms it\'s done; you can always chicken out 🐔.', 'Most 🔥 by the end wins bragging rights.'],
    opts: [seg('turns', 'Spins', [6, 10, 14])],
  }),
  G('spicy-dice', 'Spicy Dice', 'adult', '🎲', 'Roll for an action, a place and a time. Then do it.', 6, {
    adult: true, popularity: 96,
    rules: ['Take turns rolling three dice: an action, a place and a time.', 'Do what they say to your partner.', 'Your partner taps 🔥 when it\'s done.', 'One re-roll per turn.'],
    opts: [seg('turns', 'Rolls', [6, 10, 14])],
  }),
  G('never-have-i-ever-ad', 'Never Have I Ever: After Dark', 'adult', '🙊', 'The naughty edition. Confess everything.', 6, {
    adult: true, popularity: 95,
    rules: ['A naughty "Never have I ever…" appears.', 'Both secretly tap 🙋 I have or 🙅 Never.', 'Answers reveal together.', 'Then… details, please.'],
    opts: [seg('count', 'Questions', [8, 12, 16])],
  }),
  G('would-you-rather-ad', 'Would You Rather: After Dark', 'adult', '🔥', 'Lights on or off? Blindfold or be blindfolded? Choose…', 6, {
    adult: true, popularity: 94,
    rules: ['A steamy "would you rather" appears.', 'Both pick in secret.', 'Answers reveal together — matches score.', 'Talk about it. Or act on it.'],
    opts: [seg('count', 'Questions', [8, 12, 16])],
  }),
  G('most-likely-ad', 'Most Likely To: After Dark', 'adult', '👉', 'Who\'s more likely to make the first move tonight?', 6, {
    adult: true, popularity: 93,
    rules: ['A cheeky "who\'s more likely to…" appears.', 'You both point: me or my partner?', 'Answers reveal together.', 'Loser of each argument gets a kiss. Probably.'],
    opts: [seg('count', 'Questions', [8, 12, 16])],
  }),
];

export const GAME_MAP = Object.fromEntries(GAMES.map((g) => [g.id, g]));
export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
export const LIVE_GAMES = GAMES.filter((g) => g.live);
