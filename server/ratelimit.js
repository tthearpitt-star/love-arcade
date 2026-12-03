// In-memory sliding-window rate limiter. One process = one source of truth,
// which matches the single-instance Render deployment. (For multiple
// instances, swap this for Redis/Render Key Value with the same interface.)
const buckets = new Map();

export function rateLimit(key, max, windowMs) {
  const t = Date.now();
  let hits = buckets.get(key);
  if (!hits) { hits = []; buckets.set(key, hits); }
  while (hits.length && hits[0] <= t - windowMs) hits.shift();
  if (hits.length >= max) {
    return { ok: false, retryAfter: Math.ceil((hits[0] + windowMs - t) / 1000) };
  }
  hits.push(t);
  return { ok: true, remaining: max - hits.length };
}

export function resetLimit(key) { buckets.delete(key); }

setInterval(() => {
  const t = Date.now();
  for (const [k, hits] of buckets) {
    if (!hits.length || hits[hits.length - 1] < t - 3600_000) buckets.delete(k);
  }
}, 60_000).unref();
