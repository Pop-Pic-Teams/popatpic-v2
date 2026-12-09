import dns from 'dns';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';

try {
  dns.setDefaultResultOrder('ipv4first');
} catch {
  // Ignore if unsupported
}

/**
 * Ephemeral server-side Supabase anon client with implicit flow and no cookie/session persistence.
 * Intended for stateless OTP recovery flows (`resetPasswordForEmail` / `verifyOtp`).
 */
export function createEphemeralAnonClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        flowType: 'implicit',
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    }
  );
}
