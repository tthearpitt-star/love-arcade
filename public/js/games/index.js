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
import { pongUI, snakeUI, whackUI, tapUI, drawGuessUI, finishUI } from './realtime.js';
import { quizUI, findUI, mysteryBoxUI } from './brain.js';
import { choiceUI, predictUI, cardUI, dailyUI, spinnerUI } from './kits.js';
import { loveLibsUI, mostLikelyUI, balloonUI, hotPotatoUI, tugUI, copycatUI } from './funny.js';
import { mcQuizUI, whodunitUI, hotTakesUI, loveDiceUI, oddOneOutUI, higherLowerUI } from './notype.js';
import { fantasyUI, spicyDiceUI, spinnerWheelUI } from './afterdark.js';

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
  'conversation-cards': cardUI(),
  'mystery-question': cardUI(),
  'daily-couple-challenge': dailyUI(),
  'date-spinner': spinnerUI(),
  'guess-the-movie': quizUI('movie'),
  'picture-quiz': quizUI('picture'),
  'number-puzzles': quizUI('number'),
  'hidden-object': findUI('hidden'),
  'spot-the-difference': findUI('spot'),
  'mystery-box': mysteryBoxUI(),
  'dream-date': choiceUI(),
  'dream-vacation': choiceUI(),
  pong: pongUI(),
  'snake-battle': snakeUI(),
  'whack-a-mole': whackUI(),
  'tap-challenge': tapUI(),
  'draw-and-guess': drawGuessUI(),
  'finish-my-drawing': finishUI(),
  'love-libs': loveLibsUI(),
  'most-likely-to': mostLikelyUI(),
  'balloon-pop': balloonUI(),
  'hot-potato': hotPotatoUI(),
  'tug-of-war': tugUI(),
  'copycat-zoo': copycatUI(),
  whodunit: whodunitUI(),
  'mystery-riddles': mcQuizUI('mystery'),
  'riddle-rush': mcQuizUI('riddle'),
  'fact-or-fake': mcQuizUI('fact'),
  'never-have-i-ever': choiceUI(),
  'hot-takes': hotTakesUI(),
  'love-dice': loveDiceUI(),
  'odd-one-out': oddOneOutUI(),
  'higher-lower': higherLowerUI(),
  'tod-after-dark': truthOrDare,
  'fantasy-match': fantasyUI(),
  'spicy-dice': spicyDiceUI(),
  'strip-spinner': spinnerWheelUI(),
  'never-have-i-ever-ad': choiceUI(),
  'would-you-rather-ad': choiceUI(),
  'most-likely-ad': mostLikelyUI(),
};
