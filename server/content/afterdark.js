// 🔥 After Dark — 18+ content for consenting adult couples. Only reachable when
// BOTH players confirm they're 18+ and opt in. Bold and steamy, never graphic;
// every card can be skipped or passed, no questions asked.

export const WILD_TRUTHS = [
  'What\'s the wildest fantasy you\'ve never told me about?',
  'Where\'s the riskiest place you\'d want to make out with me?',
  'What\'s the most daring thing you\'d want to try with me tonight?',
  'Which piece of my clothing would you take off first?',
  'What\'s something you\'ve secretly wanted me to do to you?',
  'What\'s your biggest turn-on — and your biggest turn-off?',
  'Lights on or lights off? Defend your answer.',
  'Have you ever had a dream about me you\'d blush to describe? Describe it anyway.',
  'Which part of my body do you think about the most?',
  'What\'s the boldest thing you\'ve ever done to seduce someone?',
  'What role-play scenario would you secretly love to try with me?',
  'Where would you love to be kissed that I haven\'t kissed yet?',
  'When did you most want me in public — and couldn\'t?',
  'What\'s your favourite memory of us getting completely carried away?',
  'Rate my kissing from 1 to 10. What would make it an 11?',
  'What should I wear — or not wear — on our next date night?',
  'What\'s a text you\'ve wanted to send me but chickened out of?',
  'What do I do that instantly gets your heart racing?',
  'Slow and teasing or fast and wild — what\'s your mood tonight?',
  'What\'s the naughtiest thought you\'ve had about me this week?',
  'If we had a whole hotel room to ourselves tonight, what\'s the first thing you\'d do?',
  'What\'s one thing you\'d love me to whisper in your ear?',
  'What\'s the most attractive thing I\'ve ever done without realising?',
  'Have you ever been turned on at a totally inappropriate moment because of me?',
  'What\'s your secret weakness — neck kisses, whispers, or something else?',
  'What\'s something new you want us to try in the bedroom? Be honest.',
  'Which of my outfits makes you want to skip dinner entirely?',
  'What\'s the most rebellious place you\'ve ever been kissed?',
  'If you could replay one steamy moment of ours, which would it be?',
  'Tell me a fantasy in exactly five words.',
];

export const WILD_DARES = [
  'Give your partner a slow kiss on the neck. Take your time.',
  'Take off one piece of clothing — your partner chooses which.',
  'Give your partner a 1-minute massage on their shoulders and back.',
  'Whisper your boldest compliment in your partner\'s ear.',
  'Sit on your partner\'s lap until your next turn.',
  'Kiss your partner somewhere they don\'t expect.',
  'Give your partner a 30-second lap dance. Commit to it.',
  'Trace a heart on your partner\'s back with one fingertip — slowly.',
  'Blindfold your partner and kiss them three times, wherever you like (above the waist).',
  'Do your sexiest dance move for 20 seconds.',
  'Feed your partner something sweet without using your hands.',
  'Hold an ice cube in your mouth and kiss your partner\'s neck.',
  'Hold eye contact and bite your lip for 30 seconds — no laughing.',
  'Unbutton one button of your partner\'s shirt with your teeth.',
  'Make out for 30 seconds. Set a timer.',
  'Let your partner pick a spot for you to kiss.',
  'Describe, in a whisper, what you want to do after this game.',
  'Swap one item of clothing with your partner for the next round.',
  'Give your partner a slow kiss starting at the wrist and ending at the shoulder.',
  'Tell your partner what you\'re wearing underneath — then prove it.',
  'Let your partner tickle or tease you for 20 seconds — no moving away.',
  'Send your partner the steamiest emoji story you can, right now.',
  'Kiss your partner like it\'s the last scene of a movie.',
  'Give your partner a hickey-free neck kiss for 10 seconds.',
  'Let your partner choose your next dare. No skipping this one.',
  'Recreate your steamiest kiss ever — right now.',
  'Undo your partner\'s hair tie, belt or necklace — slowly.',
  'Breathe softly on your partner\'s neck for 10 seconds. Nothing else.',
  'Act out how you\'d greet your partner if you hadn\'t seen them for a month.',
  'Long-distance? Send a voice note telling them exactly what you\'d do if they were here.',
];

// Fantasy Match: both secretly answer yes / maybe / no. Only mutual matches are revealed.
export const FANTASIES = [
  ['🚿', 'Shower together'], ['🌊', 'Skinny dipping'], ['💃', 'Slow dance in our underwear'], ['🙈', 'Blindfold play'],
  ['🍸', 'Role-play: strangers at a bar'], ['💆', 'Massage with warm oil'], ['🚗', 'Make out in the car'], ['☔', 'Kissing in the rain'],
  ['👙', 'A lingerie surprise'], ['🎶', 'A strip tease'], ['🥃', 'Body shots'], ['♨️', 'Hot tub date'],
  ['🧊', 'Ice cube games'], ['🍓', 'Whipped cream & strawberries'], ['🛏️', 'A whole day in bed'], ['🎙️', 'Steamy voice notes'],
  ['📱', 'Flirty sexting all day'], ['🪞', 'A mirror selfie, just for me'], ['💋', 'Love bites'], ['🏨', 'A spontaneous hotel night'],
  ['⚡', 'A spontaneous quickie'], ['☀️', 'Morning cuddles that turn into more'], ['🪶', 'Feather teasing'], ['🔗', 'Fluffy handcuffs'],
  ['🗣️', 'Dirty talk'], ['🛁', 'Candlelit bath together'], ['🎬', 'Recreate a famous movie kiss'], ['🎉', 'Sneaking off at a party'],
  ['📸', 'A private photo shoot'], ['🃏', 'Strip poker'], ['🍫', 'Chocolate body paint'], ['💼', 'Role-play: boss & assistant'],
  ['🩺', 'Role-play: nurse & patient'], ['🌙', 'Midnight picnic under the stars'], ['🎭', 'Masks & a secret identity night'], ['🌶️', 'You take full control tonight'],
].map(([emoji, text], i) => ({ id: `fz${i + 1}`, emoji, text }));

// Spicy Dice
export const DICE_ACTIONS = ['💋 Kiss', '😮‍💨 Blow softly on', '🤏 Nibble', '✋ Caress', '💆 Massage', '🗣️ Whisper to', '🪶 Tease', '👄 Kiss & nibble'];
export const DICE_PLACES = ['neck', 'ear', 'lips', 'collarbone', 'shoulder', 'lower back', 'inner wrist', 'thigh', 'stomach', 'back of the knee', 'fingertips', 'a spot of their choice 😈'];
export const DICE_TIMES = ['for 5 seconds', 'for 10 seconds', 'for 20 seconds', 'for 30 seconds', 'veeery slowly', 'until they say stop'];

// Strip Spinner slots
export const SPINNER_SLOTS = [
  { id: 'truth', emoji: '🔥', label: 'Wild truth', color: '#FF2E88' },
  { id: 'dare', emoji: '😈', label: 'Wild dare', color: '#9B3DFF' },
  { id: 'kiss', emoji: '💋', label: 'Kiss anywhere (above the waist)', color: '#FF6A3D' },
  { id: 'strip', emoji: '👕', label: 'Lose one piece of clothing', color: '#2EC5FF' },
  { id: 'massage', emoji: '💆', label: '30-second massage', color: '#22D39A' },
  { id: 'dance', emoji: '🎵', label: 'Sexy dance for 20 seconds', color: '#FFC53D' },
  { id: 'choice', emoji: '🔄', label: 'Partner decides your fate', color: '#FF5C7A' },
  { id: 'lucky', emoji: '🍀', label: 'Lucky! Skip this one', color: '#7CD94A' },
];

export const NEVER_AD = [
  'kissed someone within an hour of meeting them', 'sent a risky photo', 'gone skinny dipping', 'been caught making out',
  'gone on a date with nothing under my outfit', 'made out in a car', 'kissed in a lift', 'sent a text I regretted the next morning',
  'had a one-night stand', 'tried role-play', 'bought lingerie for someone', 'left a hickey',
  'lost clothes in a dare', 'played strip poker', 'had a steamy dream about a celebrity', 'had a friends-with-benefits',
  'gone commando all day', 'taken a sexy selfie', 'done a body shot', 'spent a whole day in bed with someone',
  'had a naughty dream about you', 'fantasised about you at work', 'used a dating app just to flirt', 'faked a phone call to escape a bad date',
  'kissed someone just to make someone else jealous', 'been the one to make the first move on you', 'thought about you while showering',
  'watched a steamy scene and imagined us', 'whispered something dirty in public', 'hooked up somewhere we could have been caught',
].map((t, i) => ({ id: `nad${i + 1}`, prompt: `Never have I ever… ${t}.`, options: ['🙋 I have!', '🙅 Never!'] }));

export const WYR_AD = [
  ['Be blindfolded', 'Do the blindfolding'], ['Lights on', 'Lights off'], ['Slow and sensual', 'Fast and wild'], ['Neck kisses', 'Collarbone kisses'],
  ['Be teased all evening', 'Skip straight to dessert'], ['Shower together', 'Bath together'], ['Get a steamy voice note', 'Get a steamy photo'],
  ['A lingerie surprise', 'A strip tease'], ['Morning cuddles', 'A midnight adventure'], ['Make out in the car', 'Make out in a lift'],
  ['Hot tub date', 'Skinny dipping'], ['Massage oil', 'Ice cubes'], ['Whisper dirty compliments', 'Have them whispered to you'],
  ['Be in charge tonight', 'Let your partner take charge'], ['Role-play strangers at a bar', 'Role-play a secret affair'], ['Undress slowly', 'Be undressed slowly'],
  ['Kiss in the rain', 'Kiss under the stars'], ['Give a sexy dance', 'Get a sexy dance'], ['Body shots', 'Strip poker'],
  ['Wake up to kisses', 'Fall asleep to kisses'], ['Flirty texts all day before a date', 'A total surprise at the door'], ['Give a love bite', 'Get a love bite'],
  ['Matching underwear', 'No underwear'], ['A weekend in a hotel', 'A weekend in a cabin'],
].map(([a, b], i) => ({ id: `wad${i + 1}`, prompt: 'Would you rather…', options: [a, b] }));

export const LIKELY_AD = [
  'make the first move tonight', 'get flustered during a steamy movie scene', 'send a risky text at work', 'suggest skinny dipping',
  'start a make-out session in public', 'buy lingerie on impulse', 'lose at strip poker', 'get caught making out',
  'wake the other up for "cuddles"', 'fall asleep right after', 'suggest role-play', 'steal a kiss during a movie',
  'flirt with the waiter by accident', 'plan a naughty surprise', 'keep the lights on', 'suggest showering together',
  'leave a love bite', 'win a kissing contest', 'get handsy under the table', 'say something dirty in public',
  'send the first sexy selfie', 'beg for a massage', 'cancel plans to stay in bed', 'blush when reading this question',
];

// Playful (non-steamy) forfeits, used when the players haven't both opted in to After Dark.
export const FORFEITS = [
  'Send your partner a voice note singing "Happy Birthday" in an opera voice 🎤', 'Talk like a pirate in the chat until the next pop 🏴‍☠️',
  'Do your best chicken impression (on call if you can!) 🐔', 'Compliment your partner in a terrible accent 🎩', 'Describe your day using only emojis 🙃',
  'Make the ugliest face you can and send a selfie 🤪', 'Tell a tiny embarrassing story from your childhood 🙈', 'Type your next chat message with your nose 👃',
  'Do 5 jumping jacks right now 🤸', 'Invent a new nickname for your partner — they decide if it sticks 🏷️', 'Speak in rhymes for the next two messages 📜',
  'Send your partner the 7th photo in your gallery 📸', 'Narrate what you\'re doing like a nature documentary 🦁', 'Do a 10-second victory dance for the winner 💃',
  'Write a 4-line love poem about cheese 🧀', 'Say "I am a majestic potato" with a straight face 🥔',
];

// After every match: a playful forfeit for the loser (wild ones only when both opted in to After Dark).
export const WILD_FORFEITS = [
  'Give the winner a 30-second kiss — winner picks where (above the waist).', 'Lose one piece of clothing. Winner chooses which.',
  'Give the winner a 2-minute massage.', 'Do a 20-second sexy dance for the winner.', 'The winner picks your next dare — no skipping.',
  'Whisper three steamy compliments in the winner\'s ear.', 'Sit on the winner\'s lap for the next game.', 'Send the winner your boldest selfie.',
  'Let the winner blindfold you for one minute.', 'Kiss the winner\'s neck for 10 slow seconds.',
];
export const TOGETHER = ['Victory hug! 🤗', 'Celebrate with a kiss 💋', 'Take a cute selfie together 📸', 'Invent a secret handshake 🤝', 'Say one thing you love about each other 💗'];
export const WILD_TOGETHER = ['Celebrate with a 20-second make-out 🔥', 'Swap one item of clothing 👕', 'Give each other a neck kiss 😘', 'Slow dance — closer than usual 💃', 'Pick a Fantasy Match idea and plan it 😏'];
