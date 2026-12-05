// Avatars, cosmetics and progression constants shared by server and client.
// Cosmetics are purely visual — there is nothing to buy that affects gameplay.

export const ANIMALS = {
  bunny: '🐰', bear: '🐻', cat: '🐱', panda: '🐼', fox: '🦊', frog: '🐸',
  penguin: '🐧', unicorn: '🦄', koala: '🐨', tiger: '🐯', puppy: '🐶', hamster: '🐹',
};

export const AVATAR_COLORS = {
  pink: '#F7B8D0', lavender: '#C9B9F5', mint: '#AEE7D5', peach: '#FFE0A8', sky: '#A9D7F5', cream: '#FFF4E8',
};

export const SHOP_ITEMS = [
  // accessories (shown on the avatar)
  { id: 'acc-heart', slot: 'accessory', name: 'Tiny Heart', icon: '💗', price: 30 },
  { id: 'acc-flower', slot: 'accessory', name: 'Blossom', icon: '🌸', price: 40 },
  { id: 'acc-bow', slot: 'accessory', name: 'Ribbon Bow', icon: '🎀', price: 60 },
  { id: 'acc-star', slot: 'accessory', name: 'Lucky Star', icon: '⭐', price: 70 },
  { id: 'acc-shades', slot: 'accessory', name: 'Cool Shades', icon: '🕶️', price: 80 },
  { id: 'acc-crown', slot: 'accessory', name: 'Royal Crown', icon: '👑', price: 150 },
  // frames (ring around the avatar)
  { id: 'frame-cloud', slot: 'frame', name: 'Cloud Ring', icon: '☁️', price: 50, css: 'frame-cloud' },
  { id: 'frame-sparkle', slot: 'frame', name: 'Sparkle Ring', icon: '✨', price: 90, css: 'frame-sparkle' },
  { id: 'frame-rainbow', slot: 'frame', name: 'Rainbow Ring', icon: '🌈', price: 120, css: 'frame-rainbow' },
  { id: 'frame-gold', slot: 'frame', name: 'Golden Ring', icon: '🏅', price: 200, css: 'frame-gold' },
  // profile themes
  { id: 'theme-sunset', slot: 'theme', name: 'Peach Sunset', icon: '🌅', price: 80 },
  { id: 'theme-mint', slot: 'theme', name: 'Mint Dream', icon: '🍃', price: 80 },
  { id: 'theme-starry', slot: 'theme', name: 'Starry Night', icon: '🌌', price: 140 },
];

export const SHOP_MAP = Object.fromEntries(SHOP_ITEMS.map((i) => [i.id, i]));

export const ACHIEVEMENTS = [
  { id: 'first-match', name: 'First Match', icon: '🎉', description: 'Finish your very first match together.', xp: 50, coins: 20 },
  { id: 'arcade-explorer', name: 'Arcade Explorer', icon: '🕹️', description: 'Play Tic Tac Toe, Rock Paper Scissors, Connect Four and Reaction Race.', xp: 100, coins: 40 },
  { id: 'brain-partners', name: 'Brain Partners', icon: '🧠', description: 'Finish 5 Brain Zone matches.', xp: 100, coins: 40 },
  { id: 'perfect-memory', name: 'Perfect Memory', icon: '🃏', description: 'Find 3 pairs in a row in Memory Match.', xp: 80, coins: 30 },
  { id: 'creative-duo', name: 'Creative Duo', icon: '🎨', description: 'Write 3 custom Truth or Dare cards.', xp: 80, coins: 30 },
  { id: 'game-master', name: 'Game Master', icon: '🏆', description: 'Play all 10 launch games.', xp: 250, coins: 100 },
  { id: 'love-birds', name: 'Love Birds', icon: '🕊️', description: 'Finish 5 Love Zone games.', xp: 100, coins: 40 },
  { id: 'giggle-twins', name: 'Giggle Twins', icon: '🤪', description: 'Finish 5 Funny Zone games.', xp: 100, coins: 40 },
  { id: 'soulmates', name: 'Soulmates', icon: '💞', description: 'Score 80%+ sync in Would You Rather.', xp: 80, coins: 30 },
  { id: 'mind-reader', name: 'Mind Reader', icon: '🔮', description: 'Predict all 5 answers in Who Knows Whom Better.', xp: 80, coins: 30 },
  { id: 'lightning', name: 'Lightning Fingers', icon: '⚡', description: 'React in under 250ms in Reaction Race.', xp: 60, coins: 25 },
  { id: 'on-fire', name: 'On Fire', icon: '🔥', description: 'Win 3 matches in a row.', xp: 80, coins: 30 },
  { id: 'devoted', name: 'Devoted', icon: '📅', description: 'Play on 3 days in a row.', xp: 100, coins: 40 },
];

export const ACHIEVEMENT_MAP = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));

// XP needed to *reach* a level: L2=100, L3=300, L4=600, L5=1000 ...
export const xpForLevel = (level) => 50 * level * (level - 1);
export function levelFromXp(xp) {
  let level = 1;
  while (xp >= xpForLevel(level + 1)) level++;
  return level;
}
export function levelProgress(xp) {
  const level = levelFromXp(xp);
  const base = xpForLevel(level), next = xpForLevel(level + 1);
  return { level, xp, into: xp - base, needed: next - base, pct: Math.round(((xp - base) / (next - base)) * 100) };
}

export const DAILY_CHALLENGES = [
  { id: 'play-3', title: 'Play 3 matches today', icon: '🎮', goal: 3, metric: 'matches' },
  { id: 'win-1', title: 'Win a match today', icon: '🏆', goal: 1, metric: 'wins' },
  { id: 'variety-2', title: 'Play 2 different games', icon: '🌈', goal: 2, metric: 'distinctGames' },
  { id: 'love-1', title: 'Play a Love Zone game', icon: '💗', goal: 1, metric: 'cat:love' },
  { id: 'brain-1', title: 'Play a Brain Zone game', icon: '🧠', goal: 1, metric: 'cat:brain' },
  { id: 'arcade-2', title: 'Play 2 Arcade Zone matches', icon: '🕹️', goal: 2, metric: 'cat:arcade' },
];
export const DAILY_REWARD = { xp: 60, coins: 25 };
export function dailyChallengeFor(day) {
  let h = 0;
  for (const ch of day) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return DAILY_CHALLENGES[h % DAILY_CHALLENGES.length];
}
