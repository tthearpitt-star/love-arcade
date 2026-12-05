import { db, json } from './db/index.js';
import { newId, now, dayKey } from './util.js';
import { GAME_MAP } from '../public/js/shared/catalog.js';
import { ACHIEVEMENTS, ACHIEVEMENT_MAP, levelFromXp, levelProgress, dailyChallengeFor, DAILY_REWARD } from '../public/js/shared/cosmetics.js';

const LAUNCH_GAMES = ['tic-tac-toe', 'rock-paper-scissors', 'connect-four', 'would-you-rather', 'truth-or-dare', 'who-knows-better', 'memory-match', 'emoji-riddles', 'word-scramble', 'reaction-race'];

export async function seedStatic() {
  const t = now();
  let i = 0;
  for (const g of Object.values(GAME_MAP)) {
    await db.run(
      `INSERT INTO games (id, name, category, description, min_players, max_players, duration_min, status, sort_order, updated_at)
       VALUES (?, ?, ?, ?, 2, 2, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET name = excluded.name, category = excluded.category, description = excluded.description,
         duration_min = excluded.duration_min, status = excluded.status, sort_order = excluded.sort_order, updated_at = excluded.updated_at`,
      [g.id, g.name, g.category, g.description, g.duration, g.live ? 'live' : 'coming_soon', i++, t]);
  }
  i = 0;
  for (const a of ACHIEVEMENTS) {
    await db.run(
      `INSERT INTO achievements (id, name, description, icon, xp_reward, coin_reward, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET name = excluded.name, description = excluded.description, icon = excluded.icon,
         xp_reward = excluded.xp_reward, coin_reward = excluded.coin_reward, sort_order = excluded.sort_order`,
      [a.id, a.name, a.description, a.icon, a.xp, a.coins, i++]);
  }
}

export async function notify(userId, { kind, title, body = '', icon = '✨' }) {
  await db.run('INSERT INTO notifications (id, user_id, kind, title, body, icon, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [newId('n_'), userId, kind, title, body, icon, now()]);
}

export async function getProgress(userId) {
  const row = await db.get('SELECT * FROM player_progress WHERE user_id = ?', [userId]);
  if (!row) return null;
  return {
    ...row,
    daily: json.parse(row.daily, {}),
    stats: json.parse(row.stats, {}),
    inventory: json.parse(row.inventory, []),
  };
}

export function publicProgress(p) {
  if (!p) return null;
  const lp = levelProgress(p.xp);
  const today = dayKey();
  const challenge = dailyChallengeFor(today);
  const daily = p.daily?.day === today ? p.daily : { day: today };
  return {
    level: lp.level, xp: p.xp, xpInto: lp.into, xpNeeded: lp.needed, xpPct: lp.pct,
    coins: p.coins, matchesPlayed: p.matches_played, wins: p.wins, losses: p.losses, draws: p.draws,
    streakDays: p.streak_days, inventory: p.inventory,
    daily: { ...challenge, progress: Math.min(challenge.goal, metricValue(daily, challenge.metric)), done: !!daily.claimed, reward: DAILY_REWARD },
    stats: p.stats,
  };
}

function metricValue(daily, metric) {
  if (metric === 'matches') return daily.matches || 0;
  if (metric === 'wins') return daily.wins || 0;
  if (metric === 'distinctGames') return (daily.games || []).length;
  if (metric.startsWith('cat:')) return daily.cats?.[metric.slice(4)] || 0;
  return 0;
}

async function unlock(userId, achievementId, reward, unlocked) {
  const a = ACHIEVEMENT_MAP[achievementId];
  const res = await db.run(
    'INSERT INTO user_achievements (user_id, achievement_id, unlocked_at) VALUES (?, ?, ?) ON CONFLICT (user_id, achievement_id) DO NOTHING',
    [userId, achievementId, now()]);
  if (!res.changes) return;
  reward.xp += a.xp; reward.coins += a.coins;
  reward.breakdown.push({ label: `Achievement: ${a.name}`, xp: a.xp, coins: a.coins });
  unlocked.push({ id: a.id, name: a.name, icon: a.icon, description: a.description });
  await notify(userId, { kind: 'achievement', title: `Achievement unlocked: ${a.name}`, body: a.description, icon: a.icon });
}

// Award XP/coins for a finished match. `outcome`: 'win' | 'loss' | 'draw' | 'coop'.
// `highlights` come from the server-side game result (never from the client).
export async function awardMatch(userId, { gameId, outcome, highlights = {} }) {
  const p = await getProgress(userId);
  if (!p) return null;
  const game = GAME_MAP[gameId];
  const today = dayKey();
  const yesterday = dayKey(Date.now() - 86400_000);
  const stats = p.stats;
  stats.games ||= {}; stats.categories ||= {};
  const gs = (stats.games[gameId] ||= { played: 0, wins: 0, losses: 0, draws: 0 });
  const firstTime = gs.played === 0;
  gs.played++;
  if (outcome === 'win') gs.wins++; else if (outcome === 'loss') gs.losses++; else if (outcome === 'draw') gs.draws++;
  stats.categories[game.category] = (stats.categories[game.category] || 0) + 1;
  stats.winStreak = outcome === 'win' ? (stats.winStreak || 0) + 1 : outcome === 'loss' ? 0 : (stats.winStreak || 0);
  stats.bestWinStreak = Math.max(stats.bestWinStreak || 0, stats.winStreak);
  if (highlights.reactionMs) stats.bestReaction = Math.min(stats.bestReaction || 99999, highlights.reactionMs);
  if (highlights.syncPct != null) stats.bestSync = Math.max(stats.bestSync || 0, highlights.syncPct);
  if (highlights.memoryStreak) stats.bestMemoryStreak = Math.max(stats.bestMemoryStreak || 0, highlights.memoryStreak);

  const reward = { xp: 0, coins: 0, breakdown: [] };
  const add = (label, xp, coins = 0) => { reward.xp += xp; reward.coins += coins; reward.breakdown.push({ label, xp, coins }); };
  add('Match complete', 20, 5);
  if (outcome === 'win') add('Victory', 15, 5);
  if (outcome === 'draw') add('Draw', 5, 2);
  if (outcome === 'coop') add('Played together', 10, 5);
  if (firstTime) add(`New game bonus: ${game.name}`, 25, 5);

  // Daily activity + streak
  let daily = p.daily?.day === today ? p.daily : { day: today, matches: 0, wins: 0, games: [], cats: {}, claimed: false };
  let streak = p.streak_days || 0;
  if (p.last_active_day !== today) {
    add('First match of the day', 20, 10);
    streak = p.last_active_day === yesterday ? streak + 1 : 1;
  }
  daily.matches++;
  if (outcome === 'win') daily.wins++;
  if (!daily.games.includes(gameId)) daily.games.push(gameId);
  daily.cats[game.category] = (daily.cats[game.category] || 0) + 1;
  const challenge = dailyChallengeFor(today);
  if (!daily.claimed && metricValue(daily, challenge.metric) >= challenge.goal) {
    daily.claimed = true;
    add(`Daily challenge: ${challenge.title}`, DAILY_REWARD.xp, DAILY_REWARD.coins);
    await notify(userId, { kind: 'daily', title: 'Daily challenge complete!', body: challenge.title, icon: challenge.icon });
  }

  // Achievements (all derived from server-side stats)
  const unlocked = [];
  const played = (id) => (stats.games[id]?.played || 0) > 0;
  const checks = {
    'first-match': true,
    'arcade-explorer': ['tic-tac-toe', 'rock-paper-scissors', 'connect-four', 'reaction-race'].every((id) => played(id)),
    'brain-partners': (stats.categories.brain || 0) >= 5,
    'perfect-memory': (highlights.memoryStreak || 0) >= 3,
    'creative-duo': (stats.customCards || 0) >= 3,
    'game-master': LAUNCH_GAMES.every((id) => played(id)),
    'love-birds': (stats.categories.love || 0) >= 5,
    'giggle-twins': (stats.categories.funny || 0) >= 5,
    'soulmates': (highlights.syncPct || 0) >= 80,
    'mind-reader': !!highlights.predictorPerfect,
    'lightning': highlights.reactionMs > 0 && highlights.reactionMs < 250,
    'on-fire': stats.winStreak >= 3,
    'devoted': streak >= 3,
  };
  for (const [id, ok] of Object.entries(checks)) if (ok) await unlock(userId, id, reward, unlocked);

  const xp = p.xp + reward.xp;
  const level = levelFromXp(xp);
  const leveledUp = level > p.level;
  await db.run(
    `UPDATE player_progress SET xp = ?, level = ?, coins = coins + ?, matches_played = matches_played + 1,
       wins = wins + ?, losses = losses + ?, draws = draws + ?, streak_days = ?, last_active_day = ?, daily = ?, stats = ?, updated_at = ?
     WHERE user_id = ?`,
    [xp, level, reward.coins, outcome === 'win' ? 1 : 0, outcome === 'loss' ? 1 : 0, outcome === 'draw' ? 1 : 0,
      streak, today, json.str(daily), json.str(stats), now(), userId]);
  if (leveledUp) await notify(userId, { kind: 'level', title: `Level up! You reached level ${level}`, body: 'Keep playing to unlock more cosmetics.', icon: '🌟' });
  return { ...reward, level, leveledUp, achievements: unlocked, progress: publicProgress(await getProgress(userId)) };
}

export async function bumpStat(userId, key, by = 1) {
  const p = await getProgress(userId);
  if (!p) return;
  p.stats[key] = (p.stats[key] || 0) + by;
  await db.run('UPDATE player_progress SET stats = ?, updated_at = ? WHERE user_id = ?', [json.str(p.stats), now(), userId]);
  if (key === 'customCards' && p.stats.customCards >= 3) {
    const reward = { xp: 0, coins: 0, breakdown: [] }; const unlocked = [];
    await unlock(userId, 'creative-duo', reward, unlocked);
    if (reward.xp) {
      const xp = p.xp + reward.xp;
      await db.run('UPDATE player_progress SET xp = ?, level = ?, coins = coins + ? WHERE user_id = ?', [xp, levelFromXp(xp), reward.coins, userId]);
    }
    return unlocked;
  }
}
