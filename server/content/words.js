// Word Scramble — words grouped by a category shown as a gentle hint.
const GROUPS = {
  'Love & romance': ['romance', 'sweetheart', 'cuddle', 'darling', 'valentine', 'kisses', 'forever', 'devotion', 'honeymoon', 'soulmate', 'promise', 'together', 'adore', 'blossom', 'serenade'],
  'Date night': ['picnic', 'candles', 'popcorn', 'dessert', 'moonlight', 'stargaze', 'dancing', 'karaoke', 'sunset', 'bouquet', 'chocolate', 'milkshake', 'carnival'],
  'Games & fun': ['arcade', 'controller', 'joystick', 'puzzle', 'trophy', 'champion', 'rematch', 'victory', 'pixel', 'bonus', 'quest', 'riddle', 'marble'],
  'Cute things': ['bunny', 'kitten', 'panda', 'cupcake', 'rainbow', 'sparkle', 'cloud', 'teddy', 'penguin', 'marshmallow', 'unicorn', 'bubble', 'sprinkles'],
  'Travel': ['airport', 'passport', 'island', 'mountain', 'suitcase', 'journey', 'adventure', 'paris', 'beach', 'compass', 'lagoon', 'safari'],
};
export const WORDS = Object.entries(GROUPS).flatMap(([category, list]) => list.map((word) => ({ word, category })));
