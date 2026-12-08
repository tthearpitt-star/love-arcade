// Game registry. To add a game: create a module following the contract in
// ./shared.js, register it here, and mark it `live: true` in the shared catalog.
import afterdark from './afterdark.js';
import spellDuel from './spell-duel.js';

export const GAMES = Object.fromEntries([...afterdark, spellDuel].map((g) => [g.id, g]));

export { GameError } from './shared.js';
export const CONSENT_PACKS = ['midnight', 'spicy', 'wild']; // 18+ / mood decks both players must opt into
