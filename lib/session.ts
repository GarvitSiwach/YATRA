import { createHmac, randomBytes, timingSafeEqual } from 'crypto';

export const SESSION_COOKIE_NAME = 'yatra_session';

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

let ephemeralSecret: string | null = null;

function getSessionSecret(): string {
  if (process.env.YATRA_SESSION_SECRET) {
    return process.env.YATRA_SESSION_SECRET;
  }
  // Never fall back to a known secret: anyone could forge sessions with it.
  // An ephemeral per-process secret keeps the app working (sessions simply
  // reset on restart) until YATRA_SESSION_SECRET is set in the environment.
  if (!ephemeralSecret) {
    ephemeralSecret = randomBytes(32).toString('hex');
    console.warn(
      'YATRA_SESSION_SECRET is not set; using an ephemeral session secret. Set it in the environment for stable sessions.'
    );
  }
  return ephemeralSecret;
}

function sign(payload: string): string {
  return createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
}

export function createSessionToken(userId: string): string {
  const expiresAt = Date.now() + SESSION_MAX_AGE_SECONDS * 1000;
  const payload = `${userId}.${expiresAt}`;
  return `${payload}.${sign(payload)}`;
}

export function getSessionUserIdFromToken(token?: string): string | null {
  if (!token) {
    return null;
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }

  const [userId, expiresAtValue, signature] = parts;
  const expiresAt = Number(expiresAtValue);

  if (!userId || !Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    return null;
  }

  const expected = Buffer.from(sign(`${userId}.${expiresAtValue}`));
  const actual = Buffer.from(signature);

  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    return null;
  }

  return userId;
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: SESSION_MAX_AGE_SECONDS
};
