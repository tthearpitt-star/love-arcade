// Client renderers for each live game: one per game id in the shared catalog.
import truthOrDare from './truth-or-dare.js';
import { fantasyUI, spicyDiceUI, spinnerWheelUI, choiceUI, mostLikelyUI } from './afterdark.js';
import spellDuel from './spell-duel.js';

export const RENDERERS = {
  'spell-duel': spellDuel,
  'tod-after-dark': truthOrDare,
  'fantasy-match': fantasyUI(),
  'spicy-dice': spicyDiceUI(),
  'strip-spinner': spinnerWheelUI(),
  'never-have-i-ever-ad': choiceUI(),
  'would-you-rather-ad': choiceUI(),
  'most-likely-ad': mostLikelyUI(),
};
