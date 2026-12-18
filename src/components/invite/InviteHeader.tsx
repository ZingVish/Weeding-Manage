'use client';

import { LanguageToggle, useLanguage } from '@/lib/i18n/LanguageContext';
import type { PublicGuestInvite, WeddingSettings } from '@/types/wedding';

interface InviteHeaderProps {
  guest: PublicGuestInvite;
  settings: WeddingSettings;
}

function formatWeddingDate(dateStr: string, isHi: boolean): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dateStr || '').trim());
  if (!match) return dateStr || 'January 31, 2027';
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

export default function InviteHeader({ guest, settings }: InviteHeaderProps) {
  const { isHi } = useLanguage();

  const statusLabel =
    guest.rsvp_status === 'Confirmed'
      ? isHi
        ? `उपस्थिति पुष्ट · ${guest.confirmed_pax} मेहमान`
        : `Confirmed · ${guest.confirmed_pax} ${guest.confirmed_pax === 1 ? 'Guest' : 'Guests'}`
      : guest.rsvp_status === 'Declined'
        ? isHi
          ? 'उपस्थित नहीं हो पाएंगे'
          : 'Unable to Attend'
        : isHi
          ? 'RSVP प्रतीक्षित'
          : 'RSVP Pending';

  return (
    <>
      {/* Minimal Sticky Top Navigation Bar */}
      <nav
        aria-label="Invitation sections"
        className="sticky top-0 z-40 w-full border-b border-[#D4BA7A]/20 bg-[#0E221C]/95 backdrop-blur-md"
      >
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <a
            href="#top"
            className="font-script text-2xl sm:text-3xl text-[#EFE4BE] truncate"
          >
            {settings.couple_names}
          </a>

          <div className="flex items-center gap-4 sm:gap-6">
            <div className="hidden md:flex items-center gap-6 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#E6E2D5]/80">
              <a href="#celebrations" className="hover:text-[#EFE4BE] transition">
                {isHi ? 'समारोह' : 'Celebrations'}
              </a>
              <a href="#rsvp" className="hover:text-[#EFE4BE] transition">
                RSVP
              </a>
              <a href="#wishes" className="hover:text-[#EFE4BE] transition">
                {isHi ? 'शुभकामनाएँ' : 'Wishes'}
              </a>
            </div>
            <LanguageToggle variant="hero" />
          </div>
        </div>
      </nav>

      {/* Full-Bleed Deep Emerald Royal Hero */}
      <header
        id="top"
        className="emerald-band relative w-full px-5 py-16 sm:px-8 sm:py-24 text-center"
      >
        <div className="pointer-events-none absolute inset-3 sm:inset-6 border border-[#D4BA7A]/30" />

        <div className="relative z-10 mx-auto max-w-2xl space-y-5 animate-royal-fade-up">
          <p className="text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.28em] text-[#CBB57C]">
            {isHi ? '॥ शुभ विवाह · सपरिवार सादर आमंत्रण ॥' : 'SHUBH VIVAH · TOGETHER WITH THEIR FAMILIES'}
          </p>

          <h1 className="font-script text-5xl sm:text-7xl text-[#EFE4BE] drop-shadow-[0_2px_20px_rgba(212,186,122,0.22)] leading-tight break-words">
            {settings.couple_names}
          </h1>

          <div className="heritage-divider py-1">
            <span className="text-[#D4BA7A] text-xs">✦</span>
          </div>

          <p className="text-xs sm:text-sm font-medium uppercase tracking-[0.24em] text-[#E6E2D5]/90">
            {[formatWeddingDate(settings.wedding_date, isHi), settings.venue_city]
              .filter(Boolean)
              .join('  ·  ')}
          </p>

          {settings.welcome_message ? (
            <p className="mx-auto max-w-lg pt-1 text-sm leading-relaxed text-[#E6E2D5]/75">
              {settings.welcome_message}
            </p>
          ) : null}

          {/* Calm Double-Bordered Personal Guest Crest */}
          <div className="mx-auto mt-8 max-w-md border border-[#D4BA7A]/40 bg-[#0B221B]/55 px-6 py-6 outline outline-1 -outline-offset-[6px] outline-[#D4BA7A]/20">
            <p className="text-[10px] font-medium uppercase tracking-[0.26em] text-[#CBB57C]">
              {isHi ? 'सादर आमंत्रित' : 'Cordially Inviting'}
            </p>
            <p className="mt-2 font-display text-2xl sm:text-3xl font-medium text-[#FDFBF4] break-words">
              {isHi ? `${guest.guest_name} जी` : guest.guest_name}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] uppercase tracking-[0.16em] text-[#E6E2D5]/80">
              <span>
                {isHi
                  ? `अधिकतम ${guest.max_pax} मेहमान`
                  : `Up to ${guest.max_pax} ${guest.max_pax === 1 ? 'Guest' : 'Guests'}`}
              </span>
              <span className="text-[#D4BA7A]/50">•</span>
              <span className="text-[#EFE4BE] font-semibold">{statusLabel}</span>
            </div>
          </div>

          {/* Subtle primary CTA scroll jump */}
          <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#celebrations"
              className="inline-flex items-center justify-center border border-[#D4BA7A]/60 px-6 py-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#EFE4BE] transition hover:bg-[#D4BA7A] hover:text-[#0B221B]"
            >
              {isHi ? 'कार्यक्रम देखें' : 'View Celebrations'}
            </a>
            <a
              href="#rsvp"
              className="inline-flex items-center justify-center border border-[#D4BA7A] bg-[#D4BA7A] px-6 py-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#0B221B] transition hover:bg-[#EFE4BE]"
            >
              {isHi ? 'RSVP करें' : 'Confirm RSVP'}
            </a>
          </div>
        </div>
      </header>
    </>
  );
}
