// Truth or Dare decks.
//  romantic — sweet and playful (always on)
//  midnight — "dark romance" mood: intense, deep, mysterious (opt-in, both players)
//  spicy    — flirty 18+ (opt-in, BOTH players must consent; suggestive, not explicit)
//  wild     — 🔥 After Dark 18+ (opt-in, BOTH players; bold and steamy, never graphic)
// Every card assumes two consenting adults; partners can always skip or pass.

import { WILD_TRUTHS, WILD_DARES } from './afterdark.js';

const deck = (pack, kind, list) => list.map((text, i) => ({ id: `${pack}-${kind[0]}${i + 1}`, pack, kind, text }));

const romanticTruths = [
  'What was your very first impression of me?',
  'When did you first realise you liked me?',
  'What\'s your favourite memory of us so far?',
  'What\'s one small thing I do that makes you smile?',
  'Which song reminds you of me?',
  'What\'s a dream date you\'ve never told me about?',
  'What\'s the cutest thing I\'ve ever said to you?',
  'What\'s one thing you\'d love us to try together this year?',
  'What do you miss most about me when we\'re apart?',
  'What\'s your favourite photo of us and why?',
  'What nickname would you secretly love me to call you?',
  'What\'s something about me you bragged about to a friend?',
  'If our love story were a movie, what would the title be?',
  'What\'s the most romantic thing anyone has ever done for you?',
  'What\'s one habit of mine you find adorable?',
  'Where would you take me on a surprise trip?',
  'What\'s a tiny gesture that makes you feel really loved?',
  'What was going through your head on our first date?',
  'What\'s one thing you want to thank me for?',
  'What do you think our life will look like in five years?',
  'What\'s your favourite way to spend a lazy day with me?',
  'What\'s something you\'ve never told me but want to?',
  'What\'s the best compliment I\'ve ever given you?',
  'Which of my outfits is your favourite?',
  'What\'s your love language, honestly?',
  'What made you feel closest to me recently?',
  'What\'s one fear you have about relationships?',
  'If you could relive one day with me, which would it be?',
  'What\'s the silliest thing that made you fall for me?',
  'What do you want our future home to feel like?',
];

const romanticDares = [
  'Send me a voice note saying three things you love about me.',
  'Change your phone wallpaper to a photo of us for 24 hours.',
  'Write me a two-line poem right now in the chat.',
  'Describe our first date in exactly five emojis.',
  'Sing the chorus of a love song for me (voice note or call!).',
  'Plan our next date in under 60 seconds and tell me the details.',
  'Give me a cute new nickname and use it for the rest of the game.',
  'Send me the oldest photo of us you can find.',
  'Do your best impression of me for 15 seconds.',
  'Text me a compliment you\'ve never given me before.',
  'Draw a heart on your hand and send me a picture.',
  'Tell me a cheesy pick-up line with full confidence.',
  'Send three songs that should be on our playlist.',
  'Recreate our first text conversation from memory.',
  'Do a tiny happy dance on camera.',
  'Write the opening line of our love story.',
  'Make me a "coupon" I can redeem for something sweet.',
  'Say "I adore you" in a dramatic movie-trailer voice.',
  'Send a selfie making your best heart-eyes face.',
  'Describe your perfect cuddle position in detail.',
];

const midnightTruths = [
  'What\'s a thought about me you\'ve never said out loud?',
  'When have you felt most vulnerable with me?',
  'What\'s a secret you\'ve kept that you\'d trust only me with?',
  'What\'s the most intense feeling I\'ve ever given you?',
  'What scares you most about how much you care about me?',
  'What\'s something you crave from me but rarely ask for?',
  'If you could read one memory from my mind, which would it be?',
  'What\'s a jealous thought you\'ve had and never admitted?',
  'When did you last miss me so much it hurt?',
  'What part of your past do you hope I\'ll never judge?',
  'What do you think I\'m most afraid of?',
  'What\'s a promise you want to make me, right now?',
  'Describe the moment you knew you couldn\'t walk away from me.',
  'What\'s the darkest mood you\'ve been in, and what pulled you out?',
  'What do you want me to never stop doing?',
  'If we had one last night together, how would you spend it?',
  'What\'s a forbidden thought about us that thrills you?',
  'What part of me do you feel protective over?',
  'What\'s one thing you\'d confess if you knew I\'d never be upset?',
  'What does "forever" with me look like to you?',
];

const midnightDares = [
  'Hold eye contact with me on video for 30 seconds without laughing.',
  'Whisper a secret to me in a voice note.',
  'Write me a midnight confession in one sentence.',
  'Turn the lights low and tell me something you\'ve never told anyone.',
  'Describe me using only three mysterious words.',
  'Send me a song that feels like "us at 2am".',
  'Tell me what you\'d write in a letter meant to be opened in 10 years.',
  'Set a 1-minute timer and tell me everything you admire about me.',
  'Describe the most intense dream you\'ve had about me.',
  'Make a vow to me, starting with "I promise…".',
];

const spicyTruths = [
  'What was the exact moment you first found me irresistible?',
  'What outfit of mine drives you a little crazy?',
  'Where\'s the most adventurous place you\'d want to kiss me?',
  'What\'s your favourite kind of kiss — slow, playful or passionate?',
  'What\'s a flirty thought you had about me today?',
  'What\'s one thing I do that instantly makes you blush?',
  'Describe your perfect romantic night in with me.',
  'What\'s the boldest text you\'ve ever wanted to send me?',
  'Which part of a date with me makes you most nervous in a good way?',
  'What\'s a fantasy date you\'d only tell me about?',
  'What compliment from me would make you melt?',
  'Where do you love being touched most — hand, face, neck or back?',
  'What song sets the mood for you?',
  'What\'s the most attractive thing about my voice?',
  'If you could have me all to yourself for 24 hours, what would we do?',
  'What\'s something I wear that you\'d love to see more often?',
  'Rate our last kiss out of 10 — and explain.',
  'What\'s a cheeky secret you\'ve never confessed?',
  'Which of your senses do I affect the most?',
  'What\'s your idea of the perfect slow evening together?',
];

const spicyDares = [
  'Send me your most flirtatious selfie (keep it classy 😉).',
  'Describe how you\'d greet me at the door after a long trip.',
  'Whisper my name in a voice note like it\'s a secret.',
  'Text me the most flirty emoji combo you can think of.',
  'Tell me, in detail, how you\'d plan a candlelit evening for us.',
  'Give me your best "come here" look on camera.',
  'Describe your favourite kiss we\'ve ever shared.',
  'Write me a steamy (but tasteful) one-line love note.',
  'Do a slow-motion hair flip for me on camera.',
  'Tell me three things you want to do on our next date night.',
  'Choose a song for our next slow dance and send it now.',
  'Say something flirty to me using only movie quotes.',
  'Describe what you\'d wear to make my jaw drop.',
  'Blow me a kiss on camera — make it count.',
  'Tell me the most romantic place you\'d love to wake up next to me.',
];

export const TOD_CARDS = [
  ...deck('romantic', 'truth', romanticTruths), ...deck('romantic', 'dare', romanticDares),
  ...deck('midnight', 'truth', midnightTruths), ...deck('midnight', 'dare', midnightDares),
  ...deck('spicy', 'truth', spicyTruths), ...deck('spicy', 'dare', spicyDares),
  ...deck('wild', 'truth', WILD_TRUTHS), ...deck('wild', 'dare', WILD_DARES),
];

export const TOD_PACKS = {
  romantic: { name: 'Romantic', emoji: '💗', description: 'Sweet, cozy and playful.' },
  midnight: { name: 'Midnight', emoji: '🌑', description: 'Dark-romance mood: deep, intense and mysterious.' },
  spicy: { name: 'Spicy 18+', emoji: '🌶️', description: 'Flirty adults-only cards. Needs both players to opt in.' },
  wild: { name: 'Wild 18+', emoji: '🔥', description: 'After Dark: the boldest cards. Needs both players to opt in.' },
};
