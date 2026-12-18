'use client';

import { ArrowRight, CalendarPlus, MapPin, Shirt } from 'lucide-react';
import { sanitizeHttpUrl } from '@/lib/domain/invite';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import type { WeddingEvent } from '@/types/wedding';

interface EventCardProps {
  event: WeddingEvent;
  inviteCode: string;
  index?: number;
}

function formatEventDate(dateStr: string, isHi: boolean): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dateStr || '').trim());
  if (!match) return dateStr;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month, day));
  return dt.toLocaleDateString(isHi ? 'hi-IN' : 'en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export default function EventCard({
  event,
  inviteCode,
  index = 0,
}: EventCardProps) {
  const { isHi } = useLanguage();
  const safeMapsUrl = sanitizeHttpUrl(event.google_maps_url);
  const icsHref = `/api/invite/${encodeURIComponent(inviteCode)}/ics/${encodeURIComponent(event.id)}`;
  const sequence = String(index + 1).padStart(2, '0');

  return (
    <article className="heritage-frame w-full p-6 sm:p-8 transition-colors hover:border-[#C9AE6A]">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 pb-4 border-b border-[#E6DEC8]">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#927741]">
            {sequence} &nbsp;·&nbsp; {formatEventDate(event.date, isHi)}
          </p>
          <h3 className="mt-1.5 font-display text-2xl sm:text-3xl font-medium text-[#183D32]">
            {event.name}
          </h3>
        </div>

        <span className="self-start text-xs font-semibold uppercase tracking-[0.18em] text-[#927741] sm:pt-1">
          {event.time}
        </span>
      </div>

      <div className="mt-4 space-y-2.5 text-sm text-[#3D3A34]">
        <div className="flex items-start gap-2.5">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#927741]" />
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#6E6A61] block">
              {isHi ? 'स्थान' : 'Venue'}
            </span>
            <span className="font-medium text-[#3D3A34]">
              {event.venue_name}
            </span>
          </div>
        </div>

        {event.dress_code?.trim() ? (
          <div className="flex items-start gap-2.5">
            <Shirt className="mt-0.5 h-4 w-4 shrink-0 text-[#927741]" />
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#6E6A61] block">
                {isHi ? 'ड्रेस कोड' : 'Dress Code'}
              </span>
              <span className="font-medium text-[#3D3A34]">
                {event.dress_code}
              </span>
            </div>
          </div>
        ) : null}
      </div>

      {event.description?.trim() ? (
        <p className="mt-4 text-sm leading-relaxed text-[#6E6A61]">
          {event.description}
        </p>
      ) : null}

      <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3 pt-4 border-t border-[#EFE8D6]">
        {safeMapsUrl ? (
          <a
            href={safeMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 border border-[#183D32] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#183D32] transition hover:bg-[#183D32] hover:text-[#FDFBF4]"
          >
            <span>{isHi ? 'मैप में देखें' : 'Get Directions'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        ) : null}

        <a
          href={icsHref}
          download={`${event.id}.ics`}
          className="inline-flex items-center justify-center gap-2 border border-[#D4BA7A] bg-[#FDFBF4] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#927741] transition hover:border-[#927741] hover:text-[#183D32]"
        >
          <CalendarPlus className="h-3.5 w-3.5" />
          <span>{isHi ? 'कैलेंडर में जोड़ें' : 'Add to Calendar'}</span>
        </a>
      </div>
    </article>
  );
}
