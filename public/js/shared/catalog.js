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
  G('love-compatibility', 'Love Compatibility Quiz', 'love', '💘', 'Answer the same questions and discover your compatibility score.', 10, { isNew: true, popularity: 80 }),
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
  G('draw-and-guess', 'Draw and Guess', 'creative', '🖍️', 'One draws, one guesses. Swap and repeat.', 10, { isNew: true, popularity: 86 }),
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
  G('mystery-box', 'Mystery Box', 'mystery', '🎁', 'Open boxes for surprises, rewards and challenges.', 5, { isNew: true, popularity: 70 }),
  G('two-truths-and-a-lie', 'Two Truths and a Lie', 'mystery', '🤥', 'Spot the lie among three statements.', 8, { popularity: 76 }),

  // DATE NIGHT ZONE
  G('date-spinner', 'Virtual Date Spinner', 'date', '🎡', 'Spin the wheel for a surprise virtual date idea.', 5, { isNew: true, popularity: 78 }),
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
];

export const GAME_MAP = Object.fromEntries(GAMES.map((g) => [g.id, g]));
export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
export const LIVE_GAMES = GAMES.filter((g) => g.live);
