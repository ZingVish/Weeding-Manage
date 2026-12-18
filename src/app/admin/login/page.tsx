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
    <div className="heritage-frame max-w-md w-full overflow-hidden animate-royal-fade-up">
      <div className="emerald-band px-7 py-9 text-center text-[#FDFBF4] relative">
        <div className="pointer-events-none absolute inset-3 border border-[#D4BA7A]/25" />
        <div className="relative z-10 space-y-2.5">
          <div className="w-11 h-11 border border-[#D4BA7A]/45 bg-[#0B221B]/60 text-[#D4BA7A] flex items-center justify-center mx-auto">
            <Crown className="w-5 h-5" />
          </div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#CBB57C] pt-1">
            Wedding Command Center
          </p>
          <h1 className="text-4xl font-script text-[#EFE4BE]">
            Host &amp; Admin Portal
          </h1>
          <p className="text-xs text-[#E6E2D5]/75 max-w-xs mx-auto leading-relaxed">
            Sign in to manage guests, event permissions, rooms, Shagun,
            checklist, and budget
          </p>
        </div>
      </div>

      <div className="p-6 sm:p-8 bg-white">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs sm:text-sm text-rose-800">
              {error}
            </div>
          )}

          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#927741] mb-1.5">
              Admin Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#927741] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="host@example.com"
                className="w-full pl-10 pr-3.5 py-3 border border-[#E3DAC2] bg-[#FDFBF4] text-sm transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#927741] mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#927741] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                required
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3.5 py-3 border border-[#E3DAC2] bg-[#FDFBF4] text-sm transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 py-3.5 border border-[#183D32] bg-[#183D32] text-[#FDFBF4] text-xs font-semibold uppercase tracking-[0.2em] hover:bg-[#0E221C] transition disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#D4BA7A]" />
                <span>Signing In...</span>
              </>
            ) : (
              'Sign In to Dashboard'
            )}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-[#EFE8D6] text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#183D32] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#927741]" />
            Return to Guest Invitation Lookup
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <main className="emerald-band relative min-h-screen flex items-center justify-center p-4">
      <div className="pointer-events-none fixed inset-3 sm:inset-5 border border-[#D4BA7A]/30" />
      <Suspense
        fallback={
          <div className="heritage-frame max-w-md w-full p-8 text-center text-sm text-[#6E6A61]">
            Loading sign-in form...
          </div>
        }
      >
        <AdminLoginForm />
      </Suspense>
    </main>
  );
}
