// Client renderers for each live game. Adding a game = add a renderer here,
// a rules module on the server, and flip `live: true` in the shared catalog.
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

export const RENDERERS = {
  'tic-tac-toe': ticTacToe,
  'rock-paper-scissors': rockPaperScissors,
  'connect-four': connectFour,
  'would-you-rather': wouldYouRather,
  'truth-or-dare': truthOrDare,
  'who-knows-better': whoKnowsBetter,
  'memory-match': memoryMatch,
  'emoji-riddles': emojiRiddles,
  'word-scramble': wordScramble,
  'reaction-race': reactionRace,
};
