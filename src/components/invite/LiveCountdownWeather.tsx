'use client';

import { useEffect, useMemo, useState } from 'react';
import { CloudSun } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { HeritageSectionHeader } from './InvitePageChrome';

interface LiveCountdownWeatherProps {
  weddingDate: string;
  weatherTip?: string;
}

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

function parseWeddingTarget(weddingDate: string): {
  targetMs: number;
  formattedEn: string;
  formattedHi: string;
} {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((weddingDate || '').trim());
  const year = m ? Number(m[1]) : 2027;
  const month = m ? Number(m[2]) - 1 : 0;
  const day = m ? Number(m[3]) : 31;

  // 10:00 AM IST (04:30 UTC) on the wedding day
  const targetMs = Date.UTC(year, month, day, 4, 30);
  const dt = new Date(Date.UTC(year, month, day));

  return {
    targetMs,
    formattedEn: dt.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }),
    formattedHi: dt.toLocaleDateString('hi-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }),
  };
}

function computeParts(targetMs: number): CountdownParts {
  const diff = targetMs - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, isPast: false };
}

export default function LiveCountdownWeather({
  weddingDate,
  weatherTip,
}: LiveCountdownWeatherProps) {
  const { isHi } = useLanguage();
  const target = useMemo(() => parseWeddingTarget(weddingDate), [weddingDate]);
  const [parts, setParts] = useState<CountdownParts | null>(null);

  useEffect(() => {
    setParts(computeParts(target.targetMs));
    const interval = window.setInterval(() => {
      setParts(computeParts(target.targetMs));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [target.targetMs]);

  const cleanTip = (weatherTip || '').trim();

  return (
    <section
      aria-label="Wedding countdown and weather guide"
      className="emerald-band w-full border-y border-[#D4BA7A]/20 px-5 py-16 sm:px-8 sm:py-20"
    >
      <div className="mx-auto max-w-3xl space-y-10">
        <HeritageSectionHeader
          dark
          eyebrowEn="Counting Down To Forever"
          eyebrowHi="शुभ विवाह की प्रतीक्षा"
          titleEn="Our big day"
          titleHi="हमारा शुभ दिन"
          subtitleEn={target.formattedEn}
          subtitleHi={target.formattedHi}
        />

        <div className="mx-auto grid max-w-xl grid-cols-4 gap-2.5 sm:gap-5 text-center">
          {[
            { value: parts ? parts.days : '--', en: 'Days', hi: 'दिन' },
            {
              value: parts ? String(parts.hours).padStart(2, '0') : '--',
              en: 'Hours',
              hi: 'घंटे',
            },
            {
              value: parts ? String(parts.minutes).padStart(2, '0') : '--',
              en: 'Minutes',
              hi: 'मिनट',
            },
            {
              value: parts ? String(parts.seconds).padStart(2, '0') : '--',
              en: 'Seconds',
              hi: 'सेकंड',
            },
          ].map((unit) => (
            <div
              key={unit.en}
              className="border border-[#D4BA7A]/40 bg-[#0B221B]/55 py-5 sm:py-7 px-2"
            >
              <div className="font-display text-3xl sm:text-5xl font-normal text-[#EFE4BE] leading-none">
                {unit.value}
              </div>
              <div className="mt-2.5 text-[9px] sm:text-[10px] font-medium uppercase tracking-[0.22em] text-[#E6E2D5]/75">
                {isHi ? unit.hi : unit.en}
              </div>
            </div>
          ))}
        </div>

        {cleanTip ? (
          <div className="mx-auto flex max-w-xl items-start justify-center gap-2.5 border-t border-[#D4BA7A]/20 pt-6 text-center text-xs sm:text-sm leading-relaxed text-[#E6E2D5]/80">
            <CloudSun className="mt-0.5 h-4 w-4 shrink-0 text-[#D4BA7A]" />
            <p>
              <span className="font-semibold text-[#EFE4BE]">
                {isHi ? 'मौसम एवं तैयारी: ' : 'Weather & Packing Note: '}
              </span>
              {cleanTip}
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
