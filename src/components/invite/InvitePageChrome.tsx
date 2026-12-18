'use client';

import { ArrowUp } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export function HeritageSectionHeader({
  eyebrowEn,
  eyebrowHi,
  titleEn,
  titleHi,
  subtitleEn,
  subtitleHi,
  dark = false,
}: {
  eyebrowEn: string;
  eyebrowHi: string;
  titleEn: string;
  titleHi: string;
  subtitleEn?: string;
  subtitleHi?: string;
  dark?: boolean;
}) {
  const { isHi } = useLanguage();

  return (
    <div className="mx-auto max-w-xl text-center space-y-2.5">
      <p
        className={`text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.26em] ${
          dark ? 'text-[#CBB57C]' : 'text-[#927741]'
        }`}
      >
        {isHi ? eyebrowHi : eyebrowEn}
      </p>
      <h2
        className={`font-script text-4xl sm:text-5xl leading-tight ${
          dark ? 'text-[#EFE4BE]' : 'text-[#927741]'
        }`}
      >
        {isHi ? titleHi : titleEn}
      </h2>
      <div
        className={`heritage-divider py-1 ${dark ? '' : 'heritage-divider-dark'}`}
      >
        <span className={dark ? 'text-[#D4BA7A] text-xs' : 'text-[#927741] text-xs'}>
          ✦
        </span>
      </div>
      {(subtitleEn || subtitleHi) && (
        <p
          className={`text-xs sm:text-sm leading-relaxed ${
            dark ? 'text-[#E6E2D5]/75' : 'text-[#6E6A61]'
          }`}
        >
          {isHi ? subtitleHi || subtitleEn : subtitleEn}
        </p>
      )}
    </div>
  );
}

export function CelebrationsSectionHeading() {
  return (
    <HeritageSectionHeader
      eyebrowEn="Please Save The Dates"
      eyebrowHi="कृपया तिथियाँ सुरक्षित रखें"
      titleEn="The Celebrations"
      titleHi="विवाह समारोह"
      subtitleEn="Each ceremony has been thoughtfully planned for your comfort and joy."
      subtitleHi="प्रत्येक समारोह आपके सम्मान और आनंद के लिए स्नेहपूर्वक आयोजित किया गया है।"
    />
  );
}

export function EmptyCelebrationsMessage() {
  const { isHi } = useLanguage();
  return (
    <div className="heritage-frame mx-auto max-w-xl p-8 text-center text-sm text-[#6E6A61]">
      {isHi
        ? 'समारोहों की समय-सारणी शीघ्र ही अपडेट की जाएगी।'
        : 'Your celebration schedule is being finalized by the hosts.'}
    </div>
  );
}

export function InvitePageFooter({
  coupleNames,
  weddingDate,
  venueCity,
}: {
  coupleNames: string;
  weddingDate: string;
  venueCity: string;
}) {
  const { isHi } = useLanguage();

  const formattedDate = (() => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((weddingDate || '').trim());
    if (!m) return weddingDate;
    const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    return dt.toLocaleDateString(isHi ? 'hi-IN' : 'en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
  })();

  return (
    <footer className="emerald-band w-full border-t border-[#D4BA7A]/25 px-5 py-14 text-center">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-center gap-2.5 text-[10px] font-semibold uppercase tracking-[0.2em]">
          <a
            href="#top"
            className="inline-flex items-center gap-1.5 border border-[#D4BA7A]/35 px-3.5 py-2 text-[#EFE4BE] transition hover:border-[#D4BA7A] hover:bg-[#D4BA7A]/10"
          >
            <ArrowUp className="h-3 w-3" />
            {isHi ? 'शीर्ष पर जाएं' : 'Back to Top'}
          </a>
          <a
            href="#celebrations"
            className="border border-[#D4BA7A]/35 px-3.5 py-2 text-[#EFE4BE] transition hover:border-[#D4BA7A] hover:bg-[#D4BA7A]/10"
          >
            {isHi ? 'समारोह' : 'Celebrations'}
          </a>
          <a
            href="#rsvp"
            className="border border-[#D4BA7A]/35 px-3.5 py-2 text-[#EFE4BE] transition hover:border-[#D4BA7A] hover:bg-[#D4BA7A]/10"
          >
            RSVP
          </a>
          <a
            href="#wishes"
            className="border border-[#D4BA7A]/35 px-3.5 py-2 text-[#EFE4BE] transition hover:border-[#D4BA7A] hover:bg-[#D4BA7A]/10"
          >
            {isHi ? 'शुभकामनाएँ' : 'Wishes'}
          </a>
        </div>

        <div className="heritage-divider">
          <span className="text-[#D4BA7A] text-xs">✦</span>
        </div>

        <div className="space-y-2">
          <p className="font-script text-4xl text-[#EFE4BE]">{coupleNames}</p>
          <p className="text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.24em] text-[#CBB57C]">
            {[formattedDate, venueCity].filter(Boolean).join('  ·  ')}
          </p>
          <p className="pt-1 text-xs text-[#E6E2D5]/60">
            {isHi
              ? 'सप्रेम एवं आदर सहित · आपके आगमन की प्रतीक्षा में'
              : 'With love & blessings · We look forward to celebrating with you'}
          </p>
        </div>
      </div>
    </footer>
  );
}
