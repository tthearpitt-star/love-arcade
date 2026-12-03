// Content for Brain, Creative & Mystery games (batch 3).
import { randInt, pick, shuffle } from '../util.js';

// Guess the Movie — three clues, revealed one at a time (no quotes, just hints).
export const MOVIES = [
  ['Titanic', ['A giant ship sets sail in 1912', 'A poor artist falls for a rich young woman', 'There is a famous floating door'], []],
  ['Frozen', ['Two royal sisters', 'One of them has icy powers', 'A snowman who loves summer'], []],
  ['The Lion King', ['A young prince runs away from home', 'A meerkat and a warthog teach him to relax', 'Circle of life'], ['Lion King']],
  ['Toy Story', ['A cowboy feels replaced', 'The newcomer thinks he is a real space ranger', 'Toys come alive when nobody watches'], []],
  ['Up', ['A grumpy widower keeps a promise', 'A scout comes along by accident', 'Thousands of balloons lift a house'], []],
  ['Finding Nemo', ['A worried dad crosses the ocean', 'His forgetful friend just keeps swimming', 'His son was taken by a diver'], ['Nemo']],
  ['Harry Potter', ['A boy lives under the stairs', 'He gets a letter delivered by an owl', 'A scar shaped like lightning'], ['Harry Potter and the Philosopher\'s Stone', 'Harry Potter and the Sorcerer\'s Stone']],
  ['Spider-Man', ['A teenager in New York', 'A bite changes everything', 'Great power, great responsibility'], ['Spiderman', 'Spider Man']],
  ['Jurassic Park', ['A theme park on a remote island', 'Scientists use ancient DNA', 'A T-rex escapes in the rain'], ['Jurassic World']],
  ['Shrek', ['An ogre wants his swamp back', 'A talking donkey tags along', 'A princess with a secret at night'], []],
  ['Aladdin', ['A street boy with a monkey', 'A magic lamp', 'Three wishes and a flying carpet'], []],
  ['The Little Mermaid', ['A curious princess under the sea', 'She trades her voice to a sea witch', 'A crab sings about life underwater'], ['Little Mermaid']],
  ['Inside Out', ['Five feelings live in a girl\'s head', 'Her family moves to San Francisco', 'Joy and Sadness get lost'], []],
  ['Coco', ['A boy dreams of making music', 'His family has banned it', 'He visits the Land of the Dead'], []],
  ['Avatar', ['A marine in a wheelchair', 'A glowing alien moon', 'Tall blue people and floating mountains'], []],
  ['Avengers: Endgame', ['Half of everyone has vanished', 'Heroes travel back in time', 'An epic final battle with a purple villain'], ['Endgame', 'Avengers Endgame']],
  ['The Matrix', ['A hacker discovers a hidden truth', 'A choice between a red and a blue pill', 'Dodging bullets in slow motion'], ['Matrix']],
  ['Home Alone', ['A family flies to Paris', 'They forget their youngest son', 'He booby-traps the house for burglars'], []],
  ['Beauty and the Beast', ['A bookish girl in a small village', 'A cursed prince in a castle', 'A rose losing its petals'], []],
  ['Ratatouille', ['A rat who loves to cook', 'A clumsy kitchen worker in Paris', 'Anyone can cook'], []],
  ['Kung Fu Panda', ['An unlikely hero who loves noodles', 'A tortoise master chooses him', 'The Dragon Warrior'], []],
  ['Cars', ['A cocky race car', 'He gets stuck in a tiny desert town', 'Lightning fast'], []],
  ['Zootopia', ['A rabbit becomes a police officer', 'She teams up with a sly fox', 'A city full of animals'], []],
  ['Moana', ['An island girl chosen by the ocean', 'A demigod with tattoos', 'She sails to restore a heart'], []],
  ['Jaws', ['A beach town in summer', 'A police chief afraid of water', 'A huge shark'], []],
  ['Star Wars', ['A farm boy on a desert planet', 'A princess sends a hologram message', 'A dark lord in a black mask'], ['Star Wars: A New Hope', 'A New Hope']],
  ['Pirates of the Caribbean', ['A cursed crew of pirates', 'A blacksmith and a governor\'s daughter', 'A captain with a compass that doesn\'t point north'], ['Pirates of the Caribbean: The Curse of the Black Pearl']],
  ['3 Idiots', ['Three friends at an engineering college', 'One of them questions everything', 'All is well'], ['Three Idiots']],
  ['Dilwale Dulhania Le Jayenge', ['Two young people meet on a Europe trip', 'Her father has arranged her marriage', 'Mustard fields and a train'], ['DDLJ']],
  ['Lagaan', ['A drought-hit village under British rule', 'A bet to cancel the taxes', 'A cricket match'], []],
].map(([title, clues, alt], i) => ({ id: `mv${i + 1}`, stages: clues, answers: [title, ...alt], category: 'Movie' }));

// Picture Quiz — an emoji shown extremely zoomed in, zooming out over time.
export const PICTURES = [
  ['🦒', 'Giraffe'], ['🍉', 'Watermelon'], ['🚲', 'Bicycle', 'Bike'], ['🎸', 'Guitar'], ['🐙', 'Octopus'], ['🌵', 'Cactus'], ['🍍', 'Pineapple'], ['🦩', 'Flamingo'],
  ['🚀', 'Rocket'], ['🍩', 'Doughnut', 'Donut'], ['🐢', 'Turtle', 'Tortoise'], ['🎈', 'Balloon'], ['🌻', 'Sunflower'], ['🧁', 'Cupcake'], ['🦔', 'Hedgehog'], ['🍓', 'Strawberry'],
  ['⏰', 'Alarm clock', 'Clock'], ['🎩', 'Top hat', 'Hat'], ['🦄', 'Unicorn'], ['🐝', 'Bee'], ['🍄', 'Mushroom'], ['🧸', 'Teddy bear', 'Teddy'], ['🦜', 'Parrot'], ['🍔', 'Burger', 'Hamburger'],
  ['🎻', 'Violin'], ['🪁', 'Kite'], ['🐳', 'Whale'], ['🌈', 'Rainbow'], ['🥑', 'Avocado'], ['🦋', 'Butterfly'], ['🍋', 'Lemon'], ['🐧', 'Penguin'], ['🎃', 'Pumpkin'], ['🛸', 'UFO', 'Flying saucer'],
  ['🐌', 'Snail'], ['🍿', 'Popcorn'], ['🦀', 'Crab'], ['🎂', 'Birthday cake', 'Cake'], ['🪐', 'Planet', 'Saturn'], ['🐠', 'Fish', 'Tropical fish'],
].map(([emoji, ...answers], i) => ({ id: `pq${i + 1}`, emoji, answers, category: 'Picture' }));

// Number Puzzles — generated on the server each game.
export function makeNumberPuzzle() {
  const kind = randInt(6);
  if (kind === 0) { const a = randInt(9) + 2, d = randInt(7) + 2; const seq = [0, 1, 2, 3].map((k) => a + k * d); return { prompt: `${seq.join(', ')}, ?`, answer: a + 4 * d, category: 'Sequence' }; }
  if (kind === 1) { const a = randInt(3) + 1, r = randInt(2) + 2; const seq = [0, 1, 2, 3].map((k) => a * r ** k); return { prompt: `${seq.join(', ')}, ?`, answer: a * r ** 4, category: 'Sequence' }; }
  if (kind === 2) { const s = randInt(4) + 1; const seq = [0, 1, 2, 3].map((k) => (s + k) ** 2); return { prompt: `${seq.join(', ')}, ?`, answer: (s + 4) ** 2, category: 'Sequence' }; }
  if (kind === 3) { let x = randInt(3) + 1, y = randInt(3) + 2; const seq = [x, y]; for (let k = 0; k < 3; k++) seq.push(seq.at(-1) + seq.at(-2)); return { prompt: `${seq.join(', ')}, ?`, answer: seq.at(-1) + seq.at(-2), category: 'Sequence' }; }
  if (kind === 4) { const a = randInt(11) + 4, b = randInt(8) + 3, c = randInt(30) + 5; return { prompt: `${a} × ${b} + ${c} = ?`, answer: a * b + c, category: 'Quick math' }; }
  const a = randInt(40) + 20, b = randInt(19) + 6, c = randInt(9) + 2; return { prompt: `(${a} − ${b}) × ${c} = ?`, answer: (a - b) * c, category: 'Quick math' };
}

// Secret Word — the clue-giver can't say the word or its taboo words.
export const SECRET_WORDS = [
  ['Pizza', ['cheese', 'italian', 'slice']], ['Beach', ['sand', 'sea', 'sun']], ['Wedding', ['bride', 'marry', 'ring']], ['Coffee', ['drink', 'caffeine', 'morning']],
  ['Rainbow', ['colours', 'rain', 'sky']], ['Birthday', ['cake', 'party', 'candles']], ['Penguin', ['bird', 'ice', 'black']], ['Movie', ['film', 'cinema', 'watch']],
  ['Kiss', ['lips', 'love', 'mouth']], ['Guitar', ['strings', 'music', 'play']], ['Airport', ['plane', 'fly', 'flight']], ['Chocolate', ['sweet', 'cocoa', 'brown']],
  ['Moon', ['night', 'sky', 'stars']], ['Umbrella', ['rain', 'wet', 'open']], ['Pillow', ['bed', 'sleep', 'head']], ['Ice cream', ['cold', 'cone', 'scoop']],
  ['Dance', ['music', 'move', 'party']], ['Phone', ['call', 'mobile', 'text']], ['Picnic', ['basket', 'park', 'food']], ['Sunset', ['evening', 'sun', 'orange']],
  ['Teddy bear', ['toy', 'soft', 'hug']], ['Snowman', ['snow', 'winter', 'carrot']], ['Fireworks', ['sky', 'bang', 'new year']], ['Honey', ['bee', 'sweet', 'yellow']],
  ['Selfie', ['photo', 'camera', 'phone']], ['Popcorn', ['movie', 'corn', 'butter']], ['Train', ['track', 'station', 'travel']], ['Garden', ['flowers', 'plants', 'grow']],
  ['Pyjamas', ['sleep', 'night', 'clothes']], ['Rose', ['flower', 'red', 'thorn']],
].map(([word, taboo], i) => ({ id: `sw${i + 1}`, word, taboo }));

export const ASSOCIATION_STARTERS = ['Love', 'Ocean', 'Coffee', 'Rain', 'Music', 'Holiday', 'Chocolate', 'Moon', 'Pizza', 'Dog', 'Winter', 'Garden', 'Movie', 'Dance', 'Sunshine', 'Dream', 'Party', 'Book', 'Train', 'Star'];

export const STORY_STARTERS = [
  'Once upon a time, two penguins opened a tiny bakery…', 'On the night of the full moon, our phones started talking…', 'We woke up and the whole city was made of candy…',
  'The old map led us to a door hidden behind the fridge…', 'A tiny dragon knocked on our window asking for directions…', 'Our road trip took a wrong turn into the year 1890…',
  'The cat finally spoke, and it had very strong opinions…', 'We won a mysterious holiday to a planet called Snuggle-9…', 'Every time we laughed, it started snowing indoors…',
  'At the arcade, the claw machine grabbed us instead…', 'We found a remote that could pause the whole world…', 'Our first date was interrupted by a very polite alien…',
];
export const TWIST_WORDS = ['dragon', 'banana', 'secret', 'rocket', 'grandma', 'pirate', 'glitter', 'volcano', 'ninja', 'pancake', 'mermaid', 'thunder', 'robot', 'disco', 'castle', 'umbrella', 'unicorn', 'treasure', 'karaoke', 'jelly'];

// Hidden Object scenes and Spot the Difference item pools.
export const SCENES = {
  'Cozy room': ['🛋️', '🪴', '📚', '🕯️', '🧸', '🖼️', '🛏️', '🪞', '🧦', '☕', '🎧', '🕰️', '🔑', '👓', '🧶', '🎀', '📷', '🪑', '💡', '🍪'],
  Kitchen: ['🍳', '🥄', '🍴', '🧂', '🍞', '🧀', '🥚', '🍯', '🫖', '🥕', '🍅', '🧈', '🍋', '🥛', '🍇', '🔪', '🥣', '🍰', '🧁', '🫙'],
  Garden: ['🌷', '🌻', '🍄', '🐝', '🦋', '🐌', '🐞', '🌳', '🪨', '🌿', '🍓', '🐦', '🪱', '🌼', '🍂', '🪺', '🐿️', '🥕', '🌱', '🦔'],
  Beach: ['🐚', '🦀', '🏖️', '⛱️', '🩴', '🕶️', '🌊', '🐠', '🪸', '🏐', '🍉', '🧴', '🪣', '⭐', '🐬', '🍦', '🛟', '⛵', '🦩', '🌴'],
};

// Mystery Box contents (shuffled into the boxes each game).
export const BOX_CHALLENGES = ['Send your partner a compliment in the chat', 'Do your best evil laugh (voice note!)', 'Tell your partner a 10-second story', 'Name 3 things you love about your partner',
  'Make the cutest face you can on video', 'Share your most-played song right now', 'Describe your partner in 3 emojis', 'Plan a tiny surprise for tomorrow'];
export function makeBoxes(n = 12) {
  const base = [
    { kind: 'points', value: 5 }, { kind: 'points', value: 10 }, { kind: 'points', value: 10 }, { kind: 'points', value: 20 },
    { kind: 'double' }, { kind: 'swap' }, { kind: 'bomb' }, { kind: 'steal', value: 10 }, { kind: 'challenge', value: 15 }, { kind: 'challenge', value: 15 },
    { kind: 'points', value: 15 }, { kind: 'gift', value: 10 },
  ];
  return shuffle(base.slice(0, n)).map((b) => (b.kind === 'challenge' ? { ...b, text: pick(BOX_CHALLENGES) } : b));
}

// Dream Date & Dream Vacation — fixed steps, both choose, then compare.
const steps = (prefix, list) => list.map(([prompt, options], i) => ({ id: `${prefix}${i + 1}`, prompt, options }));
export const DREAM_DATE = steps('dd', [
  ['The vibe', ['🌹 Romantic', '🎢 Adventurous', '🧸 Cozy', '🎉 Playful']], ['Where?', ['🏙️ Rooftop in the city', '🏖️ Beach at sunset', '🌲 Cabin in the woods', '🏠 Our place']],
  ['Dinner', ['🍝 Italian', '🍣 Sushi', '🍛 Home-cooked curry', '🌮 Street food crawl']], ['Activity', ['💃 Dancing', '🎬 Movie', '🌌 Stargazing', '🎨 Painting together']],
  ['Dessert', ['🍫 Chocolate fondue', '🍦 Ice cream walk', '🧁 Baking together', '🍓 Strawberries & cream']], ['Soundtrack', ['🎷 Smooth jazz', '🎸 Indie love songs', '🎵 Bollywood classics', '🎹 Lo-fi beats']],
  ['Dress code', ['👗 Dressed up', '👕 Comfy pyjamas', '🧥 Cool & casual', '🎭 Fun costumes']], ['The perfect ending', ['🎆 Fireworks', '🛁 Bubble bath', '📝 Love letters', '🌅 Watch the sunrise']],
]);
export const DREAM_VACATION = steps('dv', [
  ['Destination type', ['🏝️ Tropical island', '🏔️ Snowy mountains', '🏙️ Big city', '🌾 Quiet countryside']], ['Where in the world?', ['🇯🇵 Japan', '🇮🇹 Italy', '🇲🇻 Maldives', '🇨🇭 Switzerland']],
  ['Where we stay', ['🏨 Luxury hotel', '🏡 Cozy cottage', '⛺ Glamping tent', '🛥️ Houseboat']], ['How we get around', ['🚂 Scenic trains', '🚗 Road trip', '🚲 Bicycles', '🚶 On foot']],
  ['Day plan', ['🤿 Snorkelling', '🏛️ Museums', '🛍️ Markets', '💆 Spa & relax']], ['Food mission', ['🍜 Street food', '🍽️ Fancy tasting menu', '🧑‍🍳 Cooking class', '🥐 Bakery hopping']],
  ['Souvenir', ['📸 A thousand photos', '🧲 Fridge magnets', '🎨 Local art', '💍 Matching jewellery']], ['Travel style', ['📋 Planned to the minute', '🎲 Totally spontaneous', '⚖️ Half and half', '😴 Mostly sleeping in']],
]);
