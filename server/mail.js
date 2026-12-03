import { config } from './config.js';

// Sends email through Resend's HTTP API when RESEND_API_KEY is configured.
// Without a key, the link is written to the server log so the flow can still
// be completed by the operator during development — and the API response is
// identical either way, so attackers can't probe which emails are registered.
export async function sendMail({ to, subject, html, text }) {
  if (!config.resendApiKey) {
    console.log(`[mail] RESEND_API_KEY not set — would send to ${to}: ${subject}\n${text}`);
    return { delivered: false };
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.resendApiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: config.mailFrom, to: [to], subject, html, text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error('[mail] Resend error', res.status, await res.text().catch(() => ''));
    return { delivered: res.ok };
  } catch (e) {
    console.error('[mail] send failed', e.message);
    return { delivered: false };
  }
}

export function resetEmail(link, username) {
  const text = `Hi ${username},\n\nSomeone asked to reset your LOVE ARCADE password. Use this link within 1 hour:\n${link}\n\nIf it wasn't you, you can ignore this email.`;
  const html = `<div style="font-family:Arial,sans-serif;background:#FFF4E8;padding:32px">
  <div style="max-width:480px;margin:auto;background:#fff;border-radius:20px;padding:28px;color:#353044">
    <h1 style="color:#65456F;margin:0 0 12px">LOVE ARCADE 💗</h1>
    <p>Hi ${username.replace(/[<>&"]/g, '')},</p>
    <p>Someone asked to reset your password. This link works for 1 hour:</p>
    <p><a href="${link}" style="display:inline-block;background:#F7B8D0;color:#353044;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:bold">Reset my password</a></p>
    <p style="font-size:13px;color:#6b6478">If it wasn't you, you can safely ignore this email.</p>
  </div></div>`;
  return { subject: 'Reset your LOVE ARCADE password', text, html };
}
