import { createServerClient, type CookieOptions } from '@supabase/ssr';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export function hasSupabaseEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export async function createClient(): Promise<SupabaseClient> {
  const cookieStore = await cookies();

  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(
        cookiesToSet: Array<{
          name: string;
          value: string;
          options: CookieOptions;
        }>
      ) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Called from a Server Component where setting cookies is not permitted.
        }
      },
    },
  });
}

export type AdminAuthResult =
  | {
      ok: true;
      user: User;
      supabase: SupabaseClient;
    }
  | {
      ok: false;
      status: 401 | 403;
      error: string;
      errorResponse: NextResponse;
    };

function buildAuthFailure(status: 401 | 403, error: string): AdminAuthResult {
  return {
    ok: false,
    status,
    error,
    errorResponse: NextResponse.json({ error }, { status }),
  };
}

function isAllowlistedByEnv(email: string | undefined): boolean {
  const raw = process.env.ADMIN_EMAILS;
  if (!raw || !email) return false;
  const normalized = email.trim().toLowerCase();
  const allowlist = raw
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return allowlist.includes(normalized);
}

export async function requireAdminUser(): Promise<AdminAuthResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return buildAuthFailure(401, 'Unauthorized: authentication required.');
  }

  const hasAdminRole = user.app_metadata?.role === 'admin';
  if (hasAdminRole || isAllowlistedByEnv(user.email)) {
    return { ok: true, user, supabase };
  }

  const normalizedEmail = (user.email || '').trim().toLowerCase();
  if (normalizedEmail) {
    const { data: adminRow, error: dbError } = await supabase
      .from('admin_users')
      .select('email')
      .eq('email', normalizedEmail)
      .maybeSingle();

    if (!dbError && adminRow?.email) {
      return { ok: true, user, supabase };
    }
  }

  return buildAuthFailure(403, 'Forbidden: admin access required.');
}
