// Love, Mystery & Date Night games built on the shared kits (all tap-only).
import { choiceKit, predictKit, cardKit, dailyKit, spinnerKit } from './factories.js';
import { THIS_OR_THAT, COMPATIBILITY, FAVOURITES, CHOICES, DECKS, MYSTERY, DAILY, DATE_IDEAS } from '../content/social.js';

const COMPAT_LABELS = [[90, 'Soulmates 💞'], [70, 'Perfect match 💘'], [50, 'Sweet balance 🌷'], [30, 'Opposites attract 😜'], [0, 'Keep each other curious 🔍']];

export default [
  choiceKit({ id: 'this-or-that', pool: THIS_OR_THAT, count: 14, counts: [10, 14, 20], pickMs: 8000, autoNextMs: 2200, labels: COMPAT_LABELS }),
  choiceKit({ id: 'love-compatibility', pool: COMPATIBILITY, count: 10, counts: [6, 10, 15], labels: COMPAT_LABELS }),
  predictKit({ id: 'guess-my-favourite', pool: FAVOURITES }),
  predictKit({ id: 'guess-my-choice', pool: CHOICES }),
  cardKit({ id: 'conversation-cards', decks: DECKS, turns: 12 }),
  cardKit({ id: 'mystery-question', decks: { mystery: { name: 'Mystery', emoji: '❓', cards: MYSTERY.map((m) => m.text) } }, turns: 10, mystery: true }),
  dailyKit({ id: 'daily-couple-challenge', tiers: DAILY }),
  spinnerKit({ id: 'date-spinner', pool: DATE_IDEAS, tags: ['any', 'cozy', 'romantic', 'fun', 'outdoor', 'home', 'virtual', 'creative'] }),
];
