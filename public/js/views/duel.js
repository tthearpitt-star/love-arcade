// 🪄 Spell Duel hub (/duel) and the vs-robot battle (/duel/fight).
import { h, put, icon } from '../lib/dom.js';
import { store, prefs } from '../lib/store.js';
import { post } from '../lib/api.js';
import { toast, sfx, haptic, busy, confetti, modal } from '../lib/ui.js';
import { wizardSVG } from '../lib/wizard.js';
import { createArena, buildEditor, loadBuild, saveBuild, campaign, localView } from '../games/spell-duel.js';
import {
  SPELLS, SPELL_IDS, HEROES, HERO_IDS, MAPS, MAP_MAP, LENGTHS, VILLAINS, VILLAIN_MAP, UNLOCKS, HATS, STAFFS,
  createDuel, resolveRound, aiChoose, villainBuild, legalActions,
} from '../shared/spellduel.js';

const LEVELS = { easy: { label: '🙂 Easy', skill: 0.25, hp: 0 }, normal: { label: '😏 Normal', skill: 0.5, hp: 0 }, hard: { label: '😈 Hard', skill: 0.75, hp: 0.1 }, nightmare: { label: '💀 Nightmare', skill: 0.95, hp: 0.2 } };
const stars = (pct) => (pct >= 70 ? 3 : pct >= 35 ? 2 : 1);

// ======================= hub =======================
export default async function duelHub(ctx) {
  let tab = ctx.query.get('tab') || 'play';
  const page = h('div.page.duel-page');
  ctx.el.append(page);
  const tabsEl = h('div.tabs', { role: 'tablist', 'aria-label': 'Spell Duel' });
  const panel = h('div.duel-panel');
  const heroCard = h('div.duel-hero');
  page.append(heroCard, tabsEl, panel);

  function drawHero() {
    const b = loadBuild();
    const c = campaign();
    put(heroCard,
      h('div.dh-art', wizardSVG(b.look, { hero: b.hero, cls: 'idle' })),
      h('div.dh-text',
        h('span.eyebrow', '🪄 Spell Duel'),
        h('h1', b.name),
        h('p.muted', `${HEROES[b.hero].emoji} ${HEROES[b.hero].name} · ${c.beaten.length}/${VILLAINS.length} villains defeated`),
        h('button.btn.btn-sm', { onclick: () => { tab = 'wizard'; draw(); } }, '✨ Customize')));
  }

  function draw() {
    history.replaceState({}, '', `/duel${tab === 'play' ? '' : `?tab=${tab}`}`);
    const tabs = [['play', '⚔️ Play'], ['wizard', '🧙 Wizard'], ['spells', '📖 Spells'], ['maps', '🗺️ Maps']];
    put(tabsEl, tabs.map(([k, l]) => h('button', { role: 'tab', 'aria-selected': String(tab === k), onclick: () => { tab = k; sfx.tap(); draw(); } }, l)));
    drawHero();
    panel.classList.remove('swap'); void panel.offsetWidth; panel.classList.add('swap');
    if (tab === 'play') put(panel, ...playPanel());
    if (tab === 'wizard') put(panel, buildEditor({ build: loadBuild(), onChange: (b) => { saveBuild(b); drawHero(); } }).el);
    if (tab === 'spells') put(panel, ...spellsPanel());
    if (tab === 'maps') put(panel, h('div.map-grid', MAPS.map((m) => h('div.map-card', { style: { '--sky1': m.sky[0], '--sky2': m.sky[1] } },
      h('div.deco', m.deco), h('b', `${m.emoji} ${m.name}`), h('p', m.rule)))));
  }

  function playPanel() {
    const c = campaign();
    let level = prefs.get('duel:level', 'normal'); let map = prefs.get('duel:map', 'random'); let length = prefs.get('duel:length', 'classic');
    const quick = h('div.card.quick-card');
    const drawQuick = () => {
      const seg = (key, cur, entries, set) => h('div.opt-row', h('span.label', key), h('div.seg', { style: { flexWrap: 'wrap' } }, entries.map(([v, l]) => h('button', { 'aria-pressed': String(cur === v), onclick: () => { set(v); drawQuick(); } }, l))));
      put(quick, h('h3', '🤖 Quick duel vs robot'),
        h('div.options',
          seg('Robot', level, Object.entries(LEVELS).map(([k, v]) => [k, v.label]), (v) => { level = v; prefs.set('duel:level', v); }),
          seg('Map', map, [['random', '🎲 Random'], ...MAPS.map((m) => [m.id, `${m.emoji} ${m.short}`])], (v) => { map = v; prefs.set('duel:map', v); }),
          seg('Length', length, Object.entries(LENGTHS).map(([k, v]) => [k, v.label]), (v) => { length = v; prefs.set('duel:length', v); })),
        h('a.btn.btn-primary.btn-block', { href: `/duel/fight?level=${level}&map=${map}&length=${length}` }, '⚡ Duel the robot'));
    };
    drawQuick();
    const partnerBtn = h('button.btn.btn-dark.btn-lg.btn-block', { onclick: () => busy(partnerBtn, async () => {
      if (!store.isRegistered) { if (store.isGuest && store.me.guestRoomId) return ctx.navigate(`/room/${store.me.guestRoomId}`); return ctx.navigate('/signup?next=/duel'); }
      try { const r = await post('/api/rooms', { gameId: 'spell-duel' }); ctx.navigate(`/room/${r.roomId}?new=1`); } catch (e) { toast(e.message, 'error'); }
    }) }, '💞 Duel your partner online');
    const ladder = h('div.ladder', VILLAINS.map((v, i) => {
      const open = i === 0 || c.beaten.includes(VILLAINS[i - 1].id);
      const beat = c.beaten.includes(v.id);
      const s = c.stars[v.id] || 0;
      const reward = UNLOCKS[v.id];
      const rewardTxt = reward.hat ? HATS[reward.hat] : STAFFS[reward.staff];
      const inner = [
        h('span.lv', String(i + 1)),
        h('div.face', { style: { '--sky1': MAP_MAP[v.map].sky[0], '--sky2': MAP_MAP[v.map].sky[1] } }, wizardSVG(v.look, { hero: v.hero, face: v.emoji, flip: true })),
        h('div.grow', h('b', open ? v.name : '???'), h('small', open ? `${MAP_MAP[v.map].emoji} ${MAP_MAP[v.map].name} · ${HEROES[v.hero].name}` : 'Beat the previous villain to unlock'),
          h('small.reward', beat ? `${'★'.repeat(s)}${'☆'.repeat(3 - s)} · unlocked ${rewardTxt}` : `🎁 Unlocks ${rewardTxt}`)),
        h('span.go', open ? (beat ? '↻' : '⚔️') : '🔒'),
      ];
      return open ? h('a.villain', { href: `/duel/fight?v=${v.id}`, class: beat ? 'beat' : '' }, inner) : h('div.villain.locked', inner);
    }));
    return [
      partnerBtn,
      h('p.tiny.muted.center', { style: { margin: '8px 0 0' } }, 'Online duels are turn-based: you both pick a spell in secret, then they clash.'),
      h('div.section-title', h('h2', '👑 Villain campaign'), h('span.tiny.muted', `${c.beaten.length}/${VILLAINS.length}`)),
      ladder,
      h('div', { style: { height: '16px' } }),
      quick,
    ];
  }

  function spellsPanel() {
    const kinds = { attack: '⚔️ Attacks', curse: '🧿 Curses', guard: '🛡️ Guards', support: '💚 Support' };
    return [
      h('div.card.how-card', h('h3', 'How a round works'),
        h('ol.rules',
          h('li', 'You and your rival secretly pick one spell. Then both go off at once.'),
          h('li', 'Spells cost mana. You get +2 mana every round, or Channel for +3 more.'),
          h('li', 'Shield blocks attacks (Lightning pierces it). Mirror bounces attacks and curses back. Counterspell cancels anything but an ultimate.'),
          h('li', 'Every round charges your ultimate. Getting hit hard charges it faster.'),
          h('li', 'Bring their health to zero to win!'))),
      ...Object.entries(kinds).map(([k, label]) => [h('div.section-title', h('h2', label)),
        h('div.sd-book.read', SPELL_IDS.filter((id) => SPELLS[id].kind === k).map((id) => {
          const s = SPELLS[id];
          return h('div.sd-spell', { class: `k-${s.kind}` }, h('span.em', s.emoji), h('span.nm', s.name), h('span.cost', String(s.cost)), h('span.desc', s.desc));
        }))]),
      h('div.section-title', h('h2', '🧙 Classes & ultimates')),
      h('div.list', HERO_IDS.map((id) => { const x = HEROES[id]; return h('div.list-item.hero-row', { style: { '--c': x.color } }, h('span.em', x.emoji), h('div.grow', h('div.title', x.name), h('div.sub', x.passive), h('div.sub', `${x.ult.emoji} ${x.ult.name}: ${x.ult.desc}`))); })),
    ];
  }

  draw();
  return { title: 'Spell Duel' };
}

// ======================= vs robot =======================
export async function fight(ctx) {
  const q = ctx.query;
  const villain = VILLAIN_MAP[q.get('v')] || null;
  const level = LEVELS[q.get('level')] ? q.get('level') : 'normal';
  const me = loadBuild();
  let robot, skill, mapId, length, faces, rivalLabel;
  if (villain) {
    robot = villainBuild(villain); skill = villain.skill; mapId = villain.map; length = 'classic'; faces = [null, villain.emoji]; rivalLabel = 'Villain';
  } else {
    const hero = HERO_IDS[Math.floor(Math.random() * HERO_IDS.length)];
    robot = { hero, name: `Robo-${HEROES[hero].name.split(' ').pop()}`, hpBonus: LEVELS[level].hp, look: { robe: Math.floor(Math.random() * 8), aura: Math.floor(Math.random() * 6), skin: 0, hat: 'crown', staff: 'orb' } };
    skill = LEVELS[level].skill; faces = [null, '🤖']; rivalLabel = `Robot · ${LEVELS[level].label}`;
    mapId = MAP_MAP[q.get('map')] ? q.get('map') : MAPS[Math.floor(Math.random() * MAPS.length)].id;
    length = LENGTHS[q.get('length')] ? q.get('length') : 'classic';
  }
  const robotBuild = { ...robot };
  let st, arena, over = false;
  const root = h('div.fight');
  ctx.el.append(root);
  const back = h('a.icon-btn.fight-back', { href: '/duel', 'aria-label': 'Back to Spell Duel' }, icon('back'));

  function start() {
    over = false;
    st = createDuel({ builds: [me, robotBuild], map: mapId, length }); // robots keep their hpBonus
    arena?.destroy();
    arena = createArena({ meIdx: 0, labels: ['You', rivalLabel], faces, sfx, haptic, local: true, onCast, onSurrender: () => finish(true) });
    put(root, back, arena.el);
    arena.update(localView(st, 0), { initial: true });
    maybeStunned();
  }

  async function onCast(id) {
    if (over || st.phase === 'over') return false;
    if (!legalActions(st, 0).includes(id)) return false;
    arena.update(localView(st, 0, { myPick: id }));
    const rival = aiChoose(st, 1, { skill });
    await new Promise((r) => setTimeout(r, 380 + Math.random() * 420));
    resolveRound(st, [id, rival]);
    afterRound();
    return true;
  }

  async function afterRound() {
    await arena.update(localView(st, 0));
    if (st.phase === 'over') return finish(false);
    maybeStunned();
  }

  function maybeStunned() {
    if (st.phase !== 'over' && legalActions(st, 0)[0] === 'skip') {
      setTimeout(() => { if (st.phase === 'over' || over) return; resolveRound(st, ['skip', aiChoose(st, 1, { skill })]); afterRound(); }, 1400);
    }
  }

  function finish(surrendered) {
    if (over) return;
    over = true;
    if (surrendered) { st.phase = 'over'; st.winner = 1; arena.update(localView(st, 0, { surrendered: 0 })); }
    const won = !surrendered && st.winner === 0;
    const pct = Math.round((Math.max(0, st.players[0].hp) / st.players[0].maxHp) * 100);
    let unlockText = null, got = 0;
    if (won && villain) {
      const c = campaign();
      const first = !c.beaten.includes(villain.id);
      got = stars(pct);
      c.stars[villain.id] = Math.max(c.stars[villain.id] || 0, got);
      if (first) c.beaten.push(villain.id);
      prefs.set('duel:campaign', c);
      if (first) { const u = UNLOCKS[villain.id]; unlockText = `🎁 Unlocked: ${u.hat ? HATS[u.hat] : STAFFS[u.staff]} — equip it in Wizard`; }
    }
    if (won) confetti();
    const idx = villain ? VILLAINS.indexOf(villain) : -1;
    const next = won && villain && VILLAINS[idx + 1];
    const m = modal(h('div.center.fight-result',
      h('div.fr-face', wizardSVG(robot.look, { hero: robot.hero, face: faces[1], flip: true })),
      h('h2', st.draw ? '🤝 A draw!' : won ? '🏆 Victory!' : '💀 Defeated'),
      villain ? h('p.quote', `“${won ? villain.lose : villain.win}”`) : h('p.muted', won ? 'The robot short-circuits in shame. 🤖💥' : 'Beep boop. Try a different spell plan!'),
      won && villain ? h('div.stars', '★'.repeat(got) + '☆'.repeat(3 - got)) : null,
      won ? h('p.tiny.muted', `You finished with ${pct}% health`) : null,
      unlockText ? h('p.unlock', unlockText) : null,
      h('div.modal-actions', { style: { flexWrap: 'wrap' } },
        h('button.btn', { onclick: () => { m.close(); start(); } }, '🔁 Rematch'),
        next ? h('a.btn.btn-primary', { href: `/duel/fight?v=${next.id}`, onclick: () => m.close() }, `Next: ${next.emoji} ${next.name.split(',')[0]}`)
          : h('a.btn.btn-dark', { href: '/duel', onclick: () => m.close() }, 'Back to hub'))), { label: 'Duel result' });
  }

  // Intro: who you're facing (also wakes up audio on the first tap).
  const intro = h('div.fight-intro', { style: { '--sky1': MAP_MAP[mapId].sky[0], '--sky2': MAP_MAP[mapId].sky[1] } },
    back,
    h('div.fi-vs',
      h('div.fi-side', wizardSVG(me.look, { hero: me.hero, cls: 'idle' }), h('b', me.name)),
      h('span.fi-x', 'VS'),
      h('div.fi-side', wizardSVG(robot.look, { hero: robot.hero, face: faces[1], flip: true, cls: 'idle' }), h('b', robot.name))),
    villain ? h('p.quote', `“${villain.taunt}”`) : h('p.quote', 'Beep boop. Prepare to be out-calculated.'),
    h('p.fi-map', `${MAP_MAP[mapId].emoji} ${MAP_MAP[mapId].name} — ${MAP_MAP[mapId].rule}`),
    h('button.btn.btn-primary.btn-lg', { onclick: () => { sfx.go(); haptic(20); start(); } }, '⚔️ Fight!'));
  root.append(intro);
  return { title: villain ? villain.name : 'Duel the robot', destroy() { arena?.destroy(); } };
}
