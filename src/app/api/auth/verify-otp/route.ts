import { NextResponse } from 'next/server';
import { createAdminClient } from '../../../../utils/supabase/admin';
import { createEphemeralAnonClient } from '../../../../utils/supabase/anon';
import { validateVerifyOtpInput } from '../../../../features/auth/server/validation';
import { createPasswordResetToken } from '../../../../features/auth/server/reset-token';
import { isCrossOrigin, jsonError, readJson } from '../../../../features/auth/server/shared';

const IP_WINDOW_MS = 10 * 60 * 1000;
const IP_MAX_ATTEMPTS = 15;
const ipHits = new Map<string, number[]>();

function isIpRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (ipHits.get(ip) || []).filter((t) => now - t < IP_WINDOW_MS);
  recent.push(now);
  ipHits.set(ip, recent);
  return recent.length > IP_MAX_ATTEMPTS;
}

/**
 * POST /api/auth/verify-otp
 * Body: { email, otp }
 *
 * Memverifikasi kode OTP recovery 6 digit sebelum pengguna diizinkan mengubah kata sandi.
 * Mengembalikan resetToken sekali pakai jika kode cocok, atau 400 jika kode salah.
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

  const parsed = validateVerifyOtpInput(await readJson(request));
  if (!parsed.ok) {
    return jsonError(400, parsed.error);
  }

  const { email, otp } = parsed.data;

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch (err) {
    console.error('[auth/verify-otp] Supabase admin client init failed:', (err as Error).message);
    return jsonError(500, 'Authentication service is currently unavailable.');
  }

  const { data: userRow, error: lookupErr } = await admin
    .from('users')
    .select('id, account_status')
    .eq('email', email)
    .maybeSingle();

  if (lookupErr) {
    console.error('[auth/verify-otp] user lookup failed:', lookupErr.code, lookupErr.message);
    return jsonError(500, 'An error occurred on the server. Please try again.');
  }

  if (!userRow) {
    return jsonError(400, 'The OTP code is wrong. Please try again.');
  }

  if (userRow.account_status === 'suspended') {
    return jsonError(403, 'Your account has been suspended by an Administrator.');
  }

  const anon = createEphemeralAnonClient();
  const { data: verifyData, error: verifyErr } = await anon.auth.verifyOtp({
    email,
    token: otp,
    type: 'recovery',
  });

  await anon.auth.signOut().catch(() => {});

  if (verifyErr || !verifyData?.user) {
    return jsonError(400, 'The OTP code is wrong. Please try again.');
  }

  let resetToken: string;
  try {
    resetToken = createPasswordResetToken(verifyData.user.id, email);
  } catch (err) {
    console.error('[auth/verify-otp] resetToken creation failed:', (err as Error).message);
    return jsonError(500, 'Authentication service is currently unavailable.');
  }

  return NextResponse.json({
    success: true,
    resetToken,
    message: 'OTP code verified! Please enter your new password.',
  });
}
