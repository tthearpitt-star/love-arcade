import { z } from 'zod';
import { ANIMALS, AVATAR_COLORS } from '../public/js/shared/cosmetics.js';
import { HttpError } from './util.js';

const animal = z.enum(Object.keys(ANIMALS));
const color = z.enum(Object.keys(AVATAR_COLORS));

export const avatarInput = z.object({ animal, color }).strict();

const username = z.string().trim()
  .min(3, 'Username must be at least 3 characters')
  .max(20, 'Username must be at most 20 characters')
  .regex(/^[\p{L}\p{N}_.\- ]+$/u, 'Use letters, numbers, spaces, dots, dashes or underscores');

const nickname = z.string().trim()
  .min(2, 'Nickname must be at least 2 characters')
  .max(20, 'Nickname must be at most 20 characters')
  .regex(/^[\p{L}\p{N}\p{Emoji_Presentation}_.\- ']+$/u, 'Nickname has unsupported characters');

const email = z.string().trim().toLowerCase().max(254).email('Enter a valid email address');
const password = z.string().min(8, 'Password must be at least 8 characters').max(128, 'Password is too long');

export const schemas = {
  signup: z.object({ email, password, username, avatar: avatarInput }),
  login: z.object({ email, password: z.string().min(1).max(128) }),
  forgot: z.object({ email }),
  reset: z.object({ token: z.string().min(20).max(200), password }),
  upgrade: z.object({ email, password, username }),
  changePassword: z.object({ current: z.string().min(1).max(128), next: password }),
  profile: z.object({
    username: username.optional(),
    avatar: avatarInput.optional(),
    bio: z.string().trim().max(140).optional(),
  }),
  createRoom: z.object({ gameId: z.string().max(40).optional() }),
  joinPreview: z.object({ token: z.string().max(200).optional(), code: z.string().max(20).optional() })
    .refine((v) => v.token || v.code, 'Provide an invitation link or room code'),
  join: z.object({
    token: z.string().max(200).optional(),
    code: z.string().max(20).optional(),
    nickname: nickname.optional(),
    avatar: avatarInput.optional(),
  }).refine((v) => v.token || v.code, 'Provide an invitation link or room code'),
  shopBuy: z.object({ itemId: z.string().max(40) }),
  shopEquip: z.object({ slot: z.enum(['accessory', 'frame', 'theme']), itemId: z.string().max(40).nullable() }),
  customQuestion: z.object({ kind: z.enum(['truth', 'dare']), text: z.string().trim().min(5).max(200) }),
};

export function parse(schema, data) {
  const r = schema.safeParse(data ?? {});
  if (!r.success) {
    const first = r.error.issues[0];
    throw new HttpError(400, first?.message || 'Invalid input', 'invalid_input');
  }
  return r.data;
}

// WebSocket message schemas
const aid = z.string().min(1).max(40);
export const wsSchemas = {
  chat: z.object({ t: z.literal('chat'), body: z.string().trim().min(1).max(300), cid: z.string().max(40).optional() }),
  react: z.object({ t: z.literal('react'), messageId: z.string().max(40), emoji: z.string().min(1).max(8) }),
  burst: z.object({ t: z.literal('burst'), emoji: z.string().min(1).max(8) }),
  typing: z.object({ t: z.literal('typing') }),
  select: z.object({ t: z.literal('select'), gameId: z.string().max(40), options: z.record(z.any()).optional() }),
  options: z.object({ t: z.literal('options'), options: z.record(z.any()) }),
  consent: z.object({ t: z.literal('consent'), pack: z.enum(['midnight', 'spicy', 'wild']), on: z.boolean() }),
  ready: z.object({ t: z.literal('ready'), ready: z.boolean() }),
  start: z.object({ t: z.literal('start') }),
  action: z.object({ t: z.literal('action'), aid, action: z.object({ type: z.string().max(30) }).passthrough() }),
  rematch: z.object({ t: z.literal('rematch') }),
  lobby: z.object({ t: z.literal('lobby') }),
  kick: z.object({ t: z.literal('kick') }),
  block: z.object({ t: z.literal('block'), blocked: z.boolean() }),
  report: z.object({ t: z.literal('report'), messageId: z.string().max(40).optional(), reason: z.string().trim().min(3).max(300) }),
  custom: z.object({ t: z.literal('custom'), kind: z.enum(['truth', 'dare']), text: z.string().trim().min(5).max(200) }),
  ping: z.object({ t: z.literal('ping'), ts: z.number().optional() }),
};
