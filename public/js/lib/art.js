// Hand-built SVG illustrations: logo, hero scene, and a cover for every game.
import { svg } from './dom.js';
import { CATEGORY_MAP } from '../shared/catalog.js';

// Unique gradient ids per instance: Chrome won't paint url(#id) whose first definition sits in a display:none SVG.
let uid = 0;
const nid = (p) => `${p}-${++uid}`;

const EMOJI_FONT = `font-family="'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif"`;

export const logoMark = () => { const id = nid('lg'); return svg(`<svg viewBox="0 0 64 64" aria-hidden="true" class="logo-mark">
  <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF2E88"/><stop offset="1" stop-color="#9B3DFF"/></linearGradient>
  <filter id="${id}g" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
  <rect x="3" y="3" width="58" height="58" rx="18" fill="#140A1F" stroke="url(#${id})" stroke-width="2.5"/>
  <path filter="url(#${id}g)" d="M32 47c-9-6.6-15-11.4-15-18.3 0-4.6 3.4-7.7 7.4-7.7 3 0 5.8 1.7 7.6 4.4 1.8-2.7 4.6-4.4 7.6-4.4 4 0 7.4 3.1 7.4 7.7C47 35.6 41 40.4 32 47z" fill="none" stroke="#FF4FA3" stroke-width="3.2" stroke-linejoin="round"/>
  <path d="M44 14l1.4 3.3 3.6.4-2.7 2.4.8 3.5-3.1-1.8-3.1 1.8.8-3.5-2.7-2.4 3.6-.4z" fill="#FFD23D"/></svg>`); };

// Position lives on the outer <g>; CSS animations run on the inner shape
// (a CSS transform would otherwise replace the SVG transform attribute).
const deco = (x, y, s, cls, inner) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="${cls}">${inner}</g></g>`;
const heart = (x, y, s, fill, cls = '') => deco(x, y, s, cls, `<path d="M0 -6C-3-11-12-10-12-3c0 6 8 11 12 15 4-4 12-9 12-15 0-7-9-8-12-3z" fill="${fill}"/>`);
const sparkle = (x, y, s, fill, cls = '') => deco(x, y, s, cls, `<path d="M0-10C1-3 3-1 10 0 3 1 1 3 0 10-1 3-3 1-10 0-3-1-1-3 0-10z" fill="${fill}"/>`);
const star = (x, y, s, fill, cls = '') => deco(x, y, s, cls, `<path d="m0-10 2.9 6 6.6.9-4.8 4.6 1.2 6.5L0 4.9-5.9 8l1.2-6.5-4.8-4.6 6.6-.9z" fill="${fill}"/>`);
const cloud = (x, y, s, cls = '') => deco(x, y, s, cls, '<path d="M-30 10a14 14 0 0 1 4-27 20 20 0 0 1 37-4 15 15 0 0 1 20 16 11 11 0 0 1-3 21h-54a6 6 0 0 1-4-6z" fill="#fff" opacity=".95"/>');

export function heroArt() {
  return svg(`<svg viewBox="0 0 520 470" role="img" aria-label="A pastel game controller with a heart, two cute animal friends, floating hearts and stars">
  <defs>
    <radialGradient id="hero-bg" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#F4EDFF"/><stop offset="1" stop-color="#FDE6EF"/></radialGradient>
    <linearGradient id="hero-ctrl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FAC6DA"/><stop offset=".6" stop-color="#E2C8F3"/><stop offset="1" stop-color="#C9B9F5"/></linearGradient>
    <linearGradient id="hero-shine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <filter id="hero-sh" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="14" stdDeviation="14" flood-color="#65456F" flood-opacity=".22"/></filter>
  </defs>
  <ellipse cx="260" cy="240" rx="240" ry="215" fill="url(#hero-bg)"/>
  <circle cx="420" cy="110" r="46" fill="#AEE7D5" opacity=".45"/><circle cx="90" cy="360" r="38" fill="#FFE0A8" opacity=".55"/><circle cx="96" cy="120" r="24" fill="#A9D7F5" opacity=".5"/>
  ${cloud(110, 92, 1.1, 'floaty d1')}${cloud(420, 330, .9, 'floaty d2')}${cloud(400, 60, .6, 'floaty d3')}
  <g filter="url(#hero-sh)" class="floaty">
    <path d="M110 210c0-38 26-62 66-62h168c40 0 66 24 66 62v52c0 62-26 104-66 104-30 0-44-20-58-44h-52c-14 24-28 44-58 44-40 0-66-42-66-104z" fill="url(#hero-ctrl)"/>
    <path d="M128 206c0-28 20-44 50-44h164c30 0 50 16 50 44v8H128z" fill="url(#hero-shine)" opacity=".7"/>
    <path d="M185 268c-22-16-38-28-38-46 0-12 9-20 20-20 8 0 14 4 18 11 4-7 10-11 18-11 11 0 20 8 20 20 0 18-16 30-38 46z" fill="#fff"/>
    <circle cx="340" cy="208" r="13" fill="#AEE7D5"/><circle cx="368" cy="234" r="13" fill="#FFE0A8"/><circle cx="312" cy="234" r="13" fill="#A9D7F5"/><circle cx="340" cy="260" r="13" fill="#F7B8D0" stroke="#fff" stroke-width="3"/>
    <rect x="238" y="214" width="20" height="9" rx="4.5" fill="#65456F" opacity=".45"/><rect x="264" y="214" width="20" height="9" rx="4.5" fill="#65456F" opacity=".45"/>
  </g>
  <g transform="translate(92 402)">
    <ellipse cx="0" cy="40" rx="46" ry="8" fill="#65456F" opacity=".1"/>
    <path d="M-20-58c-8-30 2-46 10-44 8 2 10 22 6 44zM20-58c8-30-2-46-10-44-8 2-10 22-6 44z" fill="#fff" stroke="#F7B8D0" stroke-width="3"/>
    <path d="M-15-60c-4-18 0-30 4-29 4 1 5 14 3 29zM15-60c4-18 0-30-4-29-4 1-5 14-3 29z" fill="#F7B8D0"/>
    <circle cx="0" cy="-20" r="42" fill="#fff" stroke="#F7B8D0" stroke-width="3"/>
    <circle cx="-14" cy="-24" r="4.5" fill="#353044"/><circle cx="14" cy="-24" r="4.5" fill="#353044"/>
    <ellipse cx="-24" cy="-12" rx="7" ry="4.5" fill="#F7B8D0"/><ellipse cx="24" cy="-12" rx="7" ry="4.5" fill="#F7B8D0"/>
    <path d="M-6-12q6 6 12 0" stroke="#353044" stroke-width="3" fill="none" stroke-linecap="round"/>
    <rect x="-26" y="14" width="52" height="24" rx="12" fill="#A9D7F5"/><circle cx="-12" cy="26" r="4" fill="#fff"/><circle cx="12" cy="26" r="4" fill="#65456F" opacity=".5"/>
  </g>
  <g transform="translate(430 404)">
    <ellipse cx="0" cy="38" rx="46" ry="8" fill="#65456F" opacity=".1"/>
    <circle cx="-30" cy="-52" r="15" fill="#FFD9A0"/><circle cx="30" cy="-52" r="15" fill="#FFD9A0"/><circle cx="-30" cy="-52" r="7" fill="#F7B8D0"/><circle cx="30" cy="-52" r="7" fill="#F7B8D0"/>
    <circle cx="0" cy="-20" r="42" fill="#FFE0A8"/>
    <ellipse cx="0" cy="-8" rx="16" ry="12" fill="#FFF4E8"/><ellipse cx="0" cy="-13" rx="5" ry="3.5" fill="#353044"/>
    <circle cx="-15" cy="-26" r="4.5" fill="#353044"/><circle cx="15" cy="-26" r="4.5" fill="#353044"/>
    <ellipse cx="-27" cy="-12" rx="7" ry="4.5" fill="#F7B8D0"/><ellipse cx="27" cy="-12" rx="7" ry="4.5" fill="#F7B8D0"/>
    <path d="M-5-3q5 5 10 0" stroke="#353044" stroke-width="3" fill="none" stroke-linecap="round"/>
    <rect x="-26" y="12" width="52" height="24" rx="12" fill="#C9B9F5"/><circle cx="-12" cy="24" r="4" fill="#fff"/><circle cx="12" cy="24" r="4" fill="#65456F" opacity=".5"/>
  </g>
  ${heart(260, 92, 1.6, '#F39BBE', 'floaty')}${heart(440, 200, 1.1, '#C9B9F5', 'floaty d2')}${heart(70, 250, 1, '#F7B8D0', 'floaty d1')}${heart(330, 420, .8, '#F39BBE', 'floaty d3')}
  ${star(188, 70, 1.2, '#FFCB73', 'twinkle')}${star(480, 280, .9, '#FFCB73', 'twinkle d1')}${star(40, 180, .8, '#A9D7F5', 'twinkle d2')}
  ${sparkle(360, 120, 1.1, '#C9B9F5', 'twinkle d1')}${sparkle(150, 300, .8, '#AEE7D5', 'twinkle')}${sparkle(470, 150, .7, '#F7B8D0', 'twinkle d2')}${sparkle(250, 440, .9, '#FFCB73', 'twinkle d1')}
  </svg>`);
}

// ---------- per-game cover motifs (viewBox 320x180, centred on 160,92) ----------
const MOTIFS = {
  'tic-tac-toe': () => `<g transform="translate(110 42)"><rect width="100" height="100" rx="20" fill="#fff"/>
    <path d="M36 12v76M64 12v76M12 36h76M12 64h76" stroke="#E9DDF5" stroke-width="5" stroke-linecap="round"/>
    <path d="M17 17l13 13M30 17L17 30" stroke="#F39BBE" stroke-width="6" stroke-linecap="round"/>
    <circle cx="50" cy="50" r="8" fill="none" stroke="#AE98EE" stroke-width="6"/>
    <path d="M73 73l13 13M86 73L73 86" stroke="#F39BBE" stroke-width="6" stroke-linecap="round"/>
    <circle cx="79" cy="23" r="8" fill="none" stroke="#AE98EE" stroke-width="6"/></g>`,
  'connect-four': () => {
    const cells = [];
    const map = ['....', '.p..', 'sps.', 'pssp'];
    map.forEach((row, r) => [...row].forEach((c, k) => cells.push(`<circle cx="${22 + k * 26}" cy="${22 + r * 26}" r="10" fill="${c === 'p' ? '#F39BBE' : c === 's' ? '#7DC1EF' : '#F5EFFA'}"/>`)));
    return `<g transform="translate(103 34)"><rect width="114" height="114" rx="20" fill="#65456F"/>${cells.join('')}</g>`;
  },
  'rock-paper-scissors': () => ['✊', '✋', '✌️'].map((e, i) => `<g transform="translate(${92 + i * 68} ${92 + (i === 1 ? -14 : 6)}) rotate(${(i - 1) * 10})"><circle r="30" fill="#fff"/><text y="12" text-anchor="middle" font-size="34" ${EMOJI_FONT}>${e}</text></g>`).join(''),
  'memory-match': () => `<g transform="translate(160 96)">
    <g transform="rotate(-14) translate(-74 -46)"><rect width="62" height="84" rx="14" fill="#F7B8D0"/><text x="31" y="52" text-anchor="middle" font-size="22" ${EMOJI_FONT}>💗</text></g>
    <g transform="rotate(12) translate(14 -46)"><rect width="62" height="84" rx="14" fill="#C9B9F5"/><text x="31" y="52" text-anchor="middle" font-size="22" ${EMOJI_FONT}>💗</text></g>
    <g transform="translate(-31 -50)"><rect width="62" height="84" rx="14" fill="#fff"/><text x="31" y="54" text-anchor="middle" font-size="34" ${EMOJI_FONT}>🍓</text></g></g>`,
  'reaction-race': () => `<g transform="translate(160 92)"><circle r="54" fill="#7FE0B9"/><circle r="54" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="8 10"/>
    <path d="M6-36-22 6h18l-6 32 30-44H2z" fill="#fff"/></g>`,
  'truth-or-dare': () => `<g transform="translate(160 96)">
    <g transform="rotate(-10) translate(-86 -44)"><rect width="84" height="96" rx="16" fill="#A9D7F5"/><text x="42" y="56" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="17" fill="#245E86">TRUTH</text></g>
    <g transform="rotate(10) translate(2 -50)"><rect width="84" height="96" rx="16" fill="#F7B8D0"/><text x="42" y="56" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="17" fill="#8F2E55">DARE</text></g></g>`,
  'would-you-rather': () => `<g transform="translate(160 92)">
    <rect x="-130" y="-30" width="104" height="60" rx="30" fill="#fff"/><text x="-78" y="10" text-anchor="middle" font-size="28" ${EMOJI_FONT}>🏖️</text>
    <rect x="26" y="-30" width="104" height="60" rx="30" fill="#fff"/><text x="78" y="10" text-anchor="middle" font-size="28" ${EMOJI_FONT}>🏔️</text>
    <circle r="20" fill="#65456F"/><text y="6" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="15" fill="#fff">or</text></g>`,
  'who-knows-better': () => `<g transform="translate(160 92)">
    <path d="M-110-40h86a14 14 0 0 1 14 14v34a14 14 0 0 1-14 14h-56l-18 16v-16h-12a14 14 0 0 1-14-14v-34a14 14 0 0 1 14-14z" fill="#fff"/><text x="-60" y="2" text-anchor="middle" font-size="30" ${EMOJI_FONT}>💭</text>
    <path d="M24-24h86a14 14 0 0 1 14 14v34a14 14 0 0 1-14 14h-12v16l-18-16h-56a14 14 0 0 1-14-14v-34a14 14 0 0 1 14-14z" fill="#fff"/><text x="68" y="18" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="34" fill="#F39BBE">?!</text></g>`,
  'emoji-riddles': () => `<g transform="translate(160 92)"><rect x="-108" y="-38" width="216" height="76" rx="38" fill="#fff"/>
    <text x="-20" y="12" text-anchor="middle" font-size="34" ${EMOJI_FONT}>🦁👑</text><text x="70" y="12" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="32" fill="#AE98EE">= ?</text></g>`,
  'word-scramble': () => [...'LOVE'].map((l, i) => `<g transform="translate(${88 + i * 48} ${92 + (i % 2 ? 10 : -8)}) rotate(${[-8, 6, -4, 9][i]})"><rect x="-21" y="-24" width="42" height="48" rx="11" fill="#fff"/><text y="11" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="28" fill="${['#F39BBE', '#AE98EE', '#7DC1EF', '#7FD6BB'][i]}">${'VLEO'[i]}</text></g>`).join(''),
};

export function gameArt(game) {
  const cat = CATEGORY_MAP[game.category];
  const id = nid(`ga-${game.id}`);
  const motif = MOTIFS[game.id]?.() ||
    `<circle cx="160" cy="92" r="50" fill="#140A1F" fill-opacity=".55" stroke="#fff" stroke-opacity=".55" stroke-width="2.5"/><circle cx="160" cy="92" r="58" fill="none" stroke="${cat.color}" stroke-opacity=".6" stroke-width="1.5" stroke-dasharray="3 7"/><text x="160" y="110" text-anchor="middle" font-size="50" ${EMOJI_FONT}>${game.emoji}</text>`;
  return svg(`<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${game.name} artwork">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${cat.tint}"/><stop offset="1" stop-color="${cat.color}"/></linearGradient></defs>
    <rect width="320" height="180" fill="url(#${id})"/>
    <circle cx="282" cy="18" r="58" fill="#fff" opacity=".1"/><circle cx="26" cy="168" r="46" fill="#fff" opacity=".08"/>
    ${sparkle(40, 36, .9, '#fff')}${sparkle(286, 140, .7, '#fff')}${heart(268, 44, .6, '#fff')}${star(52, 128, .6, '#fff')}
    <g style="filter: drop-shadow(0 0 14px rgba(255,46,136,.45))">${motif}</g>
  </svg>`);
}
