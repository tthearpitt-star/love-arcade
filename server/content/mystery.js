// Content for the no-typing games. All original writing; the riddles and
// detective puzzles are classic folk puzzles retold in our own words.

// ---------- Whodunit: case files are generated from these ----------
export const CASES = [
  { id: 'manor', emoji: '🏰', title: 'Murder at Moonlight Manor', intro: 'Lord Featherstone collapsed at his own birthday dinner — poisoned! Five guests were at the table. One of them did it.' },
  { id: 'diamond', emoji: '💎', title: 'The Vanishing Diamond', intro: 'The Duchess\'s famous diamond disappeared from the gala in the dark. Five guests were standing near the glass case.' },
  { id: 'cake', emoji: '🎂', title: 'The Anniversary Cake Thief', intro: 'Someone ate the ENTIRE anniversary cake before the party started. Only crumbs remain. Five suspects were in the house.' },
  { id: 'train', emoji: '🚂', title: 'Mystery on the Midnight Train', intro: 'The Great Magnifico was found knocked out cold in his sleeper cabin — and his golden wand is gone. Five passengers had cabins nearby.' },
  { id: 'corgi', emoji: '🐶', title: 'The Case of the Missing Corgi', intro: 'The mayor\'s beloved corgi, Sir Waffles, has been dognapped from the garden party! Five guests slipped away at the time.' },
  { id: 'painting', emoji: '🖼️', title: 'The Museum Heist', intro: 'A priceless painting was swapped for a doodle of a potato. Five people were in the gallery after closing.' },
  { id: 'pasta', emoji: '🍝', title: 'Poison at the Pasta Party', intro: 'The famous food critic fainted after one bite of lasagne — someone spiked it! Five people were in the kitchen.' },
  { id: 'ship', emoji: '🛳️', title: 'Trouble on the Love Boat', intro: 'Captain Cupid was found locked in the freezer with a frozen fish in his hand. He\'s fine — but furious. Five passengers are suspects.' },
];
export const SUSPECTS = [
  ['👩‍🍳', 'Chef Rosa'], ['🧑‍🎨', 'Artist Leo'], ['🤵', 'Butler Grimsby'], ['👩‍🔬', 'Dr. Ivy'], ['🧔', 'Captain Bram'],
  ['💃', 'Madame Lulu'], ['🧛', 'Count Viktor'], ['👵', 'Granny Pearl'], ['🧑‍🌾', 'Gardener Finn'], ['👮‍♀️', 'Officer Dot'],
  ['🎻', 'Maestro Pip'], ['🦹‍♀️', 'Baroness Noir'], ['🧙', 'Professor Plume'], ['👨‍🚀', 'Major Comet'], ['🤠', 'Sheriff Tex'],
  ['🧝‍♀️', 'Lady Willow'], ['🕵️', 'Mr. Shadow'], ['👸', 'Princess Pippa'], ['🤹', 'Juggler Jinx'], ['👨‍⚕️', 'Nurse Nash'],
];
// Each trait has values; clues are written so exactly the culprit fits all of them.
export const TRAITS = {
  drink: { label: 'Drinks', values: [['☕', 'coffee'], ['🍵', 'tea'], ['🧃', 'juice']],
    yes: (v) => `The cup left at the scene still had ${v} in it.`, no: (v) => `The culprit can't stand ${v} — never touches it.` },
  shoes: { label: 'Shoes', values: [['👢', 'boots'], ['👟', 'sneakers'], ['👞', 'loafers']],
    yes: (v) => `Muddy footprints show the culprit was wearing ${v}.`, no: (v) => `The footprints were definitely NOT from ${v}.` },
  wear: { label: 'Wearing', values: [['🎩', 'a top hat'], ['👓', 'glasses'], ['🧣', 'a scarf'], ['💍', 'a ring']],
    yes: (v) => `A witness spotted the culprit wearing ${v}.`, no: (v) => `The culprit was NOT wearing ${v}.` },
  hand: { label: 'Hand', values: [['🫲', 'left-handed'], ['🫱', 'right-handed']],
    yes: (v) => `The ransom note was written by someone ${v}.`, no: (v) => `The handwriting expert says the culprit is not ${v}.` },
  hair: { label: 'Hair', values: [['🔴', 'red'], ['⚫', 'dark'], ['🟡', 'blond'], ['⚪', 'grey']],
    yes: (v) => `A ${v} hair was found on the culprit's chair.`, no: (v) => `The hair found at the scene was not ${v}.` },
};

// ---------- Riddle Rush: classic riddles (first option is right) ----------
export const RIDDLES = [
  ['What has keys but can\'t open a single lock?', 'A piano', 'A map', 'A jail', 'A door'],
  ['What has hands but can\'t clap?', 'A clock', 'A statue', 'A glove', 'A tree'],
  ['What gets wetter the more it dries?', 'A towel', 'A sponge', 'The rain', 'Soap'],
  ['What has an eye but can\'t see?', 'A needle', 'A spoon', 'A button', 'A pencil'],
  ['What can you catch but never throw?', 'A cold', 'A ball', 'A frisbee', 'A stone'],
  ['What goes up but never comes down?', 'Your age', 'A balloon', 'A rocket', 'A kite'],
  ['What has a neck but no head?', 'A bottle', 'A giraffe', 'A snake', 'A lamp'],
  ['The more you take, the more you leave behind. What are they?', 'Footsteps', 'Photos', 'Cookies', 'Breaths'],
  ['What has lots of teeth but can\'t bite?', 'A comb', 'A shark', 'A crocodile', 'A baby'],
  ['What runs but never walks, and has a bed but never sleeps?', 'A river', 'A dog', 'A clock', 'A road'],
  ['What travels around the world while staying in one corner?', 'A stamp', 'A plane', 'A spider', 'A cloud'],
  ['What has to be broken before you can use it?', 'An egg', 'A window', 'A record', 'A lock'],
  ['I\'m tall when I\'m young and short when I\'m old. What am I?', 'A candle', 'A tree', 'A giraffe', 'A building'],
  ['How many months have 28 days?', 'All of them', 'Only February', 'None', 'Two'],
  ['What is full of holes but still holds water?', 'A sponge', 'A net', 'A bucket', 'A cup'],
  ['Which question can you never truthfully answer "yes" to?', '"Are you asleep?"', '"Are you hungry?"', '"Is it raining?"', '"Do you like pizza?"'],
  ['What is always ahead of you but can never be seen?', 'The future', 'Your phone', 'A mirror', 'The sun'],
  ['What can you break without ever touching it?', 'A promise', 'A plate', 'A pencil', 'An egg'],
  ['What goes up and down but never moves?', 'A staircase', 'An elevator', 'A yo-yo', 'A bird'],
  ['Drop me and I crack; smile at me and I smile back. What am I?', 'A mirror', 'An egg', 'A phone', 'A plate'],
  ['What has one head, one foot and four legs?', 'A bed', 'A table', 'A dog', 'A chair'],
  ['What gets bigger the more you take away from it?', 'A hole', 'A pizza', 'A balloon', 'A cake'],
  ['What is full of words but never speaks?', 'A book', 'A parrot', 'A radio', 'A phone'],
  ['What has a thumb and four fingers but isn\'t alive?', 'A glove', 'A hand', 'A fork', 'A crab'],
  ['What belongs to you, but other people use it more than you?', 'Your name', 'Your car', 'Your phone', 'Your money'],
  ['I have branches but no leaves, trunk or fruit. What am I?', 'A bank', 'A tree', 'A flower', 'A cactus'],
  ['What can\'t talk, but answers when you speak to it?', 'An echo', 'A parrot', 'A robot', 'A phone'],
  ['The more of it there is, the less you can see. What is it?', 'Darkness', 'Light', 'Water', 'Money'],
  ['What has a head and a tail but no body?', 'A coin', 'A snake', 'A comet', 'A fish'],
  ['What kind of band never plays any music?', 'A rubber band', 'A rock band', 'A boy band', 'A jazz band'],
  ['Which building has the most stories?', 'A library', 'A skyscraper', 'A hotel', 'A school'],
  ['What is so fragile that just saying its name breaks it?', 'Silence', 'Glass', 'A secret', 'Ice'],
  ['What can fill a whole room but takes up no space?', 'Light', 'Water', 'Furniture', 'Sand'],
  ['What has four legs but can\'t walk?', 'A table', 'A dog', 'A spider', 'A baby'],
  ['What comes once in a minute, twice in a moment, but never in a thousand years?', 'The letter M', 'The letter T', 'A second', 'Noon'],
  ['I shave several times a day, yet my beard stays long. Who am I?', 'A barber', 'A grandpa', 'A wizard', 'A teenager'],
  ['Forward I\'m heavy, backwards I\'m not. What am I?', 'A ton', 'A box', 'A rock', 'A bag'],
  ['What two things can you never eat for breakfast?', 'Lunch and dinner', 'Eggs and toast', 'Pizza and cake', 'Fruit and yogurt'],
  ['Black when you buy it, red when you use it, grey when you throw it away. What is it?', 'Charcoal', 'A pen', 'A tomato', 'A tyre'],
  ['Where does today come before yesterday?', 'In the dictionary', 'In a time machine', 'In your dreams', 'On a calendar'],
].map(([q, ...options], i) => ({ id: `rd${i + 1}`, q, options }));

// ---------- Mystery Riddles: tiny detective puzzles ----------
export const MINI_MYSTERIES = [
  { emoji: '📬', title: 'The Sunday Alibis', story: 'Mr. Hart\'s gold watch vanished on a Sunday morning. The cook says she was making breakfast, the gardener was planting tulips, the maid was collecting the morning post, and the butler was polishing silver.', q: 'Who is lying?', options: ['The maid', 'The cook', 'The gardener', 'The butler'], why: 'There\'s no post delivered on a Sunday — so the maid couldn\'t have been collecting it.' },
  { emoji: '🧊', title: 'The Vanishing Weapon', story: 'A man was stabbed in a room locked from the inside. The police searched everywhere — no weapon. All they found was a small puddle of water by the body.', q: 'What was the weapon?', options: ['An icicle', 'A glass knife', 'A water pistol', 'A sword'], why: 'An icicle — it melted away, leaving only the puddle.' },
  { emoji: '🐠', title: 'Romeo & Juliet', story: 'Romeo and Juliet are found lying still on the floor, surrounded by water and broken glass. The window is open, and the cat looks very guilty.', q: 'Who were Romeo and Juliet?', options: ['Goldfish', 'Actors', 'Statues', 'Houseplants'], why: 'They were goldfish! The cat knocked their bowl off the shelf.' },
  { emoji: '🍹', title: 'The Poisoned Punch', story: 'Two friends drank the same iced punch at a party. One gulped hers down and felt fine. The other sipped slowly for an hour and became very ill.', q: 'Why?', options: ['The poison was in the ice', 'She was allergic to punch', 'Their glasses were different', 'The fast one took an antidote'], why: 'The poison was frozen in the ice cubes — it only escaped as the ice slowly melted.' },
  { emoji: '📅', title: 'The Diary Alibi', story: 'The suspect insists he was home all evening writing in his diary, and proudly shows the entry dated February 30th.', q: 'Why does the detective arrest him?', options: ['February 30th doesn\'t exist', 'The ink was still wet', 'Grown-ups don\'t keep diaries', 'The page was torn'], why: 'There is no February 30th — the diary entry is fake.' },
  { emoji: '☔', title: 'The Dry Shoes', story: 'On a stormy night a guest bursts in, claiming he walked two miles through the rain from the station. His coat is dripping, but his shoes are spotless and bone dry.', q: 'What gives him away?', options: ['His dry shoes — he didn\'t walk', 'His wet coat', 'He had no umbrella', 'He arrived too early'], why: 'Nobody walks two miles through puddles and keeps dry, clean shoes. He came by car.' },
  { emoji: '👯', title: 'The Not-Twins', story: 'Two girls were born on the same day, in the same year, to the same mother — but they are not twins.', q: 'How?', options: ['They\'re two of triplets', 'One was adopted', 'Different time zones', 'One is a robot'], why: 'They are two of a set of triplets!' },
  { emoji: '🏨', title: 'The Bankrupt Driver', story: 'A man pushes his car up to a hotel, then sadly tells the owner he\'s bankrupt.', q: 'What\'s going on?', options: ['He\'s playing Monopoly', 'His car broke down', 'He lost a bet', 'The hotel was too expensive'], why: 'It\'s a board game of Monopoly — his car token landed on a hotel he couldn\'t afford.' },
  { emoji: '🛗', title: 'The Elevator Puzzle', story: 'A man lives on the 10th floor. Every morning he takes the lift all the way down. Coming home, he rides only to the 7th floor and walks up the rest — except on rainy days, when he rides all the way.', q: 'Why?', options: ['He\'s too short to reach the 10 button', 'He wants the exercise', 'The lift is broken above 7', 'His friend lives on 7'], why: 'He\'s short! He can only reach the 7 button — on rainy days he presses 10 with his umbrella.' },
  { emoji: '💦', title: 'The Thankful Customer', story: 'A man rushes into a café and asks for a glass of water. The barista grabs a water pistol and squirts him in the face. The man says "Thank you!" and leaves happy.', q: 'Why?', options: ['He had hiccups — the shock cured them', 'It was a hot day', 'It was a TV prank', 'He needed a shower'], why: 'He had hiccups. The surprise squirt scared them away, so he didn\'t need the water.' },
  { emoji: '🌑', title: 'The Moonlit Witness', story: 'A witness swears she saw the thief\'s face clearly by the light of the full moon at midnight. The detective checks the calendar: that night was a new moon.', q: 'What does this prove?', options: ['The witness is lying', 'The thief wore black', 'The calendar is wrong', 'It was a cloudy night'], why: 'A new moon gives no light at all — she couldn\'t have seen anything by moonlight.' },
  { emoji: '🕯️', title: 'The Candle Alibi', story: 'During the blackout, the suspect says he read by candlelight in his study for three hours. On his desk is a brand-new candle with a white, unburnt wick.', q: 'What does the detective conclude?', options: ['He\'s lying — the candle was never lit', 'He has great eyesight', 'The blackout was short', 'Candles burn very slowly'], why: 'A candle burning for three hours would be shorter with a blackened wick. It was never lit.' },
  { emoji: '🐕', title: 'The Silent Dog', story: 'Jewels were stolen from the mansion at night. The guard dog barks at every stranger — but that night, everyone agrees, it stayed completely silent.', q: 'What does this tell the detective?', options: ['The dog knew the thief', 'The dog was asleep', 'The thief was very quiet', 'The dog was hungry'], why: 'The dog only barks at strangers, so the thief must be someone it knows well.' },
  { emoji: '🧤', title: 'The Gloved Hand', story: 'The museum guard says he chased the thief and grabbed his left hand — and that the thief\'s skin felt warm. But the thief was caught on camera wearing thick winter gloves the whole time.', q: 'What does the detective think?', options: ['The guard is lying', 'The thief has two pairs of hands', 'The camera is broken', 'Gloves can feel warm'], why: 'He couldn\'t have felt the thief\'s skin through thick gloves — the guard\'s story is invented.' },
  { emoji: '🏝️', title: 'The Castaway Letter', story: 'A sailor claims he was shipwrecked on a desert island for a whole year. He shows a letter he says he wrote there, on fresh, crisp white paper, written in ballpoint pen, with today\'s newspaper headline quoted at the top.', q: 'Which detail exposes him?', options: ['Today\'s headline', 'The white paper', 'The ballpoint pen', 'That he wrote a letter'], why: 'Stranded on an island for a year, he couldn\'t know today\'s headline.' },
].map((m, i) => ({ id: `mm${i + 1}`, ...m }));

// ---------- Fact or Fake ----------
export const FACT_OR_FAKE = [
  ['Octopuses have three hearts.', true, 'Two pump blood to the gills, one to the rest of the body.'],
  ['A group of flamingos is called a "flamboyance".', true, 'Fitting for such fabulous birds.'],
  ['Wombat poop comes out shaped like little cubes.', true, 'Their intestines shape it — handy for marking territory.'],
  ['The national animal of Scotland is the unicorn.', true, 'It\'s been a Scottish symbol for centuries.'],
  ['Sea otters hold hands while they sleep.', true, 'So they don\'t drift apart. Couple goals.'],
  ['Botanically, bananas are berries — but strawberries are not.', true, 'Plant science is weird.'],
  ['Honey found in ancient Egyptian tombs was still edible.', true, 'Honey barely ever spoils.'],
  ['Butterflies taste with their feet.', true, 'Their taste sensors are on their feet.'],
  ['A day on Venus is longer than a year on Venus.', true, 'It spins very slowly.'],
  ['The Eiffel Tower gets taller in summer.', true, 'The iron expands in the heat — by over 10 cm.'],
  ['A shrimp\'s heart is in its head.', true, 'Right behind its eyes, more or less.'],
  ['In Switzerland it\'s illegal to own just one guinea pig.', true, 'They\'re social, so they must have a friend.'],
  ['An ostrich\'s eye is bigger than its brain.', true, 'Big eyes, small thoughts.'],
  ['Cats can\'t taste sweetness.', true, 'They lack the sweet taste receptor.'],
  ['Male seahorses are the ones that carry the babies.', true, 'The dads give birth!'],
  ['Peanuts aren\'t actually nuts.', true, 'They\'re legumes, like peas and beans.'],
  ['Goldfish only have a 3-second memory.', false, 'Myth — goldfish can remember things for months.'],
  ['Bulls get angry at the colour red.', false, 'Bulls can\'t really see red — they react to the cape\'s movement.'],
  ['Lightning never strikes the same place twice.', false, 'Tall buildings get struck many times a year.'],
  ['Bats are blind.', false, 'Bats can see — many also use echolocation.'],
  ['You can see the Great Wall of China from space with the naked eye.', false, 'It\'s far too narrow to spot without help.'],
  ['Humans only use 10% of their brains.', false, 'We use pretty much all of it, just not all at once.'],
  ['Ostriches bury their heads in the sand when scared.', false, 'They lie flat on the ground instead.'],
  ['Napoleon was extremely short.', false, 'He was about average height for his time.'],
  ['Cracking your knuckles causes arthritis.', false, 'Studies found no link — it\'s just gas bubbles popping.'],
  ['Dogs can only see in black and white.', false, 'Dogs see colours — mostly blues and yellows.'],
  ['Camels store water in their humps.', false, 'The humps store fat, not water.'],
  ['Swallowed chewing gum stays in your stomach for 7 years.', false, 'It passes through in a few days.'],
  ['If you touch a baby bird, its mother will abandon it.', false, 'Most birds have a poor sense of smell and won\'t notice.'],
  ['Mount Everest is the tallest mountain when measured from base to peak.', false, 'Mauna Kea in Hawaii is taller from its base on the sea floor.'],
  ['Hair and nails keep growing after death.', false, 'The skin shrinks back, which only makes them look longer.'],
  ['Most of your body heat escapes through your head.', false, 'Your head loses heat about as fast as any other uncovered part.'],
].map(([s, fact, why], i) => ({ id: `ff${i + 1}`, q: s, options: ['✅ Fact', '❌ Fake'], answer: fact ? 0 : 1, why }));

// ---------- Never Have I Ever (cute & funny) ----------
export const NEVER = [
  'sung in the shower like a pop star', 'fallen asleep during a movie date', 'laughed so hard I snorted', 'talked to a pet like it\'s a person',
  'eaten dessert before dinner', 'sent a text to the wrong person', 'pretended to love a gift', 'stayed up all night binge-watching a show',
  'tripped in public and pretended it was on purpose', 'cried at a cartoon', 'googled my own name', 'danced alone in my room like nobody\'s watching',
  'eaten food that fell on the floor', 'forgotten someone\'s name seconds after meeting them', 're-gifted a present', 'had a crush on a cartoon character',
  'practised a conversation in the mirror', 'cancelled plans to stay home in pyjamas', 'laughed at completely the wrong moment', 'pretended to know the lyrics',
  'got lost even with GPS on', 'burnt instant noodles', 'sent a voice note by accident', 'dreamt about my partner',
  'checked my partner\'s profile before we started dating', 'written a love letter', 'planned our wedding in my head', 'been jealous of a fictional character',
  'kept a screenshot of our first chat', 'worn my partner\'s clothes', 'eaten a whole pizza by myself', 'fake-laughed at a joke I didn\'t get',
  'waved at someone who wasn\'t waving at me', 'walked into a glass door', 'taken more than 50 selfies for one post', 'called a teacher "Mum" or "Dad"',
  'hidden snacks so I didn\'t have to share', 'stalked my partner\'s old photos at 2 a.m.', 'said "you too" when a waiter said "enjoy your meal"', 'pretended to be asleep to avoid chores',
].map((t, i) => ({ id: `nh${i + 1}`, prompt: `Never have I ever… ${t}.`, options: ['🙋 I have!', '🙅 Never!'] }));

// ---------- Hot Takes: both rate it 1–10 ----------
export const HOT_TAKES = [
  ['🍍', 'Pineapple on pizza'], ['🌧️', 'Rainy days'], ['🌅', 'Waking up early'], ['👻', 'Horror movies'], ['🐱', 'Cats'], ['🐶', 'Dogs'],
  ['🌶️', 'Really spicy food'], ['⛺', 'Camping'], ['🎤', 'Karaoke'], ['🎉', 'Surprise parties'], ['🎙️', 'Long voice notes'], ['🍣', 'Sushi'],
  ['💃', 'Dancing in public'], ['🎲', 'Board game nights'], ['🚿', 'Cold showers'], ['🚗', 'Long road trips'], ['😴', 'Cuddling while sleeping'], ['👕', 'Matching couple outfits'],
  ['🏖️', 'Beach holidays'], ['❄️', 'Snow'], ['☕', 'Coffee'], ['🎬', 'Rom-coms'], ['🎮', 'Video games'], ['🥞', 'Breakfast in bed'],
  ['🏋️', 'Gym dates'], ['🥒', 'Pickles'], ['📺', 'Reality TV'], ['🎢', 'Roller coasters'], ['💌', 'Handwritten letters'], ['🍳', 'Cooking together'],
  ['😩', 'Mondays'], ['🧦', 'Socks with sandals'], ['✈️', 'Spontaneous trips'], ['📱', 'Good-morning texts'], ['🎭', 'Musicals'], ['🍦', 'Ice cream in winter'],
  ['⛈️', 'Thunderstorms'], ['🪟', 'Sleeping with the window open'], ['🛍️', 'Shopping together'], ['🐌', 'Slow, lazy Sundays'],
].map(([emoji, text], i) => ({ id: `ht${i + 1}`, emoji, text }));

// ---------- Love Dice ----------
export const DICE = {
  together: ['Give your partner a big hug', 'Kiss your partner on the cheek', 'Give a 30-second shoulder massage', 'Say three things you love about them', 'Slow dance together',
    'Hold hands and look into their eyes', 'Feed your partner a snack', 'Whisper something sweet in their ear', 'Do your best impression of your partner', 'Give a forehead kiss',
    'Launch a tickle attack', 'Recreate your first photo together'],
  apart: ['Blow your partner a kiss on camera', 'Send a voice note saying "I love you"', 'Say three things you love about them', 'Show your partner the view from your window', 'Do a happy dance',
    'Tell them your favourite memory together', 'Make a heart with your hands on camera', 'Sing one line of "your song"', 'Show them something that reminds you of them',
    'Do your best impression of your partner', 'Compliment their smile', 'Describe your dream date out loud'],
};
export const TWISTS = ['for 10 seconds', 'with your eyes closed', 'in a pirate accent', 'in slow motion', 'while giggling', 'three times', 'in a whisper', 'like a movie star', 'with a straight face', 'in a robot voice', 'like a cartoon villain', 'super dramatically'];

// ---------- Odd One Out: [common, odd] pairs, easiest first ----------
export const ODD_PAIRS = [
  ['🍎', '🍏'], ['❤️', '💙'], ['🐶', '🐱'], ['🌕', '🌑'], ['⭐', '🌟'], ['🌲', '🌳'], ['😀', '😃'], ['🙂', '🙃'], ['🐭', '🐹'], ['🍊', '🍑'],
  ['📕', '📙'], ['🐻', '🐨'], ['😺', '😸'], ['🕐', '🕑'], ['🌕', '🌖'], ['❤️', '🧡'], ['😗', '😙'], ['🌷', '🌹'], ['🐝', '🪲'], ['🍪', '🥠'],
];
