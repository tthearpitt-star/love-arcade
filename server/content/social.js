// Content for the Love, Mystery and Date Night zones (batch 1).
const ids = (prefix, list, map) => list.map((x, i) => ({ id: `${prefix}${i + 1}`, ...map(x) }));

export const THIS_OR_THAT = ids('tt', [
  ['☕ Coffee', '🍵 Tea'], ['🌅 Sunrise', '🌇 Sunset'], ['🐶 Dogs', '🐱 Cats'], ['🏖️ Beach', '🏔️ Mountains'], ['🍕 Pizza', '🍔 Burgers'],
  ['🎬 Movie night', '🎮 Game night'], ['🌙 Night owl', '🐓 Early bird'], ['📚 Books', '📺 Shows'], ['🍫 Chocolate', '🍓 Fruit'], ['🏙️ City', '🌾 Countryside'],
  ['💌 Texts', '📞 Calls'], ['🎧 Podcasts', '🎶 Music'], ['🍦 Ice cream', '🍰 Cake'], ['🌧️ Rain', '☀️ Sunshine'], ['🛋️ Stay in', '🎉 Go out'],
  ['🍳 Breakfast', '🍝 Dinner'], ['✈️ Plane', '🚗 Road trip'], ['🧁 Sweet', '🥨 Salty'], ['🌸 Spring', '🍂 Autumn'], ['🎁 Gifts', '⏰ Quality time'],
  ['🎤 Karaoke', '💃 Dancing'], ['🏕️ Camping', '🏨 Hotel'], ['🍿 Popcorn', '🍬 Candy'], ['📸 Photos', '🎥 Videos'], ['🧩 Puzzles', '🏃 Sports'],
  ['🌶️ Spicy', '🧈 Mild'], ['🛁 Bath', '🚿 Shower'], ['🎄 Winter', '🌞 Summer'], ['🍣 Sushi', '🌮 Tacos'], ['💤 Nap', '🚶 Walk'],
  ['🎨 Art museum', '🦁 Zoo'], ['💍 Big wedding', '🌿 Tiny wedding'], ['🗺️ Plan everything', '🎲 Go with the flow'], ['🧸 Cute', '😎 Cool'], ['🥂 Fancy dinner', '🍜 Street food'],
  ['📝 Handwritten note', '📱 Voice note'], ['🌌 Stargazing', '🌊 Ocean waves'], ['🏡 House', '🏢 Apartment'], ['🎢 Roller coaster', '🎡 Ferris wheel'], ['😂 Funny movie', '😭 Sad movie'],
], ([a, b]) => ({ prompt: 'This or that?', options: [a, b] }));

export const COMPATIBILITY = ids('lc', [
  ['Your ideal weekend together', ['Cozy at home', 'Adventure outside', 'Seeing friends', 'A little of everything']],
  ['How do you handle disagreements?', ['Talk it out right away', 'Cool off first', 'Write it down', 'Hug, then talk']],
  ['Money style', ['Save first', 'Enjoy now', 'Plan a budget', 'Split everything evenly']],
  ['Dream home vibe', ['Cozy cottage', 'Modern city flat', 'Beach house', 'Big family home']],
  ['How often do you want date nights?', ['Every week', 'Twice a month', 'Spontaneously', 'Every day is a date']],
  ['Best way to show love', ['Kind words', 'Thoughtful gifts', 'Time together', 'Hugs & touch']],
  ['Holiday style', ['Relax & recharge', 'Explore everything', 'Food tour', 'Party nights']],
  ['Morning routine', ['Slow & lazy', 'Up and productive', 'Coffee first, talk later', 'Workout first']],
  ['Pets in our future?', ['Definitely a dog', 'Definitely a cat', 'Many pets!', 'No pets']],
  ['Social battery', ['Introvert', 'Extrovert', 'Depends on the day', 'Only with you']],
  ['Ideal anniversary', ['Surprise trip', 'Home-cooked dinner', 'Fancy restaurant', 'Redo our first date']],
  ['When stressed, I need…', ['Space', 'A long hug', 'Distraction', 'Someone to listen']],
  ['Chores split', ['Take turns', 'Everyone has their thing', 'Do it together', 'Hire help one day']],
  ['Phone at dinner?', ['Never', 'Only for photos', 'Sometimes', 'Whatever']],
  ['Celebrating birthdays', ['Big party', 'Quiet & sweet', 'A trip away', 'Surprises!']],
  ['Biggest relationship goal', ['Adventure together', 'Build a home', 'Grow as people', 'Always have fun']],
  ['Movie pick', ['Romcom', 'Thriller', 'Animated', 'Documentary']],
  ['How should we spend a rainy Sunday?', ['Blanket & movies', 'Bake something', 'Board games', 'Dance in the rain']],
  ['Texting during the day', ['Constantly', 'A few sweet texts', 'Just plans', 'Memes only']],
  ['Where should we live someday?', ['Big city', 'Small town', 'By the sea', 'Abroad']],
], ([text, options]) => ({ prompt: text, options }));

export const FAVOURITES = ids('gf', [
  ['Favourite food?', ['Pizza', 'Noodles', 'Biryani', 'Tacos']], ['Favourite season?', ['Spring', 'Summer', 'Monsoon', 'Winter']],
  ['Favourite drink?', ['Coffee', 'Tea', 'Juice', 'Hot chocolate']], ['Favourite film genre?', ['Romance', 'Comedy', 'Horror', 'Action']],
  ['Favourite colour?', ['Pink', 'Blue', 'Green', 'Black']], ['Favourite dessert?', ['Ice cream', 'Cake', 'Cookies', 'Gulab jamun']],
  ['Favourite time of day?', ['Morning', 'Afternoon', 'Evening', 'Midnight']], ['Favourite animal?', ['Dog', 'Cat', 'Panda', 'Bunny']],
  ['Favourite way to travel?', ['Plane', 'Train', 'Car', 'Bike']], ['Favourite weekend activity?', ['Sleeping in', 'Shopping', 'Gaming', 'Going out']],
  ['Favourite snack?', ['Chips', 'Chocolate', 'Fruit', 'Popcorn']], ['Favourite holiday spot?', ['Beach', 'Mountains', 'City', 'Countryside']],
  ['Favourite flower?', ['Rose', 'Sunflower', 'Lily', 'Tulip']], ['Favourite music?', ['Pop', 'Bollywood', 'Lo-fi', 'Rock']],
  ['Favourite app?', ['Instagram', 'YouTube', 'Spotify', 'WhatsApp']], ['Favourite cuisine?', ['Indian', 'Italian', 'Chinese', 'Mexican']],
  ['Favourite superhero?', ['Spider-Man', 'Iron Man', 'Wonder Woman', 'Batman']], ['Favourite weather?', ['Sunny', 'Rainy', 'Snowy', 'Cloudy']],
  ['Favourite breakfast?', ['Pancakes', 'Eggs', 'Paratha', 'Cereal']], ['Favourite game type?', ['Puzzles', 'Racing', 'Board games', 'Party games']],
  ['Favourite fruit?', ['Mango', 'Strawberry', 'Banana', 'Watermelon']], ['Favourite day of the week?', ['Friday', 'Saturday', 'Sunday', 'Monday (really?)']],
  ['Favourite place to relax?', ['Bed', 'Sofa', 'Balcony', 'Café']], ['Favourite gift to receive?', ['Flowers', 'Chocolates', 'A letter', 'An experience']],
], ([text, options]) => ({ text, options }));

export const CHOICES = ids('gc', [
  ['Pick a dream pet', ['🐉 Dragon', '🦄 Unicorn', '🐼 Panda', '🦊 Fox']], ['Pick a superpower', ['🕊️ Flying', '🫥 Invisibility', '🧠 Mind reading', '⏸️ Freeze time']],
  ['Pick a magic door', ['🚪 Paris café', '🚪 Tropical island', '🚪 Snowy cabin', '🚪 Space station']], ['Pick a mystery box', ['🎁 Red box', '🎁 Blue box', '🎁 Gold box', '🎁 Tiny box']],
  ['Pick a midnight snack', ['🍜 Noodles', '🍪 Cookies', '🧀 Cheese toast', '🍦 Ice cream']], ['Pick a date outfit', ['👗 Fancy', '👕 Comfy', '🧥 Cool jacket', '🩳 Beach vibes']],
  ['Pick a time to travel to', ['🦖 Dinosaurs', '🏰 Medieval', '🕺 The 80s', '🚀 Year 3000']], ['Pick a theme song', ['🎻 Classical', '🎸 Rock anthem', '🎹 Lo-fi beats', '🥁 Bollywood dance']],
  ['Pick a cosy drink', ['☕ Latte', '🍫 Hot cocoa', '🍵 Chai', '🧋 Bubble tea']], ['Pick a sky', ['🌅 Sunset', '🌌 Galaxy', '⛈️ Storm', '🌈 Rainbow']],
  ['Pick a hidden talent', ['🎤 Singing', '🧑‍🍳 Cooking', '🎨 Painting', '🕺 Dancing']], ['Pick a lucky number', ['3', '7', '11', '21']],
  ['Pick a fantasy home', ['🏰 Castle', '🌳 Treehouse', '🛶 Houseboat', '☁️ Cloud house']], ['Pick a game prize', ['🏆 Trophy', '💎 Diamond', '🍰 Giant cake', '🎟️ Trip for two']],
  ['Pick a weekend plan', ['🛌 Sleep all day', '🎢 Theme park', '🛍️ Shopping', '🏞️ Hiking']], ['Pick an emoji to describe us', ['🥰', '😂', '🔥', '🫶']],
  ['Pick a flavour', ['🍓 Strawberry', '🍫 Chocolate', '🥭 Mango', '🍋 Lemon']], ['Pick a vacation activity', ['🤿 Snorkelling', '🪂 Paragliding', '🛕 Sightseeing', '💆 Spa day']],
  ['Pick a cartoon life', ['🐻 Teddy bear', '🐧 Penguin', '🐰 Bunny', '🐱 Kitty']], ['Pick a love song mood', ['💃 Upbeat', '🌙 Slow', '😢 Heartbreak', '🤪 Silly']],
], ([text, options]) => ({ text, options }));

export const SENTENCES = ids('cs', [
  'The best thing about us is…', 'My favourite memory of you is…', 'If we won the lottery, we would…', 'You make me laugh when…',
  'Our perfect lazy Sunday looks like…', 'One day I want us to…', 'The first thing I noticed about you was…', 'When I miss you, I…',
  'Our couple superpower is…', 'If our love were a movie, the title would be…', 'I feel safest with you when…', 'The cutest thing you do is…',
  'Our dream holiday would be…', 'You always know how to…', 'If we had a pet, it would be called…', 'My secret wish for us is…',
  'The song that reminds me of us is…', 'If I could relive one day with you, it would be…', 'You are my favourite…', 'Our first argument was about…',
  'In ten years, we will be…', 'The weirdest thing we both love is…', 'Our couple name should be…', 'If we were cartoon characters, we would be…',
], (t) => ({ text: t }));

export const MEMORY_IDEAS = ['Where did we first meet?', 'What did I wear on our first date?', 'What was our first meal together?', 'What was the first movie we watched together?',
  'Who texted first?', 'What was our first trip together?', 'What gift did I give you first?', 'What was the first song we both loved?',
  'Where was our first kiss?', 'What did we laugh about the most last month?', 'What was our first inside joke?', 'Which month did we start dating?'];

export const EMOJI_SCENES = ids('es', [
  'A rainy date at the beach', 'Cooking dinner and burning everything', 'Getting lost on a road trip', 'A surprise birthday party', 'Falling asleep during a movie',
  'Missing the last train home', 'Adopting a puppy together', 'A picnic attacked by ants', 'Dancing in the kitchen at midnight', 'Building a snowman',
  'A haunted house date', 'Proposing at a restaurant', 'Shopping for a sofa', 'Stargazing on a rooftop', 'A coffee shop first date',
  'Running late for a flight', 'Ice skating and falling over', 'Cooking pancakes on Sunday', 'Getting caught in a thunderstorm', 'Winning a teddy bear at the fair',
  'A spa day together', 'Watching fireworks', 'Planting a garden', 'Sharing one umbrella', 'A video call across time zones',
], (t) => ({ text: t }));

export const DECKS = {
  deep: { name: 'Deep', emoji: '🌊', cards: [
    'What is a dream you have never said out loud?', 'When did you feel most proud of yourself?', 'What does home mean to you?', 'What fear would you like to let go of?',
    'What moment changed how you see the world?', 'What do you need more of in your life right now?', 'How do you want to be remembered?', 'What is something you are still healing from?',
    'What makes you feel truly understood?', 'What did your younger self worry about too much?', 'What does a perfect relationship look like to you?', 'What small thing makes you feel loved?',
    'Which value matters most to you?', 'What are you grateful for today?', 'What is a lesson you learned the hard way?', 'What would you do if you knew you could not fail?'] },
  funny: { name: 'Funny', emoji: '😂', cards: [
    'What is the weirdest food combo you secretly love?', 'What would your reality show be called?', 'Which animal would be the rudest if it could talk?', 'What is your most embarrassing autocorrect fail?',
    'If you were a kitchen appliance, which would you be?', 'What is the silliest thing you have cried about?', 'What would your superhero name be?', 'Describe your dance style in three words.',
    'What is a song you know every word to but would never admit?', 'Which fictional character would you date?', 'What is your worst cooking disaster?', 'What would you do with a pet dinosaur?',
    'What is the strangest dream you remember?', 'If you could only eat one colour of food, which?', 'What is your go-to karaoke song?', 'What would your warning label say?'] },
  cozy: { name: 'Cozy', emoji: '🧸', cards: [
    'What is your perfect rainy-day plan?', 'Which smell instantly makes you happy?', 'What is your favourite blanket-and-tea movie?', 'What is your comfort food?',
    'What is the cosiest place you have ever been?', 'Which childhood memory feels warm?', 'What is your ideal slow morning?', 'Which song feels like a hug?',
    'What would our dream reading nook look like?', 'What is the best gift you ever received?', 'What season makes you happiest?', 'What little ritual makes your day better?'] },
  future: { name: 'Future', emoji: '🔭', cards: [
    'Where do you see us in five years?', 'What trip should we take next year?', 'What tradition should we start?', 'What skill should we learn together?',
    'Describe our dream home in three words.', 'What would our perfect anniversary look like?', 'What goal can we chase together?', 'What city would you love to live in with me?',
    'What would we name a boat?', 'What is one thing we should do every year?', 'What adventure is on your bucket list?', 'What should our couple motto be?'] },
};

export const MYSTERY = ids('mq', [
  'What is a secret talent nobody knows about?', 'What is the last thing that made you blush?', 'Which memory of us would you put in a time capsule?', 'What is a rule you secretly break?',
  'What is something you pretend to like?', 'What is your most-used emoji and why?', 'What is the bravest thing you have ever done?', 'What would you do with one invisible day?',
  'Which habit of mine do you secretly copy?', 'What is a question you have always wanted to ask me?', 'What is your guilty-pleasure show?', 'What is one thing that always calms you down?',
  'What was your first impression of me — honestly?', 'What is the last lie you told (a tiny one)?', 'What is your hidden pet peeve?', 'If you could swap lives with anyone for a day, who?',
  'What is something you have never told anyone?', 'Which compliment do you remember forever?', 'What would you name your autobiography?', 'What makes you instantly trust someone?',
  'What are you secretly really good at?', 'What would you do if we switched bodies for a day?', 'Which song do you play on repeat lately?', 'What is your biggest tiny joy?',
], (t) => ({ text: t }));

export const DAILY = {
  sweet: ['Send each other a photo that makes you smile', 'Say three things you appreciate about each other', 'Share your favourite memory from this month', 'Write a two-line love note', 'Share a song that reminds you of each other',
    'Give a compliment you have never said before', 'Tell each other one thing you are proud of them for', 'Plan a tiny surprise for tomorrow', 'Share your favourite photo of you two', 'Say goodnight with a voice note'],
  fun: ['Swap phones and pick each other\'s wallpaper', 'Have a 2-minute dance party (on video if apart)', 'Draw each other in 60 seconds', 'Invent a secret handshake or emoji code', 'Recreate an old photo of yourselves',
    'Speak only in movie quotes for 5 minutes', 'Cook or order the same dish and eat together', 'Make a 5-song playlist together', 'Tell the worst joke you know', 'Do a 30-second impression of each other'],
  bold: ['Plan your next date in full detail', 'Share one dream you have never told anyone', 'Write down three goals for you as a couple', 'Try a food neither of you has eaten', 'Hold eye contact for 60 seconds without laughing',
    'Teach each other something new in 5 minutes', 'Share one thing you would like more of from each other', 'Make a bucket list of 5 places to visit', 'Learn a few words in a new language together', 'Write a promise for the next month'],
};

export const DATE_IDEAS = ids('di', [
  ['🎬', 'Movie marathon with homemade popcorn', 'cozy'], ['🍳', 'Cook a new recipe together (on video if apart)', 'home'], ['🌌', 'Stargazing with a star-map app', 'romantic'], ['🧺', 'Picnic in the park', 'outdoor'],
  ['🎨', 'Paint-and-sip night — paint each other', 'creative'], ['🎮', 'Co-op video game evening', 'home'], ['🗺️', 'Virtual museum tour', 'virtual'], ['☕', 'Find a new café and rate their desserts', 'outdoor'],
  ['📸', 'Photo walk with a theme colour', 'outdoor'], ['🎤', 'Karaoke duet battle', 'fun'], ['🍕', 'Make-your-own pizza contest', 'home'], ['🕯️', 'Candlelit dinner at home', 'romantic'],
  ['🧩', 'Build a puzzle together', 'cozy'], ['🌅', 'Watch the sunrise together', 'romantic'], ['🎳', 'Bowling or mini-golf rematch', 'fun'], ['📚', 'Bookstore date: pick a book for each other', 'outdoor'],
  ['🎧', 'Make playlists for each other and listen together', 'virtual'], ['🍜', 'Street-food crawl', 'outdoor'], ['🛍️', '₹500 thrift challenge: style each other', 'fun'], ['🧘', 'Yoga or stretching session', 'cozy'],
  ['🌱', 'Plant something together', 'home'], ['🎲', 'Board game night', 'cozy'], ['🚲', 'Bike ride to somewhere new', 'outdoor'], ['🍰', 'Bake a cake for no reason', 'home'],
  ['🏛️', 'Visit a place in your city you have never been', 'outdoor'], ['📝', 'Write each other letters to open in a year', 'romantic'], ['🎡', 'Fair or amusement park', 'fun'], ['🌧️', 'Rainy-day blanket fort', 'cozy'],
  ['📞', 'Long video call with the same snacks', 'virtual'], ['💃', 'Learn a dance from a tutorial', 'fun'], ['🏖️', 'Sunset at the beach or lake', 'romantic'], ['🎟️', 'Live music or comedy show', 'fun'],
], ([emoji, text, tag]) => ({ emoji, text, tag }));
