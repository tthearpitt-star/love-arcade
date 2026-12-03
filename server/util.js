import crypto from 'node:crypto';

export const now = () => Date.now();
export const newId = (prefix = '') => prefix + crypto.randomUUID().replace(/-/g, '').slice(0, 20);
export const randomToken = (bytes = 32) => crypto.randomBytes(bytes).toString('base64url');
export const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
export const randInt = (max) => crypto.randomInt(max); // [0, max)
export const pick = (arr) => arr[randInt(arr.length)];

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function sample(arr, n) { return shuffle(arr).slice(0, n); }

export const dayKey = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);

export class HttpError extends Error {
  constructor(status, message, code) { super(message); this.status = status; this.code = code; }
}

// Normalise free-text answers for fair comparisons ("The Lion King!" == "lion king")
export function normalizeAnswer(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\b(the|a|an)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshtein(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

// Accepts an answer when it matches any alias exactly, or with one typo for longer answers.
export function answerMatches(guess, answers) {
  const g = normalizeAnswer(guess);
  if (!g) return false;
  return answers.some((a) => {
    const t = normalizeAnswer(a);
    if (g === t || g.replace(/ /g, '') === t.replace(/ /g, '')) return true;
    const allowed = t.length >= 10 ? 2 : t.length >= 5 ? 1 : 0;
    return allowed > 0 && levenshtein(g, t) <= allowed;
  });
}

export function clampStr(s, max) { return String(s ?? '').slice(0, max); }
