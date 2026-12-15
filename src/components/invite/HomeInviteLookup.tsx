'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  CalendarHeart,
  KeyRound,
  Loader2,
  Lock,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { normalizeInviteCode } from '@/lib/domain/invite';

interface HomeInviteLookupProps {
  coupleNames: string;
  weddingDate: string;
  venueCity: string;
}

function formatWeddingDate(dateStr: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dateStr || '').trim());
  if (!match) return dateStr;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month, day));
  return dt.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function getDaysUntilWedding(dateStr: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dateStr || '').trim());
  if (!match) return null;
  const target = Date.UTC(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3])
  );
  const diff = Math.ceil((target - Date.now()) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : null;
}

function renderCoupleHeading(names: string) {
  const parts = names.split(/\s*&\s*/);
  if (parts.length === 2 && parts[0] && parts[1]) {
    return (
      <>
        {parts[0]}{' '}
        <span className="italic font-medium text-[#E6C667]">&amp;</span>{' '}
        {parts[1]}
      </>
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
  const [inviteCode, setInviteCode] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [navigating, setNavigating] = useState(false);
  const daysLeft = getDaysUntilWedding(weddingDate);
  const formattedDate = formatWeddingDate(weddingDate);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const normalized = normalizeInviteCode(inviteCode);
    if (!normalized) {
      setErrorMsg('Please enter your personal invite code.');
      return;
    }
    setErrorMsg(null);
    setNavigating(true);
    router.push(`/invite/${encodeURIComponent(normalized)}`);
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col items-center justify-center px-3.5 py-6 sm:px-6 sm:py-12">
      <div className="royal-card relative w-full overflow-hidden rounded-3xl sm:rounded-[2rem] border-[#C9A227]/40 bg-white animate-royal-fade-up">
        <div className="h-1.5 w-full royal-gold-shimmer" />

        {/* Velvet Royal Hero */}
        <div className="royal-hero-pattern relative px-5 py-8 text-center text-[#FAF5EC] sm:px-12 sm:py-12">
          <div className="pointer-events-none absolute inset-2.5 sm:inset-3.5 rounded-2xl sm:rounded-[1.35rem] border border-[#C9A227]/25" />
          <div className="pointer-events-none absolute inset-4 sm:inset-5 rounded-xl sm:rounded-[1.1rem] border border-[#C9A227]/12" />

          <div className="relative z-10 space-y-3 sm:space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#C9A227]/40 bg-black/25 px-3.5 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.22em] text-[#F3E5AB] backdrop-blur-sm">
              <Sparkles className="h-3 w-3 text-[#C9A227]" />
              <span>Shubh Vivah</span>
              <Sparkles className="h-3 w-3 text-[#C9A227]" />
            </div>

            <div className="pt-0.5">
              <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[#F3E5AB]/75">
                The Wedding Celebration of
              </p>
              <h1 className="mt-1.5 break-words font-display text-3xl sm:text-5xl font-semibold tracking-tight text-white">
                {renderCoupleHeading(coupleNames)}
              </h1>
            </div>

            <div className="royal-divider py-1">
              <span className="h-1.5 w-1.5 rotate-45 bg-[#C9A227]" />
            </div>

            {(formattedDate || venueCity) && (
              <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs sm:text-sm text-[#F3E5AB]/95">
                {formattedDate ? (
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarHeart className="h-4 w-4 text-[#C9A227]" />
                    {formattedDate}
                  </span>
                ) : null}
                {formattedDate && venueCity ? (
                  <span className="hidden sm:inline text-[#C9A227]/50">•</span>
                ) : null}
                {venueCity ? (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-[#C9A227]" />
                    {venueCity}
                  </span>
                ) : null}
              </div>
            )}

            {daysLeft !== null ? (
              <div className="pt-1">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C9A227]/30 bg-white/10 px-3.5 py-1 text-[11px] font-medium tracking-wide text-[#F3E5AB]">
                  {daysLeft} {daysLeft === 1 ? 'day' : 'days'} until the
                  celebrations begin
                </span>
              </div>
            ) : null}
          </div>
        </div>

        {/* Invitation Code Lookup */}
        <div className="px-5 py-6 sm:px-11 sm:py-9">
          <div className="text-center">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#3D070E]">
              Open Your Personal Invitation
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#23140E]/70">
              Enter the unique invite code shared by our families to view your
              personalized ceremony itinerary, RSVP, and stay details.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="invite-code-input"
                className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6B0F1A]"
              >
                Personal Invite Code
              </label>
              <div className="relative mt-2">
                <KeyRound className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9E7B16]" />
                <input
                  id="invite-code-input"
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder="e.g., sharma-family"
                  autoComplete="off"
                  className="w-full rounded-2xl border border-[#C9A227]/45 bg-[#FAF5EC]/75 pl-11 pr-4 py-3.5 text-sm sm:text-base text-[#23140E] placeholder:text-[#23140E]/40 transition"
                />
              </div>
            </div>

            {errorMsg ? (
              <p
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-900"
              >
                {errorMsg}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={navigating}
              className="group inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#5A0B15] via-[#6B0F1A] to-[#7D1220] px-6 py-3.5 text-sm sm:text-base font-semibold text-[#FAF5EC] shadow-lg shadow-[#6B0F1A]/20 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-70 cursor-pointer"
            >
              {navigating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-[#E6C667]" />
                  <span>Opening Invitation...</span>
                </>
              ) : (
                <>
                  <span>View Invitation &amp; RSVP</span>
                  <ArrowRight className="h-4 w-4 text-[#E6C667] transition-transform group-hover:translate-x-0.5" />
                </>
              )}
            </button>
          </form>

          <div className="mt-7 border-t border-[#C9A227]/20 pt-5 text-center">
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-[#6B0F1A]/75 transition hover:bg-[#FAF5EC] hover:text-[#3D070E]"
            >
              <Lock className="h-3.5 w-3.5 text-[#9E7B16]" />
              Host &amp; Admin Portal
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
