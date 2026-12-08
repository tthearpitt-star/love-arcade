// 🪄 Spell Duel — the battle arena (shared by online and vs-robot duels), the
// wizard builder and the online renderer.
import { h, put, sender, timerBar } from './common.js';
import { prefs } from '../lib/store.js';
import { confirmDialog, isLite, toast } from '../lib/ui.js';
import { wizardSVG } from '../lib/wizard.js';
import {
  SPELLS, SPELL_IDS, HEROES, HERO_IDS, MAP_MAP, LOADOUT_SIZE, ULT_CHARGE, ROBES, AURAS, SKINS, HATS, STAFFS, UNLOCKS, VILLAINS,
  sanitizeBuild, legalActions, costOf,
} from '../shared/spellduel.js';

// ---------------------------------------------------------------- saved wizard
export function loadBuild() {
  const b = sanitizeBuild(prefs.get('duel:build', {}) || {});
  return b;
}
export function saveBuild(b) {
  const clean = sanitizeBuild(b);
  prefs.set('duel:build', clean);
  const per = prefs.get('duel:loadouts', {}) || {};
  per[clean.hero] = clean.spells;
  prefs.set('duel:loadouts', per);
  return clean;
}
export function loadoutFor(hero) {
  const per = prefs.get('duel:loadouts', {}) || {};
  return sanitizeBuild({ hero, spells: per[hero] || HEROES[hero].start }).spells;
}
export const campaign = () => {
  const c = prefs.get('duel:campaign', {}) || {};
  return { beaten: Array.isArray(c.beaten) ? c.beaten.filter((id) => VILLAINS.some((v) => v.id === id)) : [], stars: c.stars || {} };
};
export function unlockedLooks() {
  const free = { hats: new Set(['pointy', 'bow', 'crown']), staffs: new Set(['wand', 'rose', 'trident']) };
  for (const id of campaign().beaten) { const u = UNLOCKS[id]; if (u?.hat) free.hats.add(u.hat); if (u?.staff) free.staffs.add(u.staff); }
  return free;
}

// ---------------------------------------------------------------- wizard builder
// sections: any of 'hero', 'spells', 'look', 'name'. Calls onChange(build) on every edit.
export function buildEditor({ build, onChange, sections = ['hero', 'spells', 'look', 'name'] }) {
  let b = sanitizeBuild(build);
  const el = h('div.sd-editor');
  const unlocked = unlockedLooks();
  const emit = () => { b = sanitizeBuild(b); onChange?.(b); draw(); };
  const sectionHead = (title, sub) => h('div.sd-sec', h('h3', title), sub ? h('span.tiny.muted', sub) : null);
  function draw() {
    const parts = [];
    if (sections.includes('hero')) {
      const hero = HEROES[b.hero];
      parts.push(sectionHead('Wizard class'),
        h('div.sd-heroes', { role: 'radiogroup', 'aria-label': 'Wizard class' }, HERO_IDS.map((id) => h('button.sd-hero', {
          role: 'radio', 'aria-checked': String(b.hero === id), style: { '--c': HEROES[id].color },
          onclick: () => { if (b.hero === id) return; if (!b.name || b.name === HEROES[b.hero].name) b.name = HEROES[id].name; b.hero = id; b.spells = loadoutFor(id); emit(); },
        }, h('span.em', HEROES[id].emoji), h('b', HEROES[id].name.split(' ').pop())))),
        h('div.sd-hero-info', { style: { '--c': hero.color } },
          h('b', `${hero.emoji} ${hero.name}`), h('p', hero.passive),
          h('p.ult-line', h('span', `${hero.ult.emoji} Ultimate · ${hero.ult.name}: `), hero.ult.desc)));
    }
    if (sections.includes('spells')) {
      parts.push(sectionHead(`Spellbook · ${b.spells.length}/${LOADOUT_SIZE}`, 'Tap to swap spells in and out'),
        h('div.sd-book', SPELL_IDS.map((id) => {
          const s = SPELLS[id]; const on = b.spells.includes(id);
          return h('button.sd-spell', {
            'aria-pressed': String(on), class: `k-${s.kind}`,
            onclick: () => {
              if (on) { if (b.spells.length <= 1) return; b.spells = b.spells.filter((x) => x !== id); }
              else if (b.spells.length >= LOADOUT_SIZE) { toast(`Six spells max — tap one of yours to drop it first`, 'warn', 2200); return; }
              else b.spells = [...b.spells, id];
              // Keep the list exactly 6 only when saving; while editing allow gaps.
              onChange?.(sanitizeBuild(b)); draw();
            },
          }, h('span.em', s.emoji), h('span.nm', s.name), h('span.cost', String(s.cost)), h('span.desc', s.desc));
        })),
        h('div.row', { style: { justifyContent: 'flex-end', marginTop: '8px' } },
          h('button.btn.btn-ghost.btn-sm', { onclick: () => { b.spells = HEROES[b.hero].start.slice(); emit(); } }, '↺ Class default')));
    }
    if (sections.includes('look')) {
      const swatches = (label, key, list) => h('div.sd-look-row', h('span.label', label), h('div.sd-swatches', list.map((c, i) => h('button.sd-swatch', {
        style: { background: c }, 'aria-label': `${label} ${i + 1}`, 'aria-pressed': String(b.look[key] === i), onclick: () => { b.look = { ...b.look, [key]: i }; emit(); },
      }))));
      const pickers = (label, key, map, set) => h('div.sd-look-row', h('span.label', label), h('div.sd-opts', Object.entries(map).map(([k, v]) => {
        const locked = !set.has(k);
        return h('button.chip', { 'aria-pressed': String(b.look[key] === k), disabled: locked, title: locked ? 'Beat a villain in the campaign to unlock' : v,
          onclick: () => { b.look = { ...b.look, [key]: k }; emit(); } }, locked ? `🔒 ${v.split(' ').slice(1).join(' ')}` : v);
      })));
      parts.push(sectionHead('Look'),
        h('div.sd-look',
          h('div.sd-preview', wizardSVG(b.look, { hero: b.hero, cls: 'idle' })),
          h('div.sd-look-ctl', swatches('Robe', 'robe', ROBES), swatches('Aura', 'aura', AURAS), swatches('Skin', 'skin', SKINS),
            pickers('Hat', 'hat', HATS, unlocked.hats), pickers('Staff', 'staff', STAFFS, unlocked.staffs))));
    }
    if (sections.includes('name')) {
      const input = h('input.input', { value: b.name, maxlength: '18', 'aria-label': 'Wizard name', placeholder: HEROES[b.hero].name });
      input.addEventListener('change', () => { b.name = input.value; b = sanitizeBuild(b); onChange?.(b); input.value = b.name; });
      parts.push(sectionHead('Wizard name'), input);
    }
    put(el, ...parts);
  }
  draw();
  return { el, get build() { return sanitizeBuild(b); } };
}

// ---------------------------------------------------------------- views
// Same shape the server sends, built from a local engine state (robot duels).
export function localView(st, me, extra = {}) {
  return {
    phase: st.phase === 'over' ? 'over' : 'pick', map: st.map, length: st.length, round: st.round,
    players: st.players.map((w) => ({ ...w })), legal: st.phase === 'over' ? [] : legalActions(st, me),
    costs: Object.fromEntries(st.players[me].spells.map((id) => [id, costOf(st, me, id)])),
    myPick: null, rivalPicked: false, last: st.last, deadline: null,
    winner: st.phase === 'over' ? st.winner : null, draw: !!st.draw, ultCharge: ULT_CHARGE, ...extra,
  };
}

const STATUS = {
  burning: '🔥 Burning', chilled: '❄️ Chilled', poisoned: '🐍 Poisoned', weakened: '🧿 Weakened', charmed: '💋 Charmed!', frozen: '🧊 Frozen!',
  empowered: '💪 Empowered', stoneskin: '🪨 Stone skin', cleansed: '🌟 Cleansed',
};
const actionInfo = (w, a) => (a === 'ult' ? { ...HEROES[w.hero].ult, cost: 0 } : a === 'skip' ? { name: 'Spellbound', emoji: '💫' } : SPELLS[a]);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function statusChips(w) {
  const c = [];
  if (w.burn) c.push(`🔥${w.burn.turns}`);
  if (w.poison) c.push(`🐍${w.poison.turns}`);
  if (w.weaken) c.push('🧿');
  if (w.barrier) c.push(`🪨${w.barrier.turns}`);
  if (w.chill) c.push('❄️');
  if (w.empower) c.push('💪');
  if (w.stun) c.push('💫');
  return c;
}

// ---------------------------------------------------------------- the arena
// opts: { meIdx, labels: [a, b], faces: [emoji|null, emoji|null], onCast(id) -> Promise<boolean>, onSurrender?, timer?, sfx, haptic, local? }
export function createArena(opts) {
  const { meIdx, sfx, haptic } = opts;
  const rv = 1 - meIdx;
  let view = null, selected = null, busy = false, queued = null, destroyed = false;
  const lite = () => isLite() || document.body.classList.contains('reduce-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T = (ms) => (lite() ? ms * 0.55 : ms);

  const roundPill = h('span.ar-round');
  const mapPill = h('span.ar-map');
  const flagBtn = opts.onSurrender ? h('button.ar-flag', { 'aria-label': 'Surrender', onclick: async () => {
    if (busy || view?.phase !== 'pick') return;
    if (await confirmDialog({ title: 'Surrender? 🏳️', text: 'Your rival wins this duel.', confirm: 'Surrender', danger: true })) opts.onSurrender();
  } }, '🏳️') : null;
  const top = h('div.ar-top', roundPill, mapPill, flagBtn);
  const timer = opts.timer || null;

  const hud = (side) => {
    const name = h('b.nm'); const sub = h('span.sub'); const hpFill = h('i'); const hpGhost = h('i.ghost'); const hpTxt = h('span.hp-txt');
    const mana = h('div.mana'); const ult = h('div.ult-bar', h('i')); const chips = h('div.chips-st'); const pick = h('span.pickst');
    const el = h('div.ar-hud', { class: side }, h('div.hud-row', h('div.who', name, sub), pick),
      h('div.hp', hpGhost, hpFill, hpTxt), h('div.hud-row', mana, ult, chips));
    return {
      el,
      set(w, label, extra = {}) {
        name.textContent = `${HEROES[w.hero].emoji} ${w.name}`; sub.textContent = label;
        this.hp(w.hp, w.maxHp, extra.instant);
        const maxM = view?.map === 'lake' ? 8 : 10;
        put(mana, Array.from({ length: maxM }, (_, i) => h('i', { class: i < w.mana ? 'on' : '' })), h('span', String(w.mana)));
        mana.setAttribute('aria-label', `${w.mana} mana`);
        ult.firstChild.style.width = `${Math.min(100, (w.ult / ULT_CHARGE) * 100)}%`;
        ult.classList.toggle('ready', w.ult >= ULT_CHARGE); ult.title = `Ultimate ${w.ult}/${ULT_CHARGE}`;
        put(chips, statusChips(w).map((c) => h('span', c)));
      },
      hp(hp, max, instant) {
        const pct = Math.max(0, Math.min(100, (hp / max) * 100));
        hpFill.style.width = `${pct}%`;
        if (instant) hpGhost.style.width = `${pct}%`; else setTimeout(() => { hpGhost.style.width = `${pct}%`; }, 350);
        hpTxt.textContent = `${Math.max(0, Math.round(hp))} / ${max}`;
        el.classList.toggle('low', pct <= 30);
      },
      pick(text, on) { pick.textContent = text || ''; pick.className = `pickst ${on ? 'on' : ''}`; },
    };
  };
  const hudMe = hud('me'), hudRv = hud('rival');

  const wizMe = h('div.ar-wiz.me'), wizRv = h('div.ar-wiz.rival');
  const fx = h('div.ar-fx');
  const banner = h('div.ar-banner');
  const deco = h('div.ar-deco');
  const field = h('div.ar-field', deco, wizRv, wizMe, fx, banner);

  const info = h('div.ar-info');
  const cards = h('div.ar-cards');
  const castBtn = h('button.btn.btn-primary.ar-cast', { onclick: () => cast() });
  const hand = h('div.ar-hand', info, cards, castBtn);
  const el = h('div.arena', top, timer?.el, hudRv.el, field, hudMe.el, hand);

  function drawField() {
    const map = MAP_MAP[view.map];
    field.style.setProperty('--sky1', map.sky[0]); field.style.setProperty('--sky2', map.sky[1]);
    el.dataset.map = view.map;
    put(deco, map.deco.split(' ').map((d, i) => h('span', { style: { left: `${8 + i * 34}%`, animationDelay: `${-i * 1.7}s` } }, d)));
    mapPill.textContent = `${map.emoji} ${map.name}`; mapPill.title = map.rule;
    mapPill.onclick = () => toast(`${map.emoji} ${map.name}: ${map.rule}`, 'info', 4200);
    const P = view.players;
    put(wizMe, wizardSVG(P[meIdx].look, { hero: P[meIdx].hero, face: opts.faces?.[meIdx], cls: 'idle' }), h('span.say'));
    put(wizRv, wizardSVG(P[rv].look, { hero: P[rv].hero, face: opts.faces?.[rv], flip: true, cls: 'idle' }), h('span.say'));
  }

  function drawHuds(instant) {
    const P = view.players;
    hudMe.set(P[meIdx], opts.labels[meIdx], { instant });
    hudRv.set(P[rv], opts.labels[rv], { instant });
    roundPill.textContent = view.phase === 'over' ? 'Final' : `Round ${view.round}`;
  }

  function drawHand() {
    const me = view.players[meIdx];
    el.classList.toggle('over', view.phase === 'over');
    el.classList.remove('locked');
    if (view.phase === 'over') {
      hudMe.pick(''); hudRv.pick('');
      const won = view.winner === meIdx;
      put(info, h('div.ar-verdict', { class: view.draw ? 'draw' : won ? 'win' : 'loss' }, view.draw ? '🤝 Draw!' : won ? '🏆 Victory!' : view.surrendered === meIdx ? '🏳️ You surrendered' : '💀 Defeated…'));
      put(cards); castBtn.hidden = true; timer?.set(null, 1);
      return;
    }
    castBtn.hidden = false;
    timer?.set(view.deadline, view.pickMs || 45000);
    hudRv.pick(opts.local ? '' : view.rivalPicked ? '✨ Ready' : '🤔 Choosing…', view.rivalPicked);
    if (me.stun > 0 || view.legal[0] === 'skip') {
      hudMe.pick('💫 Spellbound', false);
      put(info, h('div.ar-tip', '💫 You\'re spellbound and lose this turn…'));
      put(cards); castBtn.disabled = true; castBtn.textContent = 'Spellbound…';
      return;
    }
    hudMe.pick('');
    el.classList.toggle('locked', !!view.myPick);
    if (selected && !(selected === 'channel' || selected === 'ult' || me.spells.includes(selected))) selected = null;
    const ids = [...me.spells, 'channel', 'ult'];
    put(cards, ids.map((id) => {
      const ok = view.legal.includes(id);
      if (id === 'ult') {
        const u = HEROES[me.hero].ult;
        return h('button.ar-card.ult', { class: [ok ? 'ready' : '', selected === id ? 'sel' : ''].join(' '), 'aria-pressed': String(selected === id), 'aria-label': `${u.name}, ultimate ${Math.min(me.ult, ULT_CHARGE)} of ${ULT_CHARGE}`, style: { '--fill': `${Math.min(100, (me.ult / ULT_CHARGE) * 100)}%` },
          onclick: () => choose(id) }, h('span.em', u.emoji), h('span.nm', ok ? 'READY!' : u.name));
      }
      const s = SPELLS[id]; const cost = id === 'channel' ? 0 : view.costs[id] ?? s.cost;
      return h('button.ar-card', { class: [`k-${s.kind}`, ok ? '' : 'no', selected === id ? 'sel' : ''].join(' '), 'aria-pressed': String(selected === id),
        onclick: () => choose(id) }, h('span.em', s.emoji), h('span.nm', s.name), id === 'channel' ? h('span.cost.plus', '+3') : h('span.cost', String(cost)));
    }));
    if (view.myPick) {
      const a = actionInfo(me, view.myPick);
      hudMe.pick('✨ Locked in', true);
      for (const c of cards.children) c.classList.toggle('picked', c.querySelector('.nm')?.textContent === a.name);
      put(info, h('div.ar-tip', `${a.emoji} ${a.name} is charged. Waiting for your rival`, h('span.dots')));
      castBtn.disabled = true; castBtn.textContent = 'Locked in ✓';
      return;
    }
    drawInfo();
  }

  function drawInfo() {
    const me = view.players[meIdx];
    if (!selected) {
      put(info, h('div.ar-tip', `Pick a spell · you have ${me.mana} mana`));
      castBtn.disabled = true; castBtn.textContent = 'Choose a spell'; return;
    }
    const a = actionInfo(me, selected);
    const ok = view.legal.includes(selected);
    const cost = selected === 'ult' ? null : selected === 'channel' ? 0 : view.costs[selected];
    put(info, h('div.ar-desc', h('b', `${a.emoji} ${a.name}`), cost ? h('span.c', `${cost} mana`) : null, h('span', a.desc)));
    castBtn.disabled = !ok;
    castBtn.textContent = ok ? `Cast ${a.emoji} ${a.name}` : selected === 'ult' ? `Charging… ${me.ult}/${ULT_CHARGE}` : `Need ${cost} mana`;
  }

  function choose(id) {
    if (busy || !view || view.phase !== 'pick') return;
    sfx.tap(); haptic(8);
    if (selected === id && view.legal.includes(id)) return cast();
    selected = id;
    drawHand();
  }

  async function cast() {
    if (busy || !selected || !view.legal.includes(selected)) return;
    const id = selected; const round = view.round;
    castBtn.disabled = true;
    const ok = await opts.onCast(id);
    if (ok === false) { castBtn.disabled = false; return; }
    sfx.whoosh(); haptic(15);
    selected = null;
    // Show "locked in" right away; the server's update confirms it a moment later.
    if (!opts.local && !busy && view.round === round && !view.myPick && view.phase === 'pick') { view = { ...view, myPick: id }; drawHand(); }
  }

  // ---------- round animation ----------
  const wizOf = (p) => (p === meIdx ? wizMe : wizRv);
  const hudOf = (p) => (p === meIdx ? hudMe : hudRv);
  function center(p) {
    const w = wizOf(p); const f = field.getBoundingClientRect(); const r = w.getBoundingClientRect();
    return { x: r.left - f.left + r.width / 2, y: r.top - f.top + r.height * 0.45 };
  }
  function floatText(p, text, kind) {
    const c = center(p);
    const y = kind === 'st' || kind === 'mana' ? c.y + 26 : c.y - 20;
    const n = h('span.ar-num', { class: kind, style: { left: `${c.x + (Math.random() * 24 - 12)}px`, top: `${y}px` } }, text);
    fx.append(n); setTimeout(() => n.remove(), 1200);
  }
  function say(p, text, kind = '') {
    const s = wizOf(p).querySelector('.say');
    if (!s) return;
    s.textContent = text; s.className = `say show ${kind}`;
    clearTimeout(s._t); s._t = setTimeout(() => { s.className = 'say'; }, 1300);
  }
  function pulse(p, cls, ms = 450) { const w = wizOf(p); w.classList.remove(cls); void w.offsetWidth; w.classList.add(cls); setTimeout(() => w.classList.remove(cls), ms); }
  async function projectile(from, to, emoji, big) {
    const a = center(from), b = center(to);
    const pr = h('span.ar-proj', { class: big ? 'big' : '', style: { left: `${a.x}px`, top: `${a.y}px` } }, emoji);
    fx.append(pr);
    const dur = T(big ? 560 : 400);
    if (pr.animate) {
      const arc = -40 - Math.random() * 30;
      await pr.animate([
        { transform: 'translate(-50%, -50%) scale(.5)', opacity: 0.4 },
        { transform: `translate(calc(-50% + ${(b.x - a.x) / 2}px), calc(-50% + ${(b.y - a.y) / 2 + arc}px)) scale(1.15)`, opacity: 1, offset: 0.5 },
        { transform: `translate(calc(-50% + ${b.x - a.x}px), calc(-50% + ${b.y - a.y}px)) scale(1.3)`, opacity: 1 },
      ], { duration: dur, easing: 'cubic-bezier(.4,0,.6,1)' }).finished.catch(() => {});
    } else await wait(dur);
    pr.remove();
  }
  function showBanner(text, cls = '', ms = 900) {
    banner.textContent = text; banner.className = `ar-banner show ${cls}`;
    clearTimeout(banner._t); banner._t = setTimeout(() => { banner.className = 'ar-banner'; }, T(ms));
  }

  async function playRound(prev, next) {
    busy = true; el.classList.add('resolving');
    const hp = prev.players.map((w) => w.hp);
    const P = next.players;
    const setHp = (p) => hudOf(p).hp(hp[p], P[p].maxHp);
    const evs = next.last?.events || [];
    // 1. both casts appear together
    for (const e of evs) {
      if (e.t === 'cast') {
        const a = actionInfo(P[e.p], e.spell);
        say(e.p, `${a.emoji} ${a.name}`, e.spell === 'ult' ? 'ult' : SPELLS[e.spell]?.kind || '');
        pulse(e.p, 'casting', 650);
      } else if (e.t === 'stunned') say(e.p, '💫 Spellbound', 'stun');
    }
    const ult = evs.find((e) => e.t === 'cast' && e.spell === 'ult');
    sfx.whoosh();
    await wait(T(650));
    if (ult) { const u = HEROES[P[ult.p].hero].ult; showBanner(`${u.emoji} ${u.name.toUpperCase()}!`, 'ult', 1000); sfx.boom(); haptic([30, 40, 30]); field.classList.add('flash'); setTimeout(() => field.classList.remove('flash'), 500); await wait(T(700)); }
    // 2. effects in order
    for (const e of evs) {
      if (destroyed) return;
      if (e.t === 'countered') { say(e.p, '🚫 Countered!', 'bad'); sfx.wrong(); await wait(T(420)); }
      else if (e.t === 'reflect') { say(e.p, '🪞 Reflected!', 'good'); pulse(e.p, 'mirror', 500); sfx.boing(); await wait(T(380)); }
      else if (e.t === 'hit') {
        const from = e.thorns ? 1 - e.p : e.from ?? 1 - e.p;
        const sp = e.spell === 'ult' ? HEROES[P[from].hero].ult : SPELLS[e.spell];
        if (from !== e.p) await projectile(from, e.p, e.thorns ? '🛡️' : sp?.emoji || '✨', e.spell === 'ult' || e.spell === 'meteor');
        hp[e.p] -= e.dmg; setHp(e.p);
        if (e.blocked && !e.dmg) { floatText(e.p, '🛡️ Blocked', 'block'); pulse(e.p, 'shielded', 500); sfx.tap(); }
        else {
          floatText(e.p, `-${e.dmg}`, e.dmg >= 25 ? 'crit' : 'dmg'); pulse(e.p, 'hit', 420);
          if (e.blocked) pulse(e.p, 'shielded', 500);
          (e.dmg >= 25 ? sfx.boom : sfx.pop)();
          if (e.p === meIdx) haptic(e.dmg >= 25 ? [40, 30, 40] : 25);
        }
        await wait(T(300));
      } else if (e.t === 'heal') {
        if (e.amount > 0) { hp[e.p] += e.amount; setHp(e.p); floatText(e.p, `+${e.amount}`, 'heal'); pulse(e.p, 'healed', 600); sfx.move(); await wait(T(320)); }
      } else if (e.t === 'status') { floatText(e.p, STATUS[e.status] || e.status, 'st'); await wait(T(240)); }
      else if (e.t === 'mana') { floatText(e.p, `+${e.amount} 🔮`, 'mana'); await wait(T(220)); }
      else if (e.t === 'dot') { hp[e.p] -= e.dmg; setHp(e.p); floatText(e.p, `-${e.dmg} ${e.kind === 'burn' ? '🔥' : '🐍'}`, 'dot'); pulse(e.p, 'hit', 300); await wait(T(300)); }
      else if (e.t === 'map') {
        hp[e.p] -= e.dmg; setHp(e.p);
        if (e.dmg >= 10) { field.classList.add('flash'); setTimeout(() => field.classList.remove('flash'), 400); sfx.boom(); showBanner(`⚡ ${e.text}`, 'map', 800); }
        floatText(e.p, `-${e.dmg}`, 'dot'); pulse(e.p, 'hit', 300); await wait(T(320));
      }
    }
    await wait(T(250));
    if (next.phase === 'over') {
      const won = next.winner === meIdx;
      const loser = next.draw ? null : 1 - next.winner;
      if (loser != null) wizOf(loser).classList.add('ko');
      showBanner(next.draw ? 'DRAW' : 'K.O.!', next.draw ? '' : 'ko', 1600);
      (next.draw ? sfx.tap : won ? sfx.win : sfx.lose)();
      haptic(won ? [30, 60, 30, 60, 80] : 60);
      await wait(T(900));
    }
    busy = false; el.classList.remove('resolving');
  }

  async function apply(next, { initial = false } = {}) {
    const prev = view;
    const resolved = prev && next.last && next.last.round === prev.round && (next.round !== prev.round || next.phase === 'over') && prev.phase !== 'over';
    if (!prev || initial) {
      view = next; drawField(); drawHuds(true); drawHand();
      if (next.phase !== 'over' && next.round === 1 && !next.myPick) { showBanner('⚔️ FIGHT!', 'fight', 1100); sfx.go(); }
      if (next.phase === 'over') { const l = next.draw ? null : 1 - next.winner; if (l != null) wizOf(l).classList.add('ko'); }
      return;
    }
    if (resolved) {
      view = { ...next, players: prev.players }; // keep old numbers on screen while it plays
      el.classList.add('locked'); castBtn.disabled = true; castBtn.textContent = '✨ Clash!'; hudMe.pick(''); hudRv.pick('');
      await playRound(prev, next);
      if (destroyed) return;
      view = next; selected = null; drawHuds(); drawHand();
      if (next.phase !== 'over') showBanner(`Round ${next.round}`, 'round', 700);
      return;
    }
    view = next; drawHuds(); drawHand();
  }

  // Updates that arrive mid-animation wait for it, then the latest one wins.
  async function update(next, o = {}) {
    if (busy) { queued = next; return; }
    await apply(next, o);
    while (queued && !destroyed) { const q = queued; queued = null; await apply(q); }
  }

  // Resolves once every queued round animation has finished playing.
  let idleWaiters = [];
  const settle = () => { if (!busy && !queued) { idleWaiters.forEach((f) => f()); idleWaiters = []; } };
  const tick = setInterval(settle, 120);
  const whenIdle = () => (busy || queued ? new Promise((r) => idleWaiters.push(r)) : Promise.resolve());
  return { el, update, whenIdle, destroy() { destroyed = true; clearInterval(tick); idleWaiters.forEach((f) => f()); timer?.destroy(); }, get busy() { return busy; } };
}

// ---------------------------------------------------------------- online renderer
export default function spellDuel(ctx) {
  const act = sender(ctx);
  const el = h('div.sd-online');
  let mode = null, arena = null, prep = null;
  const label = (i) => (i === ctx.meIdx ? 'You' : ctx.players[i]?.username || 'Partner');

  function prepScreen() {
    let build = loadBuild();
    const status = h('div.prep-status');
    const t = timerBar(ctx);
    const readyBtn = h('button.btn.btn-primary.btn-lg.btn-block');
    const editor = buildEditor({ build, sections: ['hero', 'spells'], onChange: (b) => { build = b; saveBuild(b); if (cur?.ready[ctx.meIdx]) act({ type: 'unready' }, { silent: true }); } });
    const mapBox = h('div.prep-map');
    let cur = null;
    readyBtn.onclick = () => {
      if (cur?.ready[ctx.meIdx]) { act({ type: 'unready' }); return; }
      ctx.sfx.go(); ctx.haptic(20);
      act({ type: 'ready', build: saveBuild(build) });
    };
    const box = h('div.sd-prep', mapBox, t.el, status, editor.el, h('div.prep-dock', readyBtn));
    return {
      el: box,
      update(v) {
        cur = v;
        const map = MAP_MAP[v.map];
        put(mapBox, h('span.em', map.emoji), h('div', h('b', map.name), h('small', map.rule)));
        mapBox.style.setProperty('--sky1', map.sky[0]); mapBox.style.setProperty('--sky2', map.sky[1]);
        t.set(v.deadline, v.prepMs);
        const mine = v.ready[ctx.meIdx], theirs = v.ready[1 - ctx.meIdx];
        put(status, h('span', { class: mine ? 'on' : '' }, mine ? '✓ You\'re ready' : '✍️ Build your wizard'), h('span', { class: theirs ? 'on' : '' }, theirs ? `✓ ${label(1 - ctx.meIdx)} is ready` : `${label(1 - ctx.meIdx)} is choosing…`));
        readyBtn.textContent = mine ? 'Change my wizard' : '⚔️ Ready to duel';
        readyBtn.className = `btn btn-lg btn-block ${mine ? '' : 'btn-primary'}`;
      },
      destroy() { t.destroy(); },
    };
  }

  return {
    el,
    update(m) {
      const v = m.view;
      if (v.phase === 'prep') {
        if (mode !== 'prep') { arena?.destroy(); arena = null; prep = prepScreen(); put(el, prep.el); mode = 'prep'; }
        prep.update(v);
        return;
      }
      if (mode !== 'arena') {
        prep?.destroy(); prep = null;
        arena = createArena({
          meIdx: ctx.meIdx, labels: [0, 1].map(label), sfx: ctx.sfx, haptic: ctx.haptic, timer: timerBar(ctx),
          onCast: (id) => act({ type: 'cast', spell: id }),
          onSurrender: () => act({ type: 'surrender' }),
        });
        put(el, arena.el); mode = 'arena';
        arena.update(v, { initial: true });
        return;
      }
      arena.update(v);
    },
    whenIdle: () => arena?.whenIdle() || Promise.resolve(),
    destroy() { arena?.destroy(); prep?.destroy(); },
  };
}
