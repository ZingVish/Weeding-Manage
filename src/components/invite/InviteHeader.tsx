import { CalendarHeart, MapPin, Sparkles, Users } from 'lucide-react';
import type { PublicGuestInvite, WeddingSettings } from '@/types/wedding';

interface InviteHeaderProps {
  guest: PublicGuestInvite;
  settings: WeddingSettings;
}

function formatWeddingDate(dateStr: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dateStr || '').trim());
  if (!match) return dateStr || 'January 31, 2027';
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

export default function InviteHeader({ guest, settings }: InviteHeaderProps) {
  const statusStyles =
    guest.rsvp_status === 'Confirmed'
      ? 'bg-emerald-500/20 text-emerald-100 border-emerald-300/45'
      : guest.rsvp_status === 'Declined'
        ? 'bg-rose-500/20 text-rose-100 border-rose-300/45'
        : 'bg-[#C9A227]/20 text-[#F6E8B1] border-[#C9A227]/50';

  const statusLabel =
    guest.rsvp_status === 'Confirmed'
      ? `Confirmed · ${guest.confirmed_pax} ${guest.confirmed_pax === 1 ? 'Guest' : 'Guests'}`
      : guest.rsvp_status === 'Declined'
        ? 'Unable to Attend'
        : 'RSVP Pending';

  return (
    <header className="royal-hero-pattern relative w-full overflow-hidden rounded-3xl sm:rounded-[2rem] px-5 py-8 text-center text-[#FAF5EC] shadow-2xl shadow-[#3D070E]/20 border border-[#C9A227]/40 animate-royal-fade-up sm:px-10 sm:py-12">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 royal-gold-shimmer" />
      <div className="pointer-events-none absolute inset-2.5 sm:inset-3.5 rounded-2xl sm:rounded-[1.4rem] border border-[#C9A227]/25" />
      <div className="pointer-events-none absolute inset-4 sm:inset-5 rounded-xl sm:rounded-[1.15rem] border border-[#C9A227]/12" />

      <div className="relative z-10 mx-auto max-w-xl space-y-3 sm:space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#C9A227]/40 bg-black/25 px-3.5 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.22em] text-[#F3E5AB] backdrop-blur-sm">
          <Sparkles className="h-3 w-3 text-[#C9A227]" />
          <span>Shubh Vivah</span>
          <Sparkles className="h-3 w-3 text-[#C9A227]" />
        </div>

        <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[#F3E5AB]/80 pt-0.5">
          Together with their families
        </p>

        <h1 className="break-words font-display text-3xl font-semibold tracking-tight text-white sm:text-5xl">
          {settings.couple_names}
        </h1>

        <div className="royal-divider py-1">
          <span className="h-1.5 w-1.5 rotate-45 bg-[#C9A227]" />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs sm:text-sm text-[#F3E5AB]">
          <span className="inline-flex items-center gap-1.5">
            <CalendarHeart className="h-4 w-4 text-[#C9A227]" />
            {formatWeddingDate(settings.wedding_date)}
          </span>
          <span className="hidden sm:inline text-[#C9A227]/50">•</span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-[#C9A227]" />
            {settings.venue_city}
          </span>
        </div>

        {settings.welcome_message ? (
          <p className="mx-auto max-w-md pt-1 text-sm leading-relaxed text-[#FAF5EC]/85">
            {settings.welcome_message}
          </p>
        ) : null}

        {/* Personalized Guest Crest Card */}
        <div className="mx-auto mt-6 max-w-md rounded-2xl border border-[#C9A227]/35 bg-white/10 px-5 py-5 backdrop-blur-md shadow-inner">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#F3E5AB]/85">
            Cordially Inviting
          </p>
          <p className="mt-1.5 break-words font-display text-xl font-semibold text-white sm:text-3xl">
            Welcome, {guest.guest_name}
          </p>
          <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C9A227]/35 bg-black/30 px-3.5 py-1 text-[#F3E5AB]">
              <Users className="h-3.5 w-3.5 text-[#C9A227]" />
              Party of up to {guest.max_pax}{' '}
              {guest.max_pax === 1 ? 'Guest' : 'Guests'}
            </span>
            <span
              className={`inline-flex items-center rounded-full border px-3.5 py-1 font-semibold ${statusStyles}`}
            >
              {statusLabel}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
