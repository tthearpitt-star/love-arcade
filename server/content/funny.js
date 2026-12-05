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
  { id: 'l12', title: 'Our Fairy Tale 🏰', text: 'Once upon a time, in the kingdom of {place}, there lived a {adj} royal named {P1}. One day a {animal} delivered a letter that smelled like {food}. It was from {P2}, a brave knight famous for {verbing}. To win {P1}\'s heart, {P2} had to defeat {num} {adj} {animals} using only a {noun}. They lived {feeling}ly ever after.' },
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

// ---------- Bluff Battle: true facts with a blank ----------
export const BLUFFS = [
  { id: 'b1', q: 'A group of flamingos is called a ___.', a: 'flamboyance' },
  { id: 'b2', q: 'A group of crows is called a ___.', a: 'murder' },
  { id: 'b3', q: 'The dot over a lowercase "i" is called a ___.', a: 'tittle' },
  { id: 'b4', q: 'The plastic tip on the end of a shoelace is called an ___.', a: 'aglet' },
  { id: 'b5', q: 'Wombat poop is shaped like ___.', a: 'cubes', alts: ['cube', 'a cube'] },
  { id: 'b6', q: 'The national animal of Scotland is the ___.', a: 'unicorn' },
  { id: 'b7', q: 'A group of owls is called a ___.', a: 'parliament' },
  { id: 'b8', q: 'An octopus has ___ hearts.', a: 'three', alts: ['3'] },
  { id: 'b9', q: 'Sea otters hold ___ while they sleep so they don\'t drift apart.', a: 'hands', alts: ['each other\'s hands', 'paws'] },
  { id: 'b10', q: 'Botanically speaking, bananas are ___.', a: 'berries', alts: ['a berry', 'berry'] },
  { id: 'b11', q: 'A shrimp\'s heart is located in its ___.', a: 'head' },
  { id: 'b12', q: 'In Switzerland it\'s illegal to own just one ___, because they get lonely.', a: 'guinea pig', alts: ['guinea pigs'] },
  { id: 'b13', q: 'The first thing ever sold on eBay was a broken ___.', a: 'laser pointer' },
  { id: 'b14', q: 'Bubble wrap was originally invented to be ___.', a: 'wallpaper' },
  { id: 'b15', q: 'Honey found in ancient Egyptian tombs was still ___.', a: 'edible', alts: ['eatable', 'good to eat'] },
  { id: 'b16', q: 'In the 1830s, ketchup was sold as a ___.', a: 'medicine' },
  { id: 'b17', q: 'A day on Venus is longer than its ___.', a: 'year' },
  { id: 'b18', q: 'Some of the ashes of the man who designed the Pringles can were buried in a ___.', a: 'pringles can', alts: ['can'] },
  { id: 'b19', q: 'Butterflies taste with their ___.', a: 'feet' },
  { id: 'b20', q: 'Koala fingerprints are so similar to ___ that they could confuse a crime scene.', a: 'humans', alts: ['human', 'people'] },
  { id: 'b21', q: 'Botanically, peanuts aren\'t nuts — they\'re ___.', a: 'legumes', alts: ['legume', 'beans'] },
  { id: 'b22', q: 'The Eiffel Tower can grow over 10 cm taller in ___.', a: 'summer', alts: ['the summer'] },
  { id: 'b23', q: 'An ostrich\'s eye is bigger than its ___.', a: 'brain' },
  { id: 'b24', q: 'The two Ms in "M&M\'s" stand for Mars and ___.', a: 'murrie' },
  { id: 'b25', q: 'In seahorses, it\'s the dads who get ___.', a: 'pregnant' },
  { id: 'b26', q: 'A group of jellyfish is called a ___.', a: 'smack' },
  { id: 'b27', q: 'A "jiffy" is an actual scientific unit of ___.', a: 'time' },
  { id: 'b28', q: 'Cats can\'t taste ___.', a: 'sweetness', alts: ['sweet', 'sweet things', 'sugar'] },
  { id: 'b29', q: 'The smell of freshly cut grass is actually a plant ___ signal.', a: 'distress', alts: ['danger', 'stress'] },
  { id: 'b30', q: 'A baby kangaroo is called a ___.', a: 'joey' },
  { id: 'b31', q: 'Apples float because they\'re about 25% ___.', a: 'air' },
  { id: 'b32', q: 'A group of pugs is called a ___.', a: 'grumble' },
];

// ---------- Write & rate prompts ----------
export const EXCUSES = [
  'You\'re 2 hours late to our date. Your excuse?', 'Why is there a goat in our living room?', 'You ate my leftovers. Explain yourself.',
  'Why did you text me "potato" at 3 a.m.?', 'Why are you wearing my hoodie... again?', 'You forgot our anniversary. Quick — make something up!',
  'Why is the kitchen on fire?', 'Why didn\'t you reply for 6 hours?', 'Why is my phone full of selfies of you?', 'Why do you smell like pancakes?',
  'Why is there glitter EVERYWHERE?', 'Why did you name our plant "Kevin"?', 'Why is the TV remote in the fridge?', 'Why did you buy 40 rubber ducks?',
  'Why are you whispering to the cat?', 'You laughed during a very serious moment. Why?', 'Why is my favourite mug in pieces?', 'Why are you hiding behind the curtain?',
  'Why is your search history just "how to be cool"?', 'Why did you show up to dinner in pyjamas?', 'Why is there a traffic cone in our bathroom?',
  'Why did you eat ALL the cookies?', 'Why are you awake at 4 a.m. eating cereal?', 'Why did you sign us up for a salsa competition?',
];
export const PICKUPS = [
  'Write a pickup line about pizza 🍕', 'Write a pickup line about a potato 🥔', 'Write a pickup line that uses the word "Wi-Fi" 📶',
  'Write a pickup line about dinosaurs 🦖', 'Write a pickup line... as a pirate 🏴‍☠️', 'Write a pickup line about maths ➗', 'Write a pickup line about cheese 🧀',
  'Write a pickup line for a robot 🤖', 'Write a pickup line about the moon 🌙', 'Write a pickup line about socks 🧦', 'Write a pickup line about coffee ☕',
  'Write a pickup line about cats 🐱', 'Write a pickup line that uses the word "spreadsheet" 📊', 'Write a pickup line about bananas 🍌',
  'Write a pickup line about the weather ⛈️', 'Write a pickup line about Monday mornings 😴', 'Write a pickup line about tacos 🌮', 'Write a pickup line about penguins 🐧',
  'Write a pickup line about a toaster 🍞', 'Write a pickup line about homework 📚', 'Write a pickup line about outer space 🚀', 'Write a pickup line about broccoli 🥦',
];
export const CAPTIONS = [
  { scene: '🐧🎩☕', text: 'A penguin in a top hat sipping coffee' }, { scene: '🐶🕶️🛹', text: 'A dog in sunglasses riding a skateboard' },
  { scene: '🐱📦👑', text: 'A cat sitting in a box wearing a crown' }, { scene: '🦖🎂🎈', text: 'A T-rex at a kid\'s birthday party' },
  { scene: '🥔🛋️📺', text: 'A potato binge-watching TV on the couch' }, { scene: '🐸☔🎻', text: 'A frog playing the violin in the rain' },
  { scene: '🐢🏎️💨', text: 'A turtle driving a race car' }, { scene: '🦄🍕🌙', text: 'A unicorn eating pizza on the moon' },
  { scene: '👵🏍️🔥', text: 'A grandma doing a wheelie on a motorbike' }, { scene: '🐝👔💼', text: 'A bee heading to its office job' },
  { scene: '🐙🧶🧣', text: 'An octopus knitting eight scarves' }, { scene: '🍌📞🙈', text: 'A banana on a very awkward phone call' },
  { scene: '🐔🎤🎶', text: 'A chicken singing karaoke' }, { scene: '🐼🧘🍃', text: 'A panda doing yoga' },
  { scene: '🦆🛁🫧', text: 'A duck relaxing in a bubble bath' }, { scene: '🐻🛒🍯', text: 'A bear doing the weekly honey shop' },
  { scene: '🦒🎭🍿', text: 'A giraffe blocking everyone\'s view at the theatre' }, { scene: '👽🍔👀', text: 'An alien seeing a burger for the first time' },
  { scene: '🐑💇✂️', text: 'A sheep at the hair salon' }, { scene: '🐒📸🤳', text: 'A monkey taking a selfie' },
  { scene: '🐌🏁🏆', text: 'A snail winning a race' }, { scene: '🐷💅✨', text: 'A pig at the nail salon' },
  { scene: '🦀💃🕺', text: 'Two crabs at a disco' }, { scene: '🐨☕😵', text: 'A koala who hasn\'t had its morning coffee' },
];
