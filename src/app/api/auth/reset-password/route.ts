import { NextResponse } from 'next/server';
import { createAdminClient } from '../../../../utils/supabase/admin';
import { validateResetPasswordInput } from '../../../../features/auth/server/validation';
import {
  consumePasswordResetToken,
  verifyPasswordResetToken,
} from '../../../../features/auth/server/reset-token';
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
 * POST /api/auth/reset-password
 * Body: { email, resetToken, newPassword }
 *
 * Memperbarui kata sandi pengguna setelah kode OTP diverifikasi oleh /api/auth/verify-otp.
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

  const parsed = validateResetPasswordInput(await readJson(request));
  if (!parsed.ok) {
    return jsonError(400, parsed.error);
  }

  const { email, resetToken, newPassword } = parsed.data;

  const verified = verifyPasswordResetToken(resetToken, email);
  if (!verified.ok) {
    return jsonError(400, verified.error);
  }

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch (err) {
    console.error('[auth/reset-password] Supabase admin client init failed:', (err as Error).message);
    return jsonError(500, 'Authentication service is currently unavailable.');
  }

  const { data: userRow, error: lookupErr } = await admin
    .from('users')
    .select('id, account_status')
    .eq('id', verified.userId)
    .maybeSingle();

  if (lookupErr) {
    console.error('[auth/reset-password] user lookup failed:', lookupErr.code, lookupErr.message);
    return jsonError(500, 'An error occurred on the server. Please try again.');
  }

  if (!userRow) {
    return jsonError(400, 'Reset session is invalid or expired. Please verify your OTP again.');
  }

  if (userRow.account_status === 'suspended') {
    return jsonError(403, 'Your account has been suspended by an Administrator.');
  }

  const { error: updateErr } = await admin.auth.admin.updateUserById(verified.userId, {
    password: newPassword,
  });

  if (updateErr) {
    console.error('[auth/reset-password] updateUserById failed:', updateErr.status, updateErr.message);
    return jsonError(
      500,
      'Failed to update password. Please try again with a different password that contains lowercase, uppercase, number, and symbol.'
    );
  }

  consumePasswordResetToken(verified.jti, verified.exp);

  return NextResponse.json({
    success: true,
    message: 'Password reset successful! Please sign in with your new password.',
  });
}
