import { NextResponse } from 'next/server';
import { createAdminClient } from '../../../../../utils/supabase/admin';
import {
  maskEmail,
  validateForgotPasswordLookupInput,
} from '../../../../../features/auth/server/validation';
import { isCrossOrigin, jsonError, readJson } from '../../../../../features/auth/server/shared';

const IP_WINDOW_MS = 10 * 60 * 1000;
const IP_MAX_REQUESTS = 15;
const ipHits = new Map<string, number[]>();

function isIpRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (ipHits.get(ip) || []).filter((t) => now - t < IP_WINDOW_MS);
  recent.push(now);
  ipHits.set(ip, recent);
  return recent.length > IP_MAX_REQUESTS;
}

/**
 * POST /api/auth/forgot-password/lookup
 * Body: { username }
 *
 * Mengembalikan clue email dalam bentuk tersamarkan (misal: f****@g****.com)
 * berdasarkan username yang dimasukkan di halaman login.
 * Tidak pernah mengembalikan alamat email mentah.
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

  const parsed = validateForgotPasswordLookupInput(await readJson(request));
  if (!parsed.ok) {
    return jsonError(400, parsed.error);
  }

  const { username } = parsed.data;

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch (err) {
    console.error('[auth/forgot-password/lookup] Supabase admin client init failed:', (err as Error).message);
    return jsonError(500, 'Authentication service is currently unavailable.');
  }

  const { data: userRow, error: lookupErr } = await admin
    .from('users')
    .select('email, account_status')
    .eq('username', username)
    .maybeSingle();

  if (lookupErr) {
    console.error('[auth/forgot-password/lookup] user lookup failed:', lookupErr.code, lookupErr.message);
    return jsonError(500, 'An error occurred on the server. Please try again.');
  }

  if (!userRow) {
    return jsonError(404, 'Username not found.');
  }

  if (userRow.account_status === 'suspended') {
    return jsonError(403, 'Your account has been suspended by an Administrator.');
  }

  return NextResponse.json({
    success: true,
    maskedEmail: maskEmail(userRow.email),
  });
}
