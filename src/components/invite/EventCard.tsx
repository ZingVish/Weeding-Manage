import {
  CalendarPlus,
  Clock,
  ExternalLink,
  MapPin,
  Shirt,
  Sparkles,
} from 'lucide-react';
import { sanitizeHttpUrl } from '@/lib/domain/invite';
import type { WeddingEvent } from '@/types/wedding';

interface EventCardProps {
  event: WeddingEvent;
  inviteCode: string;
}

function formatEventDate(dateStr: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dateStr || '').trim());
  if (!match) return dateStr;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month, day));
  return dt.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function getCeremonyAccent(eventId: string, eventName: string) {
  const key = `${eventId} ${eventName}`.toLowerCase();
  if (key.includes('haldi')) {
    return {
      bar: 'from-amber-400 via-yellow-500 to-amber-600',
      badge: 'bg-amber-50 text-amber-900 border-amber-200',
    };
  }
  if (key.includes('sangeet') || key.includes('cocktail')) {
    return {
      bar: 'from-purple-700 via-[#6B0F1A] to-[#C9A227]',
      badge: 'bg-purple-50 text-purple-900 border-purple-200',
    };
  }
  if (key.includes('reception')) {
    return {
      bar: 'from-[#C9A227] via-[#9E7B16] to-[#3D070E]',
      badge: 'bg-[#FAF5EC] text-[#6B0F1A] border-[#C9A227]/45',
    };
  }
  return {
    bar: 'from-[#6B0F1A] via-[#800020] to-[#C9A227]',
    badge: 'bg-rose-50/90 text-[#6B0F1A] border-rose-200/80',
  };
}

export default function EventCard({ event, inviteCode }: EventCardProps) {
  const safeMapsUrl = sanitizeHttpUrl(event.google_maps_url);
  const icsHref = `/api/invite/${encodeURIComponent(inviteCode)}/ics/${encodeURIComponent(event.id)}`;
  const accent = getCeremonyAccent(event.id, event.name);

  return (
    <article className="royal-card royal-card-hover relative w-full overflow-hidden rounded-2xl sm:rounded-3xl p-4 sm:p-7">
      <div
        className={`pointer-events-none absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b ${accent.bar}`}
      />

      <div className="pl-2.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#800020]">
              <Sparkles className="h-3 w-3 text-[#C9A227]" />
              {formatEventDate(event.date)}
            </p>
            <h3 className="mt-1.5 font-display text-2xl font-semibold text-[#3D070E] sm:text-3xl">
              {event.name}
            </h3>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${accent.badge}`}
          >
            <Clock className="h-3.5 w-3.5 opacity-80" />
            {event.time}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 rounded-2xl border border-[#C9A227]/20 bg-[#FAF5EC]/75 p-3.5 text-sm text-[#23140E]">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#6B0F1A]/10 text-[#6B0F1A]">
              <MapPin className="h-3.5 w-3.5" />
            </div>
            <div>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#23140E]/55">
                Venue
              </span>
              <span className="font-medium text-[#23140E]">
                {event.venue_name}
              </span>
            </div>
          </div>

          {event.dress_code?.trim() ? (
            <div className="flex items-start gap-2.5 border-t border-[#C9A227]/15 pt-2.5">
              <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#C9A227]/15 text-[#9E7B16]">
                <Shirt className="h-3.5 w-3.5" />
              </div>
              <div>
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#23140E]/55">
                  Dress Code
                </span>
                <span className="font-medium text-[#3D070E]">
                  {event.dress_code}
                </span>
              </div>
            </div>
          ) : null}
        </div>

        {event.description?.trim() ? (
          <p className="mt-4 text-sm leading-relaxed text-[#23140E]/75">
            {event.description}
          </p>
        ) : null}

        <div className="mt-5 flex flex-col sm:flex-row flex-wrap gap-2.5">
          {safeMapsUrl ? (
            <a
              href={safeMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-[#C9A227]/50 bg-[#FAF5EC] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#5A0B15] transition hover:bg-[#F1E6D2] hover:border-[#C9A227]"
            >
              <ExternalLink className="h-4 w-4 text-[#9E7B16]" />
              Open in Maps
            </a>
          ) : null}

          <a
            href={icsHref}
            download={`${event.id}.ics`}
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5A0B15] to-[#7D1220] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#FAF5EC] shadow-sm shadow-[#6B0F1A]/20 transition hover:brightness-110"
          >
            <CalendarPlus className="h-4 w-4 text-[#E6C667]" />
            Add to Google Calendar (.ics)
          </a>
        </div>
      </div>
    </article>
  );
}
