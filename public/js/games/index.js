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
import { pongUI, snakeUI, whackUI, tapUI, drawGuessUI, finishUI, describeUI } from './realtime.js';
import { quizUI, findUI, chainUI, secretWordUI, mysteryBoxUI, storyUI } from './brain.js';
import { chessUI, checkersUI, dotsUI, battleshipUI, ludoUI } from './boards.js';
import { choiceUI, predictUI, authorUI, twoTruthsUI, cardUI, complimentUI, dailyUI, spinnerUI } from './kits.js';
import { loveLibsUI, mostLikelyUI, balloonUI, hotPotatoUI, tugUI, bluffUI, rateUI, copycatUI } from './funny.js';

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
  'this-or-that': choiceUI({ title: 'This or that?' }),
  'love-compatibility': choiceUI(),
  'guess-my-favourite': predictUI({ mine: 'Pick your real favourite', guess: (n) => `Guess ${n}'s favourite` }),
  'guess-my-choice': predictUI({ mine: 'Choose secretly', guess: (n) => `Predict ${n}'s choice` }),
  'complete-my-sentence': authorUI('sentence'),
  'memory-lane': authorUI('memory'),
  'emoji-story': authorUI('emoji'),
  'guess-the-song': authorUI('song'),
  'two-truths-and-a-lie': twoTruthsUI(),
  'conversation-cards': cardUI(),
  'mystery-question': cardUI(),
  'compliment-challenge': complimentUI(),
  'daily-couple-challenge': dailyUI(),
  'date-spinner': spinnerUI(),
  chess: chessUI(),
  checkers: checkersUI(),
  'dots-and-boxes': dotsUI(),
  battleship: battleshipUI(),
  ludo: ludoUI(),
  'four-in-a-row': connectFour,
  'guess-the-movie': quizUI('movie'),
  'picture-quiz': quizUI('picture'),
  'number-puzzles': quizUI('number'),
  'hidden-object': findUI('hidden'),
  'spot-the-difference': findUI('spot'),
  'word-association': chainUI(),
  'secret-word': secretWordUI(),
  'mystery-box': mysteryBoxUI(),
  'build-a-story': storyUI(),
  'dream-date': choiceUI(),
  'dream-vacation': choiceUI(),
  pong: pongUI(),
  'snake-battle': snakeUI(),
  'whack-a-mole': whackUI(),
  'tap-challenge': tapUI(),
  'draw-and-guess': drawGuessUI(),
  'finish-my-drawing': finishUI(),
  'describe-and-draw': describeUI(),
  'love-libs': loveLibsUI(),
  'most-likely-to': mostLikelyUI(),
  'balloon-pop': balloonUI(),
  'hot-potato': hotPotatoUI(),
  'tug-of-war': tugUI(),
  'bluff-battle': bluffUI(),
  'silly-excuses': rateUI('excuse'),
  'pickup-lines': rateUI('pickup'),
  'caption-this': rateUI('caption'),
  'copycat-zoo': copycatUI(),
};
