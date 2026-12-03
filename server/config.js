const env = process.env;

export const config = {
  port: Number(env.PORT || 3000),
  isProd: env.NODE_ENV === 'production',
  // Public base URL used in invitation and password-reset links.
  // Render sets RENDER_EXTERNAL_URL automatically.
  appUrl: (env.APP_URL || env.RENDER_EXTERNAL_URL || '').replace(/\/$/, ''),
  databaseUrl: env.DATABASE_URL || '',
  sqlitePath: env.SQLITE_PATH || './data/love-arcade.db',
  resendApiKey: env.RESEND_API_KEY || '',
  mailFrom: env.MAIL_FROM || 'LOVE ARCADE <onboarding@resend.dev>',
  // Extra allowed WebSocket/HTTP origins (comma separated), e.g. a custom domain.
  allowedOrigins: (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
  sessionDays: 30,
  roomLifetimeHours: Number(env.ROOM_LIFETIME_HOURS || 24),
  roomIdleCloseMinutes: Number(env.ROOM_IDLE_CLOSE_MINUTES || 120),
  reconnectGraceSeconds: 120,
};
