// Content for the Funny Zone. All original writing.

// ---------- Love Libs ----------
// {type} = a blank one of you fills in without seeing the story.
// {P1} / {P2} = the two players' names (filled in by the browser).
export const LIB_TYPES = {
  noun: ['A thing', 'e.g. toaster'],
  nouns: ['Some things (plural)', 'e.g. socks'],
  adj: ['A describing word', 'e.g. sparkly'],
  verb: ['An action', 'e.g. dance'],
  verbing: ['An action ending in -ing', 'e.g. wiggling'],
  animal: ['An animal', 'e.g. llama'],
  animals: ['Some animals (plural)', 'e.g. pigeons'],
  food: ['A food', 'e.g. spaghetti'],
  place: ['A place', 'e.g. the moon'],
  body: ['A body part', 'e.g. elbow'],
  num: ['A number', 'e.g. 42'],
  sound: ['A funny sound', 'e.g. boing'],
  exclaim: ['Something you\'d shout', 'e.g. holy guacamole'],
  clothing: ['Something you wear', 'e.g. sombrero'],
  silly: ['A silly name', 'e.g. Sir Wobbles'],
  feeling: ['A feeling', 'e.g. grumpy'],
};

export const LIBS = [
  { id: 'l1', title: 'Our First Date 💘', text: 'On our very first date, {P1} showed up wearing a {adj} {clothing} and carrying a {noun}. {P2} shouted "{exclaim}!" and immediately tripped over a {animal}. We shared a plate of {adj} {food} while a waiter played the {noun} by {verbing} it loudly. By the end of the night we had laughed {num} times, and {P2} whispered, "You make my {body} go {sound}." It was true love.' },
  { id: 'l2', title: 'How We Met 🌷', text: '{P1} and {P2} met at {place} during the annual {food} festival. {P1} was {verbing} on top of a {adj} {animal} when {P2} yelled "{exclaim}!" They bonded over a shared fear of {nouns} and a deep love of {adj} {food}. Three days later, they adopted {num} {animals} together and named the smallest one {silly}. Romance!' },
  { id: 'l3', title: 'The Big Wedding 💒', text: 'The ceremony took place at {place}. {P1} walked down the aisle riding a {animal} while the band played "{sound} {sound}". {P2}\'s vows were {num} pages long and mostly about {nouns}. The cake was made of {food} and shaped like a giant {body}. Everyone cried {adj} tears, especially the {animal}, and the first dance was just both of you {verbing} for twenty minutes.' },
  { id: 'l4', title: 'Dear Diary 📔', text: 'Dear Diary, today {P2} tried to cook {food} for dinner. It smelled like {adj} {nouns} and made a {sound} noise when I poked it. I said "{exclaim}, this is so {adj}!" and bravely ate {num} bites. Then my {body} started {verbing}. I feel very {feeling}. I think I\'m in love... or slightly poisoned.' },
  { id: 'l5', title: 'Our Superhero Origin 🦸', text: 'One stormy night, {P1} was bitten by a radioactive {animal} while {verbing} at {place}. Now {P1} can shoot {nouns} out of their {body}! Their trusty sidekick, Captain {P2}, wears a {adj} {clothing} and fights crime with a {noun}. Their battle cry? "{exclaim}! Time to {verb}!" Villains everywhere are {feeling}.' },
  { id: 'l6', title: 'Postcard From Vacation 🏝️', text: 'Greetings from {place}! The weather is {adj} and everything smells like {food}. Yesterday {P2} got chased by {num} angry {animals}. {P1} bought a {adj} {clothing} from a man called {silly}. We spend our days {verbing} on the beach and our nights eating {food}. Wish you were here! P.S. Please don\'t ask about the {noun}.' },
  { id: 'l7', title: 'Love Letter From the Future 💌', text: 'My dearest {P2}, it is the year {num}. We live on {place} with our pet {animal}, Sir {silly}. Every morning you make me {adj} {food}, and we {verb} together until our {body}s hurt. Our robot butler shouts "{exclaim}!" every time we hold hands. I still love you more than {nouns}. Forever {feeling}, {P1}.' },
  { id: 'l8', title: 'The Anniversary Disaster 🎂', text: 'For our anniversary, {P1} planned a {adj} picnic at {place}. Sadly, a gang of {animals} stole the {food}, and then it started raining {nouns}. {P2} tried to save the day by {verbing} a {noun}, but slipped into a {adj} puddle. Still, we laughed until our {body}s hurt and agreed it was the best {num} minutes of our lives.' },
  { id: 'l9', title: 'Our New Pet 🐾', text: 'Today {P1} and {P2} adopted a {adj} {animal} named {silly}. It eats {num} bowls of {food} a day and sleeps inside {P2}\'s {clothing}. Its hobbies include {verbing} and stealing {nouns}. When it\'s happy it goes "{sound}!", and when it\'s {feeling} it bites your {body}. We love it more than {noun}.' },
  { id: 'l10', title: 'Couples Cooking Show 👩‍🍳', text: 'Welcome to Cooking with {P1} and {P2}! Today we are making a {adj} {food} pie. First, take {num} cups of {nouns} and stir them with your {body}. Next, add a pinch of {animal} fluff (just kidding... or are we?). Bake at {place} until it goes "{sound}". Serve with a side of {food} and a {adj} smile. {exclaim}!' },
  { id: 'l11', title: 'Breaking News 📺', text: 'BREAKING NEWS: Local couple {P1} and {P2} were spotted {verbing} outside {place} at 3 a.m. Witnesses say {P1} was wearing a {adj} {clothing} and holding {num} {nouns}. When asked why, {P2} simply shouted "{exclaim}!" and ran off with a {animal}. Police describe the situation as "{adj}" and "honestly kind of {feeling}".' },
  { id: 'l12', title: 'Our Fairy Tale 🏰', text: 'Once upon a time, in the kingdom of {place}, there lived a {adj} royal named {P1}. One day a {animal} delivered a letter that smelled like {food}. It was from {P2}, a brave knight famous for {verbing}. To win {P1}\'s heart, {P2} had to defeat {num} {adj} {animals} using only a {noun}. They lived happily ever after (mostly {feeling}).' },
];

// ---------- Who's More Likely To ----------
export const LIKELY = [
  'cry at a cartoon', 'get lost in a supermarket', 'talk to a pet like it\'s a person', 'eat the last slice and blame someone else',
  'fall asleep during a movie', 'trip over absolutely nothing', 'sing loudly in the shower', 'forget why they walked into a room',
  'survive a zombie apocalypse', 'get scared by their own reflection', 'start a dance party in public', 'order dessert first',
  'laugh at their own joke before finishing it', 'accidentally become a meme', 'steal all the blankets at night',
  'say "I\'m not hungry" and then eat your fries', 'send a text to the wrong person', 'lose their phone while holding it',
  'adopt ten cats', 'win a hot-dog eating contest', 'get a weird haircut on a whim', 'snore like a tractor',
  'burn water while cooking', 'be late to their own birthday party', 'become famous', 'binge a whole series in one day',
  'pretend to know the lyrics', 'get hangry', 'scream at a tiny spider', 'buy something useless at 2 a.m.',
  'fall for an obvious prank', 'bring snacks into a fancy restaurant', 'name a houseplant and talk to it', 'cheat at board games',
  'hog the TV remote', 'wave back at someone who wasn\'t waving at them', 'eat cereal for dinner', 'cry when a contestant gets eliminated',
  'get into an argument with a vending machine', 'take 200 selfies to post one', 'start a band with zero talent', 'befriend a pigeon',
  'clap when the plane lands', 'fake laugh at a boss\'s joke', 'set off the smoke alarm making toast', 'leave voice notes longer than 5 minutes',
];

// ---------- Balloon Pop forfeits (the popper does one, just for giggles) ----------
export const FORFEITS = [
  'Send your partner a voice note singing "Happy Birthday" in an opera voice 🎤', 'Talk like a pirate in the chat until the next pop 🏴‍☠️',
  'Do your best chicken impression (on call if you can!) 🐔', 'Compliment your partner in a terrible accent 🎩', 'Describe your day using only emojis 🙃',
  'Make the ugliest face you can and send a selfie 🤪', 'Tell a tiny embarrassing story from your childhood 🙈', 'Type your next chat message with your nose 👃',
  'Do 5 jumping jacks right now 🤸', 'Invent a new nickname for your partner — they decide if it sticks 🏷️', 'Speak in rhymes for the next two messages 📜',
  'Send your partner the 7th photo in your gallery 📸', 'Narrate what you\'re doing like a nature documentary 🦁', 'Do a 10-second victory dance for the winner 💃',
  'Write a 4-line love poem about cheese 🧀', 'Say "I am a majestic potato" with a straight face 🥔',
];

// ---------- Hot Potato ----------
export const POTATO_EMOJI = ['🐸', '🦄', '🍕', '🐙', '🌵', '🍩', '👻', '🦖', '🍌', '🐧', '🎸', '🚀', '🧀', '🐝', '🍉', '🦀', '🐼', '🌈', '🍔', '🐢'];


