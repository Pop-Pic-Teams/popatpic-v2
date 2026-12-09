import crypto from 'crypto';

const RESET_TOKEN_TTL_MS = 10 * 60 * 1000; // 10 menit
const consumedJtis = new Map<string, number>();

interface ResetTokenPayload {
  uid: string;
  email: string;
  jti: string;
  exp: number;
}

function getSigningKey(secretOverride?: string): Buffer {
  const secret = (secretOverride ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim();
  if (!secret) {
    throw new Error('Missing signing secret for password reset token.');
  }
  return crypto.createHash('sha256').update(`popatpic-reset:${secret}`).digest();
}

function purgeExpiredJtis(now: number): void {
  for (const [jti, exp] of consumedJtis.entries()) {
    if (exp <= now) {
      consumedJtis.delete(jti);
    }
  }
}

export function createPasswordResetToken(
  userId: string,
  email: string,
  secretOverride?: string
): string {
  const payload: ResetTokenPayload = {
    uid: userId,
    email: email.trim().toLowerCase(),
    jti: crypto.randomUUID(),
    exp: Date.now() + RESET_TOKEN_TTL_MS,
  };

  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningKey(secretOverride))
    .update(encodedPayload)
    .digest('base64url');

  return `${encodedPayload}.${sig}`;
}

export type VerifyResetTokenResult =
  | { ok: true; userId: string; email: string; jti: string; exp: number }
  | { ok: false; error: string };

export function verifyPasswordResetToken(
  token: string,
  expectedEmail: string,
  secretOverride?: string
): VerifyResetTokenResult {
  const invalidError = 'Reset session is invalid or expired. Please verify your OTP again.';
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { ok: false, error: invalidError };
  }

  const [encodedPayload, providedSig] = parts;
  let expectedSig: string;
  try {
    expectedSig = crypto
      .createHmac('sha256', getSigningKey(secretOverride))
      .update(encodedPayload)
      .digest('base64url');
  } catch {
    return { ok: false, error: invalidError };
  }

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return { ok: false, error: invalidError };
  }

  let payload: ResetTokenPayload;
  try {
    payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as ResetTokenPayload;
  } catch {
    return { ok: false, error: invalidError };
  }

  if (
    !payload ||
    typeof payload.uid !== 'string' ||
    typeof payload.email !== 'string' ||
    typeof payload.jti !== 'string' ||
    typeof payload.exp !== 'number'
  ) {
    return { ok: false, error: invalidError };
  }

  const now = Date.now();
  purgeExpiredJtis(now);

  if (payload.exp <= now) {
    return { ok: false, error: invalidError };
  }

  if (payload.email !== expectedEmail.trim().toLowerCase()) {
    return { ok: false, error: invalidError };
  }

  if (consumedJtis.has(payload.jti)) {
    return { ok: false, error: invalidError };
  }

  return {
    ok: true,
    userId: payload.uid,
    email: payload.email,
    jti: payload.jti,
    exp: payload.exp,
  };
}

export function consumePasswordResetToken(jti: string, exp: number): void {
  const now = Date.now();
  purgeExpiredJtis(now);
  if (exp > now) {
    consumedJtis.set(jti, exp);
  }
}
