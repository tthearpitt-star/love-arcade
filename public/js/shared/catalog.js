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
  { id: 'funny', name: 'Funny Zone', emoji: '🤪', color: '#FFC3A1', tint: '#FFECE0', blurb: 'Silly, chaotic party games — giggles guaranteed.' },
  { id: 'adult', name: 'After Dark', emoji: '🔥', color: '#F59AB4', tint: '#FDE4EC', blurb: '18+ only. Steamy games for two — both of you must opt in.', adult: true },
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
  G('this-or-that', 'This or That', 'love', '⚖️', 'Rapid-fire choices to reveal your quirks.', 5, { popularity: 70 }),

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
    rules: ['Both players see the same scrambled word.', 'Tap the letter tiles to spell it — first to solve wins the points.', 'Hints reveal letters but cost points.', '6 rounds, 60 seconds each.'],
  }),
  G('emoji-riddles', 'Emoji Riddles', 'brain', '🧩', 'Decode emoji combos into movies, phrases and foods.', 6, {
    live: true, featured: true, popularity: 89,
    rules: ['Both players see the same emoji riddle.', 'Tap one of four answers — no typing.', 'Picks stay hidden until the reveal. Correct = 10 points.', 'Timed mode: 30s per riddle and a speed bonus.'],
  }),
  G('number-puzzles', 'Number Puzzles', 'brain', '🔢', 'Race through sequences and quick-math puzzles.', 6, { popularity: 55 }),
  G('guess-the-movie', 'Guess the Movie', 'brain', '🎬', 'Name the film from clues and quotes.', 8, { popularity: 74 }),
  G('picture-quiz', 'Picture Quiz', 'brain', '🖼️', 'What\'s in the zoomed-in picture?', 6, { popularity: 58 }),
  G('spot-the-difference', 'Spot the Difference', 'brain', '🔍', 'Find the differences before your partner.', 6, { popularity: 62 }),

  // CREATIVE ZONE
  G('draw-and-guess', 'Draw and Guess', 'creative', '🖍️', 'One draws, one guesses. Swap and repeat.', 10, { popularity: 86 }),
  G('finish-my-drawing', 'Finish My Drawing', 'creative', '✏️', 'Start a doodle and let your partner finish it.', 8, { popularity: 63 }),

  // MYSTERY ZONE
  G('mystery-question', 'Mystery Question', 'mystery', '❓', 'Open a random question and answer honestly.', 6, { popularity: 60 }),
  G('guess-my-choice', 'Guess My Choice', 'mystery', '🎯', 'Predict which option your partner secretly picked.', 6, { popularity: 62 }),
  G('hidden-object', 'Hidden Object', 'mystery', '🧸', 'Hide and seek inside a cozy illustrated room.', 8, { popularity: 56 }),
  G('mystery-box', 'Mystery Box', 'mystery', '🎁', 'Open boxes for surprises, rewards and challenges.', 5, { popularity: 70 }),

  // DATE NIGHT ZONE
  G('date-spinner', 'Virtual Date Spinner', 'date', '🎡', 'Spin the wheel for a surprise virtual date idea.', 5, { popularity: 78 }),
  G('dream-date', 'Plan Our Dream Date', 'date', '🌹', 'Design your perfect date together, step by step.', 10, { popularity: 69 }),
  G('conversation-cards', 'Conversation Cards', 'date', '💬', 'Deep, funny and cozy prompts for long talks.', 15, { popularity: 73 }),
  G('dream-vacation', 'Dream Vacation Builder', 'date', '🏝️', 'Build your dream trip and compare picks.', 10, { popularity: 65 }),
  G('daily-couple-challenge', 'Daily Couple Challenge', 'date', '📅', 'A tiny challenge to do together every day.', 3, { popularity: 64 }),


  // NO-TYPING BATCH (6)
  G('whodunit', 'Whodunit: Murder Mystery', 'mystery', '🔍', 'A crime, five suspects and a trail of clues. Cross them out and accuse the culprit first!', 8, { isNew: true, featured: true, popularity: 96 }),
  G('mystery-riddles', 'Mystery Riddles', 'mystery', '🕵️', 'Tiny detective puzzles: the alibi that can\'t be true, the weapon that vanished…', 6, { isNew: true, popularity: 90 }),
  G('riddle-rush', 'Riddle Rush', 'brain', '🧩', 'Classic brain-teasers against the clock. Tap the answer before your partner!', 5, { isNew: true, popularity: 89 }),
  G('fact-or-fake', 'Fact or Fake?', 'brain', '🤔', 'Do bulls really hate red? Weird facts vs famous myths — tap your verdict.', 4, { isNew: true, popularity: 87 }),
  G('odd-one-out', 'Odd One Out', 'arcade', '👀', 'Spot the one emoji that\'s different — faster than your partner.', 3, { isNew: true, popularity: 86 }),
  G('higher-lower', 'Higher or Lower', 'arcade', '🃏', 'Guess the next card, build your streak… bank it before it all goes wrong!', 5, { isNew: true, popularity: 84 }),
  G('never-have-i-ever', 'Never Have I Ever', 'love', '🙈', 'Tap "I have" or "Never" — then find out each other\'s secrets.', 6, { isNew: true, popularity: 92 }),
  G('hot-takes', 'Hot Takes', 'love', '🌶️', 'Rate pineapple pizza, horror films and Mondays from 1 to 10. How close are you?', 5, { isNew: true, popularity: 85 }),
  G('love-dice', 'Love Dice', 'date', '🎲', 'Roll the dice for a cute dare with a silly twist. Together or long-distance.', 6, { isNew: true, popularity: 83 }),

  // AFTER DARK (18+, both players opt in)
  G('tod-after-dark', 'Truth or Dare: After Dark', 'adult', '😈', 'The wildest truths and boldest dares. 18+, no chickening out… unless you skip.', 10, { isNew: true, adult: true, popularity: 99 }),
  G('fantasy-match', 'Fantasy Match', 'adult', '💞', 'Secretly swipe yes, maybe or no. Only the things you BOTH want get revealed.', 6, { isNew: true, adult: true, popularity: 98 }),
  G('strip-spinner', 'Strip Spinner', 'adult', '🎡', 'Spin the wheel: wild truth, dare, kiss… or lose a piece of clothing.', 8, { isNew: true, adult: true, popularity: 97 }),
  G('spicy-dice', 'Spicy Dice', 'adult', '🎲', 'Roll for an action, a place and a time. Then do it.', 6, { isNew: true, adult: true, popularity: 96 }),
  G('never-have-i-ever-ad', 'Never Have I Ever: After Dark', 'adult', '🙊', 'The naughty edition. Confess everything.', 6, { isNew: true, adult: true, popularity: 95 }),
  G('would-you-rather-ad', 'Would You Rather: After Dark', 'adult', '🔥', 'Lights on or off? Blindfold or be blindfolded? Choose…', 6, { isNew: true, adult: true, popularity: 94 }),
  G('most-likely-ad', 'Most Likely To: After Dark', 'adult', '👉', 'Who\'s more likely to make the first move tonight?', 6, { isNew: true, adult: true, popularity: 93 }),

  // FUNNY ZONE
  G('love-libs', 'Love Libs', 'funny', '📝', 'Fill in silly words blind — then read the ridiculous love story you wrote together.', 8, { featured: true, popularity: 90 }),
  G('most-likely-to', 'Who\'s Most Likely To…', 'funny', '👉', 'Point at who\'s more likely to trip over nothing. Do you agree?', 6, { popularity: 89 }),
  G('balloon-pop', 'Balloon Pop', 'funny', '🎈', 'Take turns pumping the balloon. Whoever pops it does a silly forfeit!', 4, { featured: true, popularity: 88 }),
  G('hot-potato', 'Hot Potato', 'funny', '🥔', 'Tap the right emoji to toss the potato before it explodes!', 3, { popularity: 87 }),
  G('tug-of-war', 'Tug of War', 'funny', '🪢', 'Tap like crazy to pull the rope over your line.', 2, { popularity: 84 }),
  G('copycat-zoo', 'Copycat Zoo', 'funny', '🐸', 'Repeat the growing chain of animal noises, then add one. Don\'t forget!', 5, { popularity: 79 }),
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
  'conversation-cards': { rules: ['Take turns drawing from Deep, Funny, Cozy or Future decks.', 'Say your answer out loud.', 'Your partner sends a 💗 when they love your answer.', '2 skips each.'], opts: [seg('turns', 'Cards', [8, 12, 16])] },
  'mystery-question': { rules: ['Take turns opening a mystery card.', 'Answer honestly — out loud.', 'Your partner reacts with a 💗.', '2 skips each.'], opts: [seg('turns', 'Cards', [8, 12, 16])] },
  'daily-couple-challenge': { rules: ['Three new challenges every day: sweet, fun and bold.', 'Do them together (in person or on video).', 'Both tick a challenge to complete it.', 'One free swap per day.'] },
  'date-spinner': { rules: ['Spin the wheel for a date idea.', 'You both vote 👍 or 👎.', 'Ideas you both love get saved.', 'Find 3 dates you both want to go on!'], opts: [seg('tag', 'Vibe', ['any', 'cozy', 'romantic', 'fun', 'outdoor', 'home', 'virtual'], (v) => (v === 'any' ? 'Any' : v[0].toUpperCase() + v.slice(1)))] },
};
for (const [id, extra] of Object.entries(KIT_GAMES)) Object.assign(GAME_MAP[id], { live: true }, extra);
LIVE_GAMES.splice(0, LIVE_GAMES.length, ...GAMES.filter((g) => g.live));

// ---- Board games (batch 2) ----

for (const [id, extra] of Object.entries({
})) Object.assign(GAME_MAP[id], { live: true }, extra);
LIVE_GAMES.splice(0, LIVE_GAMES.length, ...GAMES.filter((g) => g.live));

// ---- Brain, Creative & Mystery (batch 3) ----
for (const [id, extra] of Object.entries({
  'guess-the-movie': { rules: ['Clues appear one at a time (every 12 seconds).', 'Tap the movie early for more points — one pick each.', 'Answers reveal together.', 'Faster correct answer earns a +5 bonus.'], opts: [seg('count', 'Movies', [5, 8, 10])] },
  'picture-quiz': { rules: ['A picture starts super zoomed in.', 'It slowly zooms out — tap what it is!', 'Earlier correct picks score more.', 'One pick each per picture.'], opts: [seg('count', 'Pictures', [5, 8, 10])] },
  'number-puzzles': { rules: ['Solve sequences and quick-math puzzles.', 'Both tap an answer at the same time (30 seconds).', 'Correct = 10 points; fastest correct gets +5.', 'Fresh puzzles are generated every game.'], opts: [seg('count', 'Puzzles', [5, 8, 10])] },
  'hidden-object': { rules: ['Six items are hidden in a busy scene.', 'Race to tap them before your partner.', 'Wrong taps freeze you for a second.', 'Most items found wins.'], opts: [seg('rounds', 'Rounds', [1, 2, 3])] },
  'spot-the-difference': { rules: ['Two pictures, five differences.', 'Tap the differences in the bottom picture.', 'First to tap a difference claims it.', 'Wrong taps freeze you for a second.'], opts: [seg('rounds', 'Rounds', [1, 2, 3])] },
  'mystery-box': { rules: ['Take turns opening one of 12 mystery boxes.', 'Boxes hold points, doubles, swaps, bombs, steals, gifts and challenges.', 'Challenges earn +15 if your partner says you did it.', 'Highest score when all boxes are open wins.'] },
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
  'draw-and-guess': { rules: ['The artist picks one of three words and draws it.', 'Your partner taps the word they think it is — the drawing appears live.', 'Faster guesses earn more ⭐ for your team.', 'A letter hint appears after 40 seconds.'], opts: [seg('perPlayer', 'Turns each', [1, 2, 3])] },
  'finish-my-drawing': { rules: ['One player starts a secret doodle (35 seconds).', 'The other finishes it — without knowing what it is!', 'Then the prompt is revealed and you both rate it.', 'Build a gallery of masterpieces together.'], opts: [seg('rounds', 'Drawings', [2, 4])] },
})) Object.assign(GAME_MAP[id], { live: true }, extra);
LIVE_GAMES.splice(0, LIVE_GAMES.length, ...GAMES.filter((g) => g.live));

// ---- Funny Zone (batch 5) ----
for (const [id, extra] of Object.entries({
  'love-libs': { rules: ['You each get blanks to fill — a thing, an animal, a silly sound…', 'Tap a silly word for each blank — you can\'t see the story yet!', 'Then the full story is revealed with your words in it.', 'Rate how hard you laughed — fill the giggle meter together.'], opts: [seg('stories', 'Stories', [2, 3, 4])] },
  'most-likely-to': { rules: ['A silly "who\'s most likely to…" pops up.', 'You both secretly point: me or my partner?', 'Answers reveal together — do you agree?', 'See who collects the most votes by the end!'], opts: [seg('count', 'Questions', [8, 12, 16])] },
  'balloon-pop': { rules: ['Take turns pumping the balloon 1, 2 or 3 times.', 'It pops at a secret moment — could be any pump!', 'Whoever pops it loses the round and does a silly forfeit.', 'First to the target wins.'], opts: [seg('target', 'First to', [2, 3, 4])] },
  'hot-potato': { rules: ['The potato has a secret fuse.', 'To toss it, tap the emoji you\'re shown.', 'Wrong tap? You fumble for a second!', 'Holding it when it explodes loses the round.'], opts: [seg('target', 'First to', [2, 3, 5])] },
  'tug-of-war': { rules: ['Wait for GO, then tap as fast as you can.', 'Pull the rope past your line to win the round.', 'If time runs out, whoever\'s side the rope is on wins.', 'Best of three (taps are speed-checked by the server).'] },
  'copycat-zoo': { rules: ['Watch the chain of animals (with their noises!).', 'Copy it in the same order, then add one more.', 'Your partner copies the longer chain — and so on.', 'A wrong tap (or too slow) loses the round. Best of three.'], opts: [seg('pads', 'Animals', [4, 6])] },
})) Object.assign(GAME_MAP[id], { live: true }, extra);
LIVE_GAMES.splice(0, LIVE_GAMES.length, ...GAMES.filter((g) => g.live));

// ---- No-typing batch (6) ----
for (const [id, extra] of Object.entries({
  whodunit: { rules: ['Read the case and meet the five suspects.', 'A new clue appears every 20 seconds (or tap 🔎 for the next one).', 'Tap suspects to cross them out, then accuse the culprit.', 'Fewer clues used = more points. One accusation each!'], opts: [seg('cases', 'Cases', [1, 3, 5])] },
  'mystery-riddles': { rules: ['Read a tiny detective puzzle.', 'Tap the answer you think solves it.', 'Answers reveal together — with the explanation.', 'Correct = 10 points; faster correct +5.'], opts: [seg('count', 'Mysteries', [3, 5, 8])] },
  'riddle-rush': { rules: ['A classic riddle appears.', 'Tap one of four answers within 25 seconds.', 'Correct = 10 points; faster correct +5.', 'Answers reveal together.'], opts: [seg('count', 'Riddles', [5, 8, 12])] },
  'fact-or-fake': { rules: ['A weird statement appears.', 'Tap ✅ Fact or ❌ Fake within 15 seconds.', 'See the real story behind it.', 'Correct = 10 points; faster correct +5.'], opts: [seg('count', 'Statements', [6, 10, 15])] },
  'odd-one-out': { rules: ['A grid of emojis appears — one is different.', 'Tap it first to score!', 'Wrong taps freeze you for a moment.', 'The grid gets bigger and trickier. 10 rounds.'] },
  'higher-lower': { rules: ['Will the next card be higher or lower?', 'Each right guess adds 1 to your pot.', 'Bank 💰 to keep it — a wrong guess loses the pot.', 'First to the target wins. Same card = free pass.'], opts: [seg('target', 'Target', [10, 15, 20])] },
  'never-have-i-ever': { rules: ['A "Never have I ever…" appears.', 'Both secretly tap 🙋 I have or 🙅 Never.', 'Answers reveal together.', 'Laugh, ask questions, confess everything!'], opts: [seg('count', 'Questions', [8, 12, 16])] },
  'hot-takes': { rules: ['Something to rate appears — pineapple pizza, Mondays…', 'You both tap a score from 1 to 10.', 'Same score +3 · 1 apart +2 · 2 apart +1.', 'Find out how in tune you are!'], opts: [seg('count', 'Takes', [6, 10, 14])] },
  'love-dice': { rules: ['Take turns rolling the two love dice.', 'Do what they say — with the silly twist!', 'Your partner taps 💗 when you\'ve done it.', 'One re-roll per turn. Pick "Apart" for long-distance dates.'], opts: [seg('mode', 'Mode', ['together', 'apart'], (v) => (v === 'together' ? '🏠 Together' : '📱 Apart')), seg('turns', 'Rolls', [6, 10, 14])] },
})) Object.assign(GAME_MAP[id], { live: true }, extra);
LIVE_GAMES.splice(0, LIVE_GAMES.length, ...GAMES.filter((g) => g.live));

// ---- After Dark (18+) ----
for (const [id, extra] of Object.entries({
  'tod-after-dark': { rules: ['18+ only — you both confirm your age and opt in first.', 'Take turns picking truth or dare from the wild decks.', 'Your partner taps 💗 when you\'ve done it.', 'Skip anything, any time. Consent first, always.'], opts: [seg('heat', 'Heat', ['spicy', 'wild', 'mix'], (v) => ({ spicy: '🌶️ Spicy', wild: '🔥 Wild', mix: '😈 Both' })[v]), seg('rounds', 'Rounds each', [5, 10, 15])] },
  'fantasy-match': { rules: ['You each get the same steamy ideas, one at a time.', 'Tap 🔥 Yes, 🤔 Maybe or ❌ No — in private.', 'Only things you BOTH said yes or maybe to are revealed.', 'A "no" is never shown. Zero awkwardness.'], opts: [seg('count', 'Ideas', [12, 18, 24])] },
  'strip-spinner': { rules: ['Take turns spinning the wheel.', 'Land on a wild truth, dare, kiss, massage… or lose a piece of clothing.', 'Your partner confirms it\'s done; you can always chicken out 🐔.', 'Most 🔥 by the end wins bragging rights.'], opts: [seg('turns', 'Spins', [6, 10, 14])] },
  'spicy-dice': { rules: ['Take turns rolling three dice: an action, a place and a time.', 'Do what they say to your partner.', 'Your partner taps 🔥 when it\'s done.', 'One re-roll per turn.'], opts: [seg('turns', 'Rolls', [6, 10, 14])] },
  'never-have-i-ever-ad': { rules: ['A naughty "Never have I ever…" appears.', 'Both secretly tap 🙋 I have or 🙅 Never.', 'Answers reveal together.', 'Then… details, please.'], opts: [seg('count', 'Questions', [8, 12, 16])] },
  'would-you-rather-ad': { rules: ['A steamy "would you rather" appears.', 'Both pick in secret.', 'Answers reveal together — matches score.', 'Talk about it. Or act on it.'], opts: [seg('count', 'Questions', [8, 12, 16])] },
  'most-likely-ad': { rules: ['A cheeky "who\'s more likely to…" appears.', 'You both point: me or my partner?', 'Answers reveal together.', 'Loser of each argument gets a kiss. Probably.'], opts: [seg('count', 'Questions', [8, 12, 16])] },
})) Object.assign(GAME_MAP[id], { live: true }, extra);
LIVE_GAMES.splice(0, LIVE_GAMES.length, ...GAMES.filter((g) => g.live));
