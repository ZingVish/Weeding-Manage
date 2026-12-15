'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Crown, Loader2, Lock, Mail } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/admin';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(signInError.message || 'Invalid email or password.');
        return;
      }

      const safeNext = nextPath.startsWith('/admin') ? nextPath : '/admin';
      router.push(safeNext);
      router.refresh();
    } catch {
      setError('Unable to sign in right now. Please check your configuration.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="royal-card rounded-[2rem] max-w-md w-full overflow-hidden animate-royal-fade-up">
      <div className="h-1.5 w-full royal-gold-shimmer" />

      <div className="royal-hero-pattern px-7 py-8 text-center text-[#FAF5EC] relative">
        <div className="pointer-events-none absolute inset-3 rounded-2xl border border-[#C9A227]/20" />
        <div className="relative z-10 space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-white/10 border border-[#C9A227]/45 text-[#E6C667] flex items-center justify-center mx-auto shadow-inner">
            <Crown className="w-6 h-6" />
          </div>
          <h1 className="text-3xl font-semibold text-white font-display pt-1">
            Host &amp; Admin Portal
          </h1>
          <p className="text-xs text-[#F3E5AB]/80 max-w-xs mx-auto leading-relaxed">
            Sign in to manage guests, event permissions, rooms, Shagun, and
            wedding budget
          </p>
        </div>
      </div>

      <div className="p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs sm:text-sm text-rose-800">
              {error}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5A0B15] mb-1.5">
              Admin Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#9E7B16] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="host@example.com"
                className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-[#C9A227]/40 bg-[#FAF5EC]/70 text-sm transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5A0B15] mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#9E7B16] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                required
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-[#C9A227]/40 bg-[#FAF5EC]/70 text-sm transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-[#5A0B15] via-[#6B0F1A] to-[#7D1220] text-[#FAF5EC] font-semibold text-sm shadow-lg shadow-[#6B0F1A]/20 hover:brightness-110 transition disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#E6C667]" />
                <span>Signing In...</span>
              </>
            ) : (
              'Sign In to Dashboard'
            )}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-[#C9A227]/20 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B0F1A]/80 hover:text-[#3D070E] transition"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#9E7B16]" />
            Return to Guest Invitation Lookup
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-[#FAF5EC] royal-mandala-bg">
      <Suspense
        fallback={
          <div className="royal-card rounded-3xl max-w-md w-full p-8 text-center text-sm text-[#23140E]/70">
            Loading sign-in form...
          </div>
        }
      >
        <AdminLoginForm />
      </Suspense>
    </main>
  );
}
