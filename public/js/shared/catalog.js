// Shared game catalog — imported by both the server (seeds the `games` table
// and validates selections) and the browser (library UI). `live: true` games
// have a full server-authoritative implementation; others are honestly
// labelled "Coming soon" and cannot be launched.

export const CATEGORIES = [
  { id: 'love', name: 'Love Zone', emoji: '❤️', color: '#F7B8D0', tint: '#FDE6EF', blurb: 'Sweet questions and playful dares to learn each other by heart.' },
  { id: 'arcade', name: 'Arcade Zone', emoji: '🎮', color: '#A9D7F5', tint: '#E3F2FC', blurb: 'Quick, competitive classics for friendly rivalry.' },
  { id: 'brain', name: 'Brain Zone', emoji: '🧠', color: '#C9B9F5', tint: '#EEE9FD', blurb: 'Puzzles, riddles and memory battles for big-brain duos.' },
  { id: 'creative', name: 'Creative Zone', emoji: '🎨', color: '#FFE0A8', tint: '#FFF4DE', blurb: 'Draw, imagine and build stories together.' },
  { id: 'mystery', name: 'Mystery Zone', emoji: '🔮', color: '#D7B8F0', tint: '#F4EAFB', blurb: 'Secrets, surprises and sneaky guesses.' },
  { id: 'date', name: 'Date Night Zone', emoji: '🌙', color: '#B9C4F5', tint: '#E9ECFD', blurb: 'Cozy activities for your next virtual date.' },
  { id: 'board', name: 'Board Game Zone', emoji: '🎲', color: '#AEE7D5', tint: '#E3F7F0', blurb: 'Timeless board games, reimagined for two.' },
  { id: 'funny', name: 'Funny Zone', emoji: '🤪', color: '#FFC3A1', tint: '#FFECE0', blurb: 'Silly, chaotic party games — giggles guaranteed.' },
];

const G = (id, name, category, emoji, description, duration, extra = {}) => ({
  id, name, category, emoji, description, duration, players: 2, live: false, featured: false, isNew: false, popularity: 50, ...extra,
});

export const GAMES = [
  // LOVE ZONE
  G('truth-or-dare', 'Truth or Dare', 'love', '💋', 'Take turns choosing truth or dare from romantic, midnight and (opt-in) spicy decks.', 15, {
    live: true, featured: true, popularity: 98,
    rules: ['Players take turns.', 'Pick Truth or Dare, then answer or do it.', 'Your partner confirms when it\'s done to award a heart.', 'Each player has 3 skips.', 'Spicy 18+ cards only appear if BOTH players switch them on.'],
  }),
  G('would-you-rather', 'Would You Rather?', 'love', '🤔', 'Pick between two choices at the same time, then see how in sync you are.', 8, {
    live: true, featured: true, popularity: 95,
    rules: ['10 dilemmas per game.', 'Both players choose secretly.', 'Choices are revealed together.', 'Matching answers raise your sync score.'],
  }),
  G('who-knows-better', 'Who Knows Whom Better?', 'love', '💞', 'One answers about themselves, the other predicts. Then swap!', 10, {
    live: true, featured: true, popularity: 93,
    rules: ['Rounds alternate between "about you" and "about your partner".', 'The subject answers honestly; the partner predicts.', 'Correct predictions score a point.', 'Most points after 10 questions wins.'],
  }),
  G('love-compatibility', 'Love Compatibility Quiz', 'love', '💘', 'Answer the same questions and discover your compatibility score.', 10, { popularity: 80 }),
  G('guess-my-favourite', 'Guess My Favourite', 'love', '🍓', 'Guess your partner\'s favourite foods, films, places and more.', 8, { popularity: 72 }),
  G('complete-my-sentence', 'Complete My Sentence', 'love', '✍️', 'Finish each other\'s sentences — literally.', 8, { popularity: 60 }),
  G('this-or-that', 'This or That', 'love', '⚖️', 'Rapid-fire choices to reveal your quirks.', 5, { popularity: 70 }),
  G('memory-lane', 'Memory Lane Quiz', 'love', '📸', 'Quiz each other on your favourite shared memories.', 10, { popularity: 65 }),

  // ARCADE ZONE
  G('tic-tac-toe', 'Tic Tac Toe', 'arcade', '❌', 'The timeless 3×3 duel. Three in a row wins the round.', 3, {
    live: true, featured: true, popularity: 97,
    rules: ['Players alternate placing X and O.', 'Get three in a row — across, down or diagonally.', 'A full board with no line is a draw.', 'The starting player alternates every rematch.'],
  }),
  G('rock-paper-scissors', 'Rock Paper Scissors', 'arcade', '✊', 'Best of three. Choices stay hidden until you both lock in.', 2, {
    live: true, popularity: 90,
    rules: ['Both players choose at the same time.', 'Choices are hidden until both lock in.', 'Rock beats scissors, scissors beat paper, paper beats rock.', 'First to 2 round wins takes the match.'],
  }),
  G('connect-four', 'Connect Four', 'arcade', '🔴', 'Drop discs and connect four before your partner does.', 6, {
    live: true, featured: true, popularity: 92,
    rules: ['7 columns × 6 rows.', 'Discs fall to the lowest empty slot.', 'Connect four horizontally, vertically or diagonally.', 'A full board is a draw.'],
  }),
  G('reaction-race', 'Reaction Race', 'arcade', '⚡', 'Wait for the signal… then tap faster than your partner!', 3, {
    live: true, popularity: 88,
    rules: ['5 rounds.', 'Wait for the screen to turn green, then tap.', 'Tapping early is a false start and loses the round.', 'Fastest valid tap wins the round.'],
  }),
  G('pong', 'Pong', 'arcade', '🏓', 'Classic paddle battle in real time.', 5, { popularity: 75 }),
  G('whack-a-mole', 'Whack-a-Mole', 'arcade', '🔨', 'Bop the most moles before time runs out.', 3, { popularity: 68 }),
  G('snake-battle', 'Snake Battle', 'arcade', '🐍', 'Two snakes, one arena. Don\'t bump!', 5, { popularity: 66 }),
  G('tap-challenge', 'Tap Challenge', 'arcade', '👆', 'Who can tap the most in ten seconds?', 2, { popularity: 60 }),

  // BRAIN ZONE
  G('memory-match', 'Memory Match', 'brain', '🃏', 'Flip cards on a shared board and find the most pairs.', 6, {
    live: true, featured: true, popularity: 91,
    rules: ['Take turns flipping two cards.', 'A match scores a point and you go again.', 'No match? The cards flip back and it\'s your partner\'s turn.', 'Most pairs when the board is cleared wins.'],
  }),
  G('word-scramble', 'Word Scramble', 'brain', '🔤', 'Unscramble the word first. Hints help, but cost points.', 6, {
    live: true, popularity: 84,
    rules: ['Both players see the same scrambled word.', 'First correct answer wins the round\'s points.', 'Hints reveal letters but cost points.', '6 rounds, 60 seconds each.'],
  }),
  G('emoji-riddles', 'Emoji Riddles', 'brain', '🧩', 'Decode emoji combos into movies, phrases and foods.', 6, {
    live: true, featured: true, popularity: 89,
    rules: ['Both players guess the same emoji riddle.', 'Guesses are hidden until the reveal.', 'Correct answers score 10 points.', 'Timed mode: 30s per riddle and a speed bonus.'],
  }),
  G('number-puzzles', 'Number Puzzles', 'brain', '🔢', 'Race through sequences and quick-math puzzles.', 6, { popularity: 55 }),
  G('guess-the-movie', 'Guess the Movie', 'brain', '🎬', 'Name the film from clues and quotes.', 8, { popularity: 74 }),
  G('picture-quiz', 'Picture Quiz', 'brain', '🖼️', 'What\'s in the zoomed-in picture?', 6, { popularity: 58 }),
  G('spot-the-difference', 'Spot the Difference', 'brain', '🔍', 'Find the differences before your partner.', 6, { popularity: 62 }),
  G('word-association', 'Word Association', 'brain', '🔗', 'Keep the chain going without hesitating.', 5, { popularity: 57 }),

  // CREATIVE ZONE
  G('draw-and-guess', 'Draw and Guess', 'creative', '🖍️', 'One draws, one guesses. Swap and repeat.', 10, { popularity: 86 }),
  G('finish-my-drawing', 'Finish My Drawing', 'creative', '✏️', 'Start a doodle and let your partner finish it.', 8, { popularity: 63 }),
  G('emoji-story', 'Guess the Emoji Story', 'creative', '📖', 'Tell a story in emojis and guess each other\'s tales.', 8, { popularity: 61 }),
  G('build-a-story', 'Build a Story Together', 'creative', '🪄', 'Write a story one sentence at a time.', 10, { popularity: 64 }),
  G('describe-and-draw', 'Describe and Draw', 'creative', '🎨', 'Describe a secret picture while your partner draws it.', 10, { popularity: 59 }),
  G('guess-the-song', 'Guess the Song', 'creative', '🎵', 'Hum, describe or emoji a song and guess it.', 8, { popularity: 67 }),

  // MYSTERY ZONE
  G('mystery-question', 'Mystery Question', 'mystery', '❓', 'Open a random question and answer honestly.', 6, { popularity: 60 }),
  G('guess-my-choice', 'Guess My Choice', 'mystery', '🎯', 'Predict which option your partner secretly picked.', 6, { popularity: 62 }),
  G('secret-word', 'Secret Word', 'mystery', '🤫', 'Get your partner to say the secret word.', 8, { popularity: 58 }),
  G('hidden-object', 'Hidden Object', 'mystery', '🧸', 'Hide and seek inside a cozy illustrated room.', 8, { popularity: 56 }),
  G('mystery-box', 'Mystery Box', 'mystery', '🎁', 'Open boxes for surprises, rewards and challenges.', 5, { popularity: 70 }),
  G('two-truths-and-a-lie', 'Two Truths and a Lie', 'mystery', '🤥', 'Spot the lie among three statements.', 8, { popularity: 76 }),

  // DATE NIGHT ZONE
  G('date-spinner', 'Virtual Date Spinner', 'date', '🎡', 'Spin the wheel for a surprise virtual date idea.', 5, { popularity: 78 }),
  G('dream-date', 'Plan Our Dream Date', 'date', '🌹', 'Design your perfect date together, step by step.', 10, { popularity: 69 }),
  G('conversation-cards', 'Conversation Cards', 'date', '💬', 'Deep, funny and cozy prompts for long talks.', 15, { popularity: 73 }),
  G('dream-vacation', 'Dream Vacation Builder', 'date', '🏝️', 'Build your dream trip and compare picks.', 10, { popularity: 65 }),
  G('daily-couple-challenge', 'Daily Couple Challenge', 'date', '📅', 'A tiny challenge to do together every day.', 3, { popularity: 64 }),
  G('compliment-challenge', 'Compliment Challenge', 'date', '🥰', 'Trade compliments — no repeats allowed!', 5, { popularity: 71 }),

  // BOARD GAME ZONE
  G('chess', 'Chess', 'board', '♟️', 'The classic game of kings and clever queens.', 25, { popularity: 77 }),
  G('checkers', 'Checkers', 'board', '⚫', 'Jump, crown and conquer.', 15, { popularity: 66 }),
  G('ludo', 'Ludo', 'board', '🎲', 'Race your tokens home.', 20, { popularity: 72 }),
  G('dots-and-boxes', 'Dots and Boxes', 'board', '⬜', 'Draw lines, close boxes, claim the board.', 8, { popularity: 63 }),
  G('battleship', 'Battleship', 'board', '🚢', 'Hide your fleet and hunt your partner\'s ships.', 15, { popularity: 75 }),
  G('four-in-a-row', 'Four in a Row', 'board', '🟡', 'A bigger-board twist on connecting four.', 8, { popularity: 60 }),

  // FUNNY ZONE
  G('love-libs', 'Love Libs', 'funny', '📝', 'Fill in silly words blind — then read the ridiculous love story you wrote together.', 8, { isNew: true, featured: true, popularity: 90 }),
  G('most-likely-to', 'Who\'s Most Likely To…', 'funny', '👉', 'Point at who\'s more likely to trip over nothing. Do you agree?', 6, { isNew: true, popularity: 89 }),
  G('balloon-pop', 'Balloon Pop', 'funny', '🎈', 'Take turns pumping the balloon. Whoever pops it does a silly forfeit!', 4, { isNew: true, featured: true, popularity: 88 }),
  G('hot-potato', 'Hot Potato', 'funny', '🥔', 'Tap the right emoji to toss the potato before it explodes!', 3, { isNew: true, popularity: 87 }),
  G('tug-of-war', 'Tug of War', 'funny', '🪢', 'Tap like crazy to pull the rope over your line.', 2, { isNew: true, popularity: 84 }),
  G('bluff-battle', 'Bluff Battle', 'funny', '🎭', 'Weird true facts with a blank. Write a fake answer that fools your partner.', 8, { isNew: true, popularity: 83 }),
  G('silly-excuses', 'Silly Excuses', 'funny', '🙊', '"Why is there a goat in the living room?" Best excuse wins.', 6, { isNew: true, popularity: 82 }),
  G('pickup-lines', 'Cheesy Pickup Lines', 'funny', '🧀', 'Write the cheesiest pickup line about a potato. Rate each other\'s.', 6, { isNew: true, popularity: 81 }),
  G('caption-this', 'Caption This', 'funny', '💬', 'A penguin in a top hat sipping coffee… Write the funniest caption.', 6, { isNew: true, popularity: 80 }),
  G('copycat-zoo', 'Copycat Zoo', 'funny', '🐸', 'Repeat the growing chain of animal noises, then add one. Don\'t forget!', 5, { isNew: true, popularity: 79 }),
];

export const GAME_MAP = Object.fromEntries(GAMES.map((g) => [g.id, g]));
export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
export const LIVE_GAMES = GAMES.filter((g) => g.live);

// ---- Games built on the shared kits: rules + lobby options ----
const seg = (key, label, values, fmt = (v) => String(v)) => ({ key, label, values: values.map((v) => [v, fmt(v)]) });
const KIT_GAMES = {
  'this-or-that': { rules: ['Two options pop up — pick fast (8 seconds!).', 'Both answers reveal together.', 'Matching picks raise your sync score.', 'It auto-advances, so keep your thumbs ready.'], opts: [seg('count', 'Pairs', [10, 14, 20])] },
  'love-compatibility': { rules: ['Answer the same questions about life & love.', 'Answers stay hidden until you both lock in.', 'Matching answers raise your compatibility.', 'Get a compatibility score at the end.'], opts: [seg('count', 'Questions', [6, 10, 15])] },
  'guess-my-favourite': { rules: ['You take turns being the "subject".', 'The subject picks their real favourite.', 'The partner guesses it at the same time.', 'Each correct guess scores a point.'], opts: [seg('perPlayer', 'Questions each', [3, 5, 7])] },
  'guess-my-choice': { rules: ['One player secretly chooses an option.', 'The other predicts which one.', 'Roles swap every question.', 'Correct predictions score a point.'], opts: [seg('perPlayer', 'Questions each', [3, 5, 7])] },
  'complete-my-sentence': { rules: ['The writer finishes a sentence starter their way.', 'The partner guesses how they finished it.', 'The writer judges: Nailed it +2, Close +1.', 'Swap roles every round.'], opts: [seg('perPlayer', 'Rounds each', [2, 3, 4])] },
  'memory-lane': { rules: ['Write a question about a memory you share — and its answer.', 'Your partner answers from memory.', 'You judge: Nailed it +2, Close +1.', 'Swap roles every round.'], opts: [seg('perPlayer', 'Rounds each', [2, 3, 4])] },
  'emoji-story': { rules: ['The storyteller gets a secret scene.', 'They describe it with emojis only — no letters!', 'The partner guesses the scene.', 'The storyteller judges how close it was.'], opts: [seg('perPlayer', 'Rounds each', [2, 3, 4])] },
  'guess-the-song': { rules: ['Pick any song and keep the title secret.', 'Give a clue with emojis or hints — no title words.', 'Your partner guesses the song.', 'You judge the guess (the app spots exact matches).'], opts: [seg('perPlayer', 'Rounds each', [2, 3, 4])] },
  'two-truths-and-a-lie': { rules: ['Write two true facts and one lie.', 'They get shuffled before your partner sees them.', 'Spot the lie to score — or the fibber scores.', 'Swap roles every round.'], opts: [seg('perPlayer', 'Rounds each', [2, 3, 4])] },
  'conversation-cards': { rules: ['Take turns drawing from Deep, Funny, Cozy or Future decks.', 'Answer out loud or type it.', 'Your partner sends a 💗 when they love your answer.', '2 skips each.'], opts: [seg('turns', 'Cards', [8, 12, 16])] },
  'mystery-question': { rules: ['Take turns opening a mystery card.', 'Answer honestly — out loud or typed.', 'Your partner reacts with a 💗.', '2 skips each.'], opts: [seg('turns', 'Cards', [8, 12, 16])] },
  'compliment-challenge': { rules: ['Take turns sending compliments.', 'No repeats — even similar ones are caught!', '25 seconds per turn; running out costs a life.', 'Reach the target together — or outlast your partner.'], opts: [seg('target', 'Compliments each', [4, 6, 8])] },
  'daily-couple-challenge': { rules: ['Three new challenges every day: sweet, fun and bold.', 'Do them together (in person or on video).', 'Both tick a challenge to complete it.', 'One free swap per day.'] },
  'date-spinner': { rules: ['Spin the wheel for a date idea.', 'You both vote 👍 or 👎.', 'Ideas you both love get saved.', 'Find 3 dates you both want to go on!'], opts: [seg('tag', 'Vibe', ['any', 'cozy', 'romantic', 'fun', 'outdoor', 'home', 'virtual'], (v) => (v === 'any' ? 'Any' : v[0].toUpperCase() + v.slice(1)))] },
};
for (const [id, extra] of Object.entries(KIT_GAMES)) Object.assign(GAME_MAP[id], { live: true }, extra);
LIVE_GAMES.splice(0, LIVE_GAMES.length, ...GAMES.filter((g) => g.live));

// ---- Board games (batch 2) ----

for (const [id, extra] of Object.entries({
  chess: { rules: ['Full chess rules: castling, en passant and promotion.', 'Tap a piece to see its legal moves.', 'Checkmate wins. Stalemate, repetition and the 50-move rule are draws.', 'You can offer a draw or resign at any time.'] },
  checkers: { rules: ['Move diagonally forward on dark squares.', 'Captures are mandatory — and multi-jumps continue.', 'Reach the far row to become a 👑 king (moves both ways).', 'Take all your partner\'s pieces or block them to win.'] },
  'dots-and-boxes': { rules: ['Take turns drawing a line between two dots.', 'Close the fourth side of a box to claim it.', 'Claiming a box gives you another turn.', 'Most boxes wins.'], opts: [seg('size', 'Board', [3, 4, 5], (v) => `${v}×${v}`)] },
  battleship: { rules: ['Your fleet of 5 ships is placed for you — shuffle until you like it.', 'Take turns firing at your partner\'s waters.', 'Ships are revealed only when sunk.', 'Sink the whole fleet to win.'] },
  ludo: { rules: ['Roll a 6 to bring a token out of the yard.', 'Race all four tokens around the board and home.', 'Land on your partner to send them back (⭐ squares are safe).', '6s and captures earn an extra roll.'] },
  'four-in-a-row': { rules: ['A bigger 9×7 board for longer, sneakier games.', 'Discs fall to the lowest empty slot.', 'Connect four in any direction to win.', 'A full board is a draw.'] },
})) Object.assign(GAME_MAP[id], { live: true }, extra);
LIVE_GAMES.splice(0, LIVE_GAMES.length, ...GAMES.filter((g) => g.live));

// ---- Brain, Creative & Mystery (batch 3) ----
for (const [id, extra] of Object.entries({
  'guess-the-movie': { rules: ['Clues appear one at a time (every 12 seconds).', 'Guess early for more points — but you only get one guess.', 'Answers reveal together; typos are OK.', 'Faster correct answer earns a +5 bonus.'], opts: [seg('count', 'Movies', [5, 8, 10])] },
  'picture-quiz': { rules: ['A picture starts super zoomed in.', 'It slowly zooms out — guess what it is!', 'Earlier correct guesses score more.', 'One guess each per picture.'], opts: [seg('count', 'Pictures', [5, 8, 10])] },
  'number-puzzles': { rules: ['Solve sequences and quick-math puzzles.', 'Both answer at the same time (30 seconds).', 'Correct = 10 points; fastest correct gets +5.', 'Fresh puzzles are generated every game.'], opts: [seg('count', 'Puzzles', [5, 8, 10])] },
  'hidden-object': { rules: ['Six items are hidden in a busy scene.', 'Race to tap them before your partner.', 'Wrong taps freeze you for a second.', 'Most items found wins.'], opts: [seg('rounds', 'Rounds', [1, 2, 3])] },
  'spot-the-difference': { rules: ['Two pictures, five differences.', 'Tap the differences in the bottom picture.', 'First to tap a difference claims it.', 'Wrong taps freeze you for a second.'], opts: [seg('rounds', 'Rounds', [1, 2, 3])] },
  'word-association': { rules: ['Take turns saying a word linked to the last one.', '10 seconds per turn — no repeats!', 'Running out of time costs a life (3 each).', 'Reach the target chain together to win as a team.'], opts: [seg('target', 'Chain target', [20, 30, 40])] },
  'secret-word': { rules: ['The clue-giver sees a secret word and 3 taboo words.', 'Give clues without saying any of them.', 'Your partner guesses — faster guesses earn more ⭐.', 'Swap roles every round. You score as a team!'], opts: [seg('perPlayer', 'Rounds each', [2, 3, 4])] },
  'mystery-box': { rules: ['Take turns opening one of 12 mystery boxes.', 'Boxes hold points, doubles, swaps, bombs, steals, gifts and challenges.', 'Challenges earn +15 if your partner says you did it.', 'Highest score when all boxes are open wins.'] },
  'build-a-story': { rules: ['Start from a fun story opener.', 'Take turns adding one sentence.', 'Every third line comes with a twist word you must use!', 'Send a 💗 to lines you love.'], opts: [seg('perPlayer', 'Lines each', [4, 6, 8])] },
  'dream-date': { rules: ['Plan your dream date step by step.', 'You both choose secretly at each step.', 'Matches are revealed together.', 'Get your full dream-date plan at the end!'] },
  'dream-vacation': { rules: ['Build your dream trip one choice at a time.', 'You both choose secretly at each step.', 'See where you match (and where you compromise!).', 'Get your full vacation plan at the end.'] },
})) Object.assign(GAME_MAP[id], { live: true }, extra);
LIVE_GAMES.splice(0, LIVE_GAMES.length, ...GAMES.filter((g) => g.live));

// ---- Real-time & drawing (batch 4) ----
for (const [id, extra] of Object.entries({
  pong: { rules: ['Drag to move your paddle — you\'re always at the bottom.', 'The ball speeds up with every hit.', 'Hit it with the paddle\'s edge to angle your shot.', 'First to the target score wins.'], opts: [seg('target', 'Points to win', [3, 5, 7])] },
  'snake-battle': { rules: ['Steer by swiping, arrow keys or the buttons.', 'Eat 🍓 to grow longer.', 'Crash into a wall or any snake and you lose the round.', 'Best of three rounds.'] },
  'whack-a-mole': { rules: ['Moles pop up in 9 holes for 40 seconds.', 'Tap first to claim: 🐹 +1, 🌟 +3.', 'Don\'t tap the 💣 — it costs 2 points!', 'It speeds up as time runs out.'] },
  'tap-challenge': { rules: ['Wait for green, then tap as fast as you can.', 'Each round lasts 7 seconds.', 'Most taps wins the round.', 'Best of three (taps are speed-checked by the server).'] },
  'draw-and-guess': { rules: ['The artist picks one of three words and draws it.', 'Your partner guesses — the drawing appears live.', 'Faster guesses earn more ⭐ for your team.', 'A letter hint appears after 40 seconds.'], opts: [seg('perPlayer', 'Turns each', [1, 2, 3])] },
  'finish-my-drawing': { rules: ['One player starts a secret doodle (35 seconds).', 'The other finishes it — without knowing what it is!', 'Then the prompt is revealed and you both rate it.', 'Build a gallery of masterpieces together.'], opts: [seg('rounds', 'Drawings', [2, 4])] },
  'describe-and-draw': { rules: ['The describer sees a secret picture of shapes.', 'They type instructions; the partner draws live.', 'Compare side by side when you\'re done.', 'The describer awards up to 3 ⭐ for your team.'], opts: [seg('perPlayer', 'Turns each', [1, 2, 3])] },
})) Object.assign(GAME_MAP[id], { live: true }, extra);
LIVE_GAMES.splice(0, LIVE_GAMES.length, ...GAMES.filter((g) => g.live));

// ---- Funny Zone (batch 5) ----
for (const [id, extra] of Object.entries({
  'love-libs': { rules: ['You each get blanks to fill — a thing, an animal, a silly sound…', 'You can\'t see the story while you write!', 'Then the full story is revealed with your words in it.', 'Rate how hard you laughed — fill the giggle meter together.'], opts: [seg('stories', 'Stories', [2, 3, 4])] },
  'most-likely-to': { rules: ['A silly "who\'s most likely to…" pops up.', 'You both secretly point: me or my partner?', 'Answers reveal together — do you agree?', 'See who collects the most votes by the end!'], opts: [seg('count', 'Questions', [8, 12, 16])] },
  'balloon-pop': { rules: ['Take turns pumping the balloon 1, 2 or 3 times.', 'It pops at a secret moment — could be any pump!', 'Whoever pops it loses the round and does a silly forfeit.', 'First to the target wins.'], opts: [seg('target', 'First to', [2, 3, 4])] },
  'hot-potato': { rules: ['The potato has a secret fuse.', 'To toss it, tap the emoji you\'re shown.', 'Wrong tap? You fumble for a second!', 'Holding it when it explodes loses the round.'], opts: [seg('target', 'First to', [2, 3, 5])] },
  'tug-of-war': { rules: ['Wait for GO, then tap as fast as you can.', 'Pull the rope past your line to win the round.', 'If time runs out, whoever\'s side the rope is on wins.', 'Best of three (taps are speed-checked by the server).'] },
  'bluff-battle': { rules: ['A weird TRUE fact appears with a blank.', 'Write a fake answer convincing enough to fool your partner.', 'Then pick: which one is the real answer?', 'Find the truth +2 · fool your partner +1.'], opts: [seg('count', 'Facts', [4, 6, 8])] },
  'silly-excuses': { rules: ['You both get the same silly situation.', 'Write your best excuse (75 seconds).', 'Rate your partner\'s excuse: 😐 1 · 😂 2 · 🤣 3.', 'Most laughs wins!'], opts: [seg('rounds', 'Rounds', [3, 5, 7])] },
  'pickup-lines': { rules: ['You both get the same ridiculous topic.', 'Write the cheesiest pickup line you can.', 'Rate your partner\'s line: 😐 1 · 😂 2 · 🤣 3.', 'Cheesiest total wins the 🧀 crown.'], opts: [seg('rounds', 'Rounds', [3, 5, 7])] },
  'caption-this': { rules: ['A silly scene appears.', 'Write the funniest caption you can.', 'Rate your partner\'s caption: 😐 1 · 😂 2 · 🤣 3.', 'Most laughs wins!'], opts: [seg('rounds', 'Rounds', [3, 5, 7])] },
  'copycat-zoo': { rules: ['Watch the chain of animals (with their noises!).', 'Copy it in the same order, then add one more.', 'Your partner copies the longer chain — and so on.', 'A wrong tap (or too slow) loses the round. Best of three.'], opts: [seg('pads', 'Animals', [4, 6])] },
})) Object.assign(GAME_MAP[id], { live: true }, extra);
LIVE_GAMES.splice(0, LIVE_GAMES.length, ...GAMES.filter((g) => g.live));
