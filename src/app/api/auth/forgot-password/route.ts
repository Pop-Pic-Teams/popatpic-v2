import { NextResponse } from 'next/server';
import { createAdminClient } from '../../../../utils/supabase/admin';
import { createEphemeralAnonClient } from '../../../../utils/supabase/anon';
import { validateForgotPasswordInput } from '../../../../features/auth/server/validation';
import { isCrossOrigin, jsonError, readJson } from '../../../../features/auth/server/shared';

const IP_WINDOW_MS = 10 * 60 * 1000;
const IP_MAX_REQUESTS = 10;
const EMAIL_COOLDOWN_MS = 60 * 1000;

const ipHits = new Map<string, number[]>();
const emailCooldowns = new Map<string, number>();

function isIpRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (ipHits.get(ip) || []).filter((t) => now - t < IP_WINDOW_MS);
  recent.push(now);
  ipHits.set(ip, recent);
  return recent.length > IP_MAX_REQUESTS;
}

function isEmailOnCooldown(email: string): boolean {
  const last = emailCooldowns.get(email);
  if (!last) return false;
  return Date.now() - last < EMAIL_COOLDOWN_MS;
}

/**
 * POST /api/auth/forgot-password
 * Body: { email }
 *
 * Memicu pengiriman kode OTP reset password melalui Supabase Auth + Custom SMTP.
 * Menggunakan respons generik agar tidak membocorkan status registrasi email.
 */
export async function POST(request: Request) {
  if (isCrossOrigin(request)) {
    return jsonError(403, 'Request denied.');
  }

  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'local';
  if (isIpRateLimited(ip)) {
    return jsonError(429, 'Too many requests. Please try again in a few minutes.');
  }

  const parsed = validateForgotPasswordInput(await readJson(request));
  if (!parsed.ok) {
    return jsonError(400, parsed.error);
  }

  const { email, username } = parsed.data;

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch (err) {
    console.error('[auth/forgot-password] Supabase admin client init failed:', (err as Error).message);
    return jsonError(500, 'Authentication service is currently unavailable.');
  }

  const sentMessage = `OTP code has been sent to ${email}. Please kindly check your inbox or spam mail to receive the OTP code.`;

  if (username) {
    const { data: userRow, error: lookupErr } = await admin
      .from('users')
      .select('id, email, account_status')
      .eq('username', username)
      .maybeSingle();

    if (lookupErr) {
      console.error('[auth/forgot-password] username lookup failed:', lookupErr.code, lookupErr.message);
      return jsonError(500, 'An error occurred on the server. Please try again.');
    }

    if (!userRow) {
      return jsonError(404, 'Username not found.');
    }

    if (userRow.account_status === 'suspended') {
      return jsonError(403, 'Your account has been suspended by an Administrator.');
    }

    if (userRow.email.trim().toLowerCase() !== email) {
      return jsonError(400, 'The email does not match the registered email for this username.');
    }

    if (isEmailOnCooldown(email)) {
      return jsonError(429, 'Please wait 60 seconds before requesting another OTP code.');
    }

    const anon = createEphemeralAnonClient();
    const { error: resetErr } = await anon.auth.resetPasswordForEmail(email);

    if (resetErr) {
      console.error('[auth/forgot-password] resetPasswordForEmail failed:', resetErr.status, resetErr.message);
      if (resetErr.status === 429 || /rate limit/i.test(resetErr.message)) {
        return jsonError(429, 'Too many OTP requests. Please wait a moment before trying again.');
      }
      return jsonError(500, 'Failed to send OTP email. Please try again later.');
    }

    emailCooldowns.set(email, Date.now());
    return NextResponse.json({
      success: true,
      message: sentMessage,
    });
  }

  if (isEmailOnCooldown(email)) {
    return jsonError(429, 'Please wait 60 seconds before requesting another OTP code.');
  }

  const { data: userRow, error: lookupErr } = await admin
    .from('users')
    .select('id, email, account_status')
    .eq('email', email)
    .maybeSingle();

  if (lookupErr) {
    console.error('[auth/forgot-password] user lookup failed:', lookupErr.code, lookupErr.message);
    return jsonError(500, 'An error occurred on the server. Please try again.');
  }

  if (!userRow || userRow.account_status === 'suspended') {
    emailCooldowns.set(email, Date.now());
    return NextResponse.json({ success: true, message: sentMessage });
  }

  const anon = createEphemeralAnonClient();
  const { error: resetErr } = await anon.auth.resetPasswordForEmail(email);

  if (resetErr) {
    console.error('[auth/forgot-password] resetPasswordForEmail failed:', resetErr.status, resetErr.message);
    if (resetErr.status === 429 || /rate limit/i.test(resetErr.message)) {
      return jsonError(429, 'Too many OTP requests. Please wait a moment before trying again.');
    }
    return jsonError(500, 'Failed to send OTP email. Please try again later.');
  }

  emailCooldowns.set(email, Date.now());
  return NextResponse.json({ success: true, message: sentMessage });
}
