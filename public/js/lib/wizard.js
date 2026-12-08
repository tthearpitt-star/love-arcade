// Hand-drawn SVG wizards for Spell Duel. Every part (robe, skin, hat, staff,
// aura) comes from the player's saved look; villains get an emoji face.
import { svg } from './dom.js';
import { ROBES, AURAS, SKINS, HEROES } from '../shared/spellduel.js';

let uid = 0;
const EMOJI = `font-family="'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif"`;

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => c(v).toString(16).padStart(2, '0')).join('')}`;
}

const HATS = {
  pointy: (c) => `<path d="M33 44 Q60 -14 78 4 Q70 14 70 40 Z" fill="${c}"/><path d="M28 44 Q60 34 92 44 Q60 52 28 44 Z" fill="${shade(c, -0.12)}"/><path d="M64 18l2 5 5 .5-4 3.5 1.2 5-4.2-2.7-4.3 2.7 1.3-5-4-3.5 5-.5z" fill="#FFE45C"/>`,
  hood: (c) => `<path d="M38 62 Q34 30 60 28 Q86 30 82 62 Q78 46 60 44 Q42 46 38 62 Z" fill="${c}"/><path d="M38 62 Q36 76 46 82 L42 66Z M82 62 Q84 76 74 82 L78 66Z" fill="${shade(c, -0.15)}"/>`,
  crown: () => `<path d="M42 42 L44 26 L52 34 L60 20 L68 34 L76 26 L78 42 Z" fill="#FFD23D"/><rect x="42" y="38" width="36" height="6" rx="2" fill="#E8A800"/><circle cx="60" cy="31" r="2.6" fill="#FF3D8B"/><circle cx="50" cy="37" r="1.8" fill="#5BC8FF"/><circle cx="70" cy="37" r="1.8" fill="#4BE39B"/>`,
  horns: () => `<path d="M46 42 Q36 30 40 16 Q44 30 52 38 Z" fill="#E0204F"/><path d="M74 42 Q84 30 80 16 Q76 30 68 38 Z" fill="#E0204F"/><path d="M41 18 Q43 28 50 36" stroke="#FF8FB0" stroke-width="1.4" fill="none"/>`,
  bow: () => `<g transform="translate(74 36) rotate(18)"><path d="M0 0 L-12 -8 L-12 8 Z M0 0 L12 -8 L12 8 Z" fill="#FF3D8B"/><circle r="3.4" fill="#FF8FB8"/></g>`,
  tophat: () => `<rect x="44" y="12" width="32" height="28" rx="3" fill="#1A1424"/><rect x="44" y="32" width="32" height="5" fill="#B0124C"/><rect x="36" y="38" width="48" height="6" rx="3" fill="#120D1A"/>`,
};

const STAFFS = {
  wand: (a) => `<rect x="94" y="62" width="4" height="52" rx="2" fill="#6B4A2E" transform="rotate(14 96 88)"/><g class="wz-tip"><path d="M103 56l2.4 5.6 6 .6-4.6 4 1.4 6-5.2-3.1-5.2 3.1 1.4-6-4.6-4 6-.6z" fill="${a}"/></g>`,
  orb: (a) => `<rect x="96" y="54" width="4.4" height="96" rx="2" fill="#5A3E28"/><g class="wz-tip"><circle cx="98" cy="48" r="9" fill="${a}" opacity=".9"/><circle cx="95" cy="45" r="3" fill="#fff" opacity=".8"/></g>`,
  rose: (a) => `<path d="M98 150 Q94 100 98 60" stroke="#2E8B57" stroke-width="4" fill="none"/><path d="M98 96 q-9 -2 -12 -10 q9 1 12 10Z" fill="#3CB371"/><g class="wz-tip"><circle cx="98" cy="54" r="9" fill="#E0204F"/><path d="M92 52 q6 -8 12 0 q-6 6 -12 0Z" fill="#FF5C8A"/><circle cx="98" cy="54" r="9" fill="none" stroke="${a}" stroke-width="1.5" opacity=".7"/></g>`,
  trident: (a) => `<rect x="96" y="56" width="4" height="94" rx="2" fill="#D4A017"/><g class="wz-tip"><path d="M88 40 v14 q10 8 20 0 v-14 l-3 6 v6 q-4 3 -5 3 v-16 l-2 -4 -2 4 v16 q-1 0 -5 -3 v-6 z" fill="#FFD23D"/><circle cx="98" cy="60" r="3" fill="${a}"/></g>`,
  crystal: (a) => `<rect x="96" y="64" width="4" height="86" rx="2" fill="#7A6A9A"/><g class="wz-tip"><path d="M98 36 L108 52 L98 68 L88 52 Z" fill="${a}" opacity=".9"/><path d="M98 36 L102 52 L98 68 Z" fill="#fff" opacity=".45"/></g>`,
  scythe: (a) => `<rect x="96" y="44" width="4" height="106" rx="2" fill="#2A2238"/><g class="wz-tip"><path d="M100 46 Q122 40 126 62 Q116 50 100 54 Z" fill="#C9D3FF"/><circle cx="98" cy="46" r="3" fill="${a}"/></g>`,
};

export function wizardSVG(look = {}, { hero = 'ember', face = null, flip = false, cls = '' } = {}) {
  const id = `wz${++uid}`;
  const robe = ROBES[look.robe] || ROBES[0];
  const aura = AURAS[look.aura] || AURAS[0];
  const skin = SKINS[look.skin] || SKINS[0];
  const trim = HEROES[hero]?.color || '#FF3D8B';
  const hat = (HATS[look.hat] || HATS.pointy)(robe);
  const staff = (STAFFS[look.staff] || STAFFS.wand)(aura);
  const head = face
    ? `<text x="60" y="66" text-anchor="middle" font-size="30" ${EMOJI}>${face}</text>`
    : `<circle cx="60" cy="56" r="15" fill="${skin}"/><ellipse cx="54.5" cy="56" rx="2" ry="2.6" fill="#1A1424" class="wz-eye"/><ellipse cx="65.5" cy="56" rx="2" ry="2.6" fill="#1A1424" class="wz-eye"/>
       <circle cx="51" cy="61" r="2.6" fill="#FF7BA8" opacity=".55"/><circle cx="69" cy="61" r="2.6" fill="#FF7BA8" opacity=".55"/><path d="M56 63 Q60 66.5 64 63" stroke="#7A2848" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  return svg(`<svg class="wizard ${cls}" viewBox="0 0 130 160" aria-hidden="true" style="--aura:${aura}">
    <defs>
      <radialGradient id="${id}a"><stop offset="0" stop-color="${aura}" stop-opacity=".55"/><stop offset="1" stop-color="${aura}" stop-opacity="0"/></radialGradient>
      <linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(robe, 0.08)}"/><stop offset="1" stop-color="${shade(robe, -0.18)}"/></linearGradient>
    </defs>
    <g ${flip ? 'transform="translate(130 0) scale(-1 1)"' : ''}>
      <ellipse class="wz-aura" cx="60" cy="96" rx="56" ry="62" fill="url(#${id}a)"/>
      <ellipse cx="60" cy="152" rx="34" ry="6" fill="#000" opacity=".35"/>
      <g class="wz-body">
        <path d="M60 70 Q38 72 32 100 L22 150 Q60 158 98 150 L88 100 Q82 72 60 70 Z" fill="url(#${id}r)"/>
        <path d="M22 150 Q60 158 98 150 L96 142 Q60 150 24 142 Z" fill="${trim}"/>
        <path d="M44 98 Q60 104 76 98 L76 104 Q60 110 44 104 Z" fill="${trim}" opacity=".9"/>
        <path d="M60 72 L60 150" stroke="${shade(robe, -0.25)}" stroke-width="1.4" opacity=".5"/>
        <path d="M80 84 Q92 86 98 92" stroke="${shade(robe, -0.05)}" stroke-width="9" stroke-linecap="round" fill="none"/>
        ${staff}
        <circle cx="98" cy="92" r="5" fill="${skin}"/>
        ${head}
        <g class="wz-hat">${hat}</g>
      </g>
    </g>
  </svg>`);
}
