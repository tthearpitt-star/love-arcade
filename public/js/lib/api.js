export class ApiError extends Error {
  constructor(message, status, code) { super(message); this.status = status; this.code = code; }
}

// The free server naps when idle; if a request is slow, say so instead of looking frozen.
let pending = 0, slowTimer = 0;
function wakeBanner(show) {
  let el = document.getElementById('wake');
  if (!show) { if (el) { el.classList.add('out'); setTimeout(() => el.remove(), 300); } return; }
  if (el) return;
  el = document.createElement('div');
  el.id = 'wake'; el.className = 'wake-banner'; el.setAttribute('role', 'status');
  el.innerHTML = '<span class="wake-cup">☕</span><span><b>Waking up the arcade…</b><br><small>Our little server naps when nobody\'s playing. Up to a minute!</small></span>';
  document.body.append(el);
}
const slowStart = () => { if (++pending === 1) slowTimer = setTimeout(() => wakeBanner(true), 2500); };
const slowEnd = () => { if (--pending <= 0) { pending = 0; clearTimeout(slowTimer); wakeBanner(false); } };

export async function api(path, { method = 'GET', body } = {}) {
  slowStart();
  try { return await request(path, method, body); } finally { slowEnd(); }
}

async function request(path, method, body) {
  let res;
  try {
    res = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : {},
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('You seem to be offline. Check your connection and try again.', 0, 'network');
  }
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) throw new ApiError(data?.error || `Request failed (${res.status})`, res.status, data?.code);
  return data;
}

export const get = (p) => api(p);
export const post = (p, body = {}) => api(p, { method: 'POST', body });
export const patch = (p, body = {}) => api(p, { method: 'PATCH', body });
export const put = (p, body = {}) => api(p, { method: 'PUT', body });
export const del = (p) => api(p, { method: 'DELETE' });
