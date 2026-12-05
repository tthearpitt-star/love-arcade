// Game registry. To add a game: create a module following the contract in
// ./shared.js, register it here, and mark it `live: true` in the shared catalog.
import ticTacToe from './tic-tac-toe.js';
import rockPaperScissors from './rock-paper-scissors.js';
import connectFour from './connect-four.js';
import wouldYouRather from './would-you-rather.js';
import truthOrDare from './truth-or-dare.js';
import whoKnowsBetter from './who-knows-better.js';
import memoryMatch from './memory-match.js';
import emojiRiddles from './emoji-riddles.js';
import wordScramble from './word-scramble.js';
import reactionRace from './reaction-race.js';
import social from './social.js';
import brain from './brain.js';
import realtime from './realtime.js';
import funny from './funny.js';
import notype from './notype.js';
import afterdark from './afterdark.js';

export const GAMES = Object.fromEntries(
  [ticTacToe, rockPaperScissors, connectFour, wouldYouRather, truthOrDare, whoKnowsBetter, memoryMatch, emojiRiddles, wordScramble, reactionRace, ...social, ...brain, ...realtime, ...funny, ...notype, ...afterdark]
    .map((g) => [g.id, g]),
);

export { GameError } from './shared.js';
export const CONSENT_PACKS = ['midnight', 'spicy', 'wild']; // 18+ / mood decks both players must opt into
