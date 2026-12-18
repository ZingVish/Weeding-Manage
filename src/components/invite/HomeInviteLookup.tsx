'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, Loader2, Lock } from 'lucide-react';
import { normalizeInviteCode } from '@/lib/domain/invite';
import { LanguageToggle, useLanguage } from '@/lib/i18n/LanguageContext';

interface HomeInviteLookupProps {
  coupleNames: string;
  weddingDate: string;
  venueCity: string;
}

function formatWeddingDate(dateStr: string, isHi: boolean): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dateStr || '').trim());
  if (!match) return dateStr;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month, day));
  return dt.toLocaleDateString(isHi ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function renderStackedCouple(names: string) {
  const parts = names.split(/\s*&\s*/);
  if (parts.length === 2 && parts[0] && parts[1]) {
    return (
      <span className="flex flex-col items-center leading-[1.08]">
        <span>{parts[0]}</span>
        <span className="text-3xl sm:text-4xl text-[#D4BA7A]/85 my-1">&amp;</span>
        <span>{parts[1]}</span>
      </span>
    );
  }
  return names;
}

export default function HomeInviteLookup({
  coupleNames,
  weddingDate,
  venueCity,
}: HomeInviteLookupProps) {
  const router = useRouter();
  const { isHi } = useLanguage();
  const [inviteCode, setInviteCode] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [navigating, setNavigating] = useState(false);

  const formattedDate = formatWeddingDate(weddingDate, isHi);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const normalized = normalizeInviteCode(inviteCode);
    if (!normalized) {
      setErrorMsg(
        isHi
          ? 'कृपया अपना व्यक्तिगत निमंत्रण कोड दर्ज करें।'
          : 'Please enter your personal invite code.'
      );
      return;
    }
    setErrorMsg(null);
    setNavigating(true);
    router.push(`/invite/${encodeURIComponent(normalized)}`);
  }

  return (
    <main className="emerald-band relative flex min-h-screen w-full flex-col items-center justify-center px-5 py-10 sm:px-8">
      {/* Thin 1px antique gold perimeter frame */}
      <div className="pointer-events-none fixed inset-3 sm:inset-5 border border-[#D4BA7A]/35" />

      {/* Top-right Language Switch */}
      <div className="fixed right-6 top-6 sm:right-9 sm:top-9 z-20">
        <LanguageToggle variant="hero" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-[420px] text-center space-y-6 animate-royal-fade-up py-6">
        <p className="text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.28em] text-[#CBB57C]">
          {isHi ? '॥ श्री गणेशाय नमः ॥' : 'SHUBH VIVAH · A UNION OF TWO FAMILIES'}
        </p>

        <h1 className="font-script text-6xl sm:text-7xl text-[#EFE4BE] drop-shadow-[0_2px_18px_rgba(212,186,122,0.22)]">
          {renderStackedCouple(coupleNames)}
        </h1>

        <div className="heritage-divider py-1">
          <span className="text-[#D4BA7A] text-xs">✦</span>
        </div>

        {(formattedDate || venueCity) && (
          <p className="text-[11px] sm:text-xs font-medium uppercase tracking-[0.24em] text-[#E6E2D5]/90">
            {[formattedDate, venueCity].filter(Boolean).join('  ·  ')}
          </p>
        )}

        <p className="text-xs sm:text-sm leading-relaxed text-[#E6E2D5]/75 max-w-xs mx-auto">
          {isHi
            ? 'अपना व्यक्तिगत निमंत्रण पत्र और कार्यक्रम देखने के लिए नीचे निमंत्रण कोड दर्ज करें।'
            : 'Enter the personal invite code shared with your family to open your wedding invitation.'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-3.5 pt-2">
          <div>
            <label htmlFor="invite-code-input" className="sr-only">
              {isHi ? 'व्यक्तिगत निमंत्रण कोड' : 'Personal Invite Code'}
            </label>
            <input
              id="invite-code-input"
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              placeholder={
                isHi ? 'निमंत्रण कोड (उदा., sharma-family)' : 'Invite code (e.g., sharma-family)'
              }
              autoComplete="off"
              className="w-full border border-[#D4BA7A]/45 bg-[#0B221B]/65 px-4 py-3.5 text-center text-sm text-[#FDFBF4] placeholder:text-[#E6E2D5]/45 transition focus:border-[#D4BA7A]"
            />
          </div>

          {errorMsg ? (
            <p
              role="alert"
              className="border border-rose-400/50 bg-rose-950/60 px-3 py-2 text-xs text-rose-200"
            >
              {errorMsg}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={navigating}
            className="inline-flex w-full items-center justify-center gap-2 border border-[#D4BA7A] bg-[#D4BA7A] px-6 py-3.5 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-[#0B221B] transition hover:bg-[#EFE4BE] disabled:opacity-70 cursor-pointer"
          >
            {navigating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>{isHi ? 'खुल रहा है...' : 'Opening Invitation...'}</span>
              </>
            ) : (
              <>
                <span>
                  {isHi ? 'निमंत्रण पत्र खोलें' : 'Open Invitation'}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </form>

        <div className="pt-4">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#CBB57C]/70 transition hover:text-[#EFE4BE]"
          >
            <Lock className="h-3 w-3" />
            {isHi ? 'होस्ट / एडमिन लॉगिन' : 'Host Portal'}
          </Link>
        </div>
      </div>
    </main>
  );
}
