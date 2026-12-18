'use client';

import { MessageCircle, Phone } from 'lucide-react';
import { normalizePhoneForWhatsApp } from '@/lib/domain/whatsapp';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import type { CoordinatorContact } from '@/types/wedding';
import { HeritageSectionHeader } from './InvitePageChrome';

interface CoordinatorsCardProps {
  coordinators?: CoordinatorContact[];
}

export default function CoordinatorsCard({
  coordinators,
}: CoordinatorsCardProps) {
  const { isHi } = useLanguage();
  const list = Array.isArray(coordinators)
    ? coordinators.filter((c) => c?.name?.trim() && c?.phone?.trim())
    : [];

  if (list.length === 0) {
    return null;
  }

  return (
    <div aria-labelledby="coordinators-heading" className="space-y-8 pt-6">
      <div id="coordinators-heading">
        <HeritageSectionHeader
          eyebrowEn="Guest Assistance"
          eyebrowHi="सहायता एवं संपर्क"
          titleEn="Family & Coordinators"
          titleHi="परिवार एवं समन्वयक"
          subtitleEn="Reach out directly for travel, hotel check-in, or ceremony assistance."
          subtitleHi="यात्रा, होटल या किसी भी सहायता के लिए हमारे समन्वयकों से सीधे संपर्क करें।"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {list.map((person, idx) => {
          const digits = normalizePhoneForWhatsApp(person.phone);
          return (
            <div
              key={`${person.name}-${idx}`}
              className="heritage-frame p-5 sm:p-6 text-center flex flex-col justify-between gap-4"
            >
              <div>
                {person.role ? (
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#927741]">
                    {person.role}
                  </p>
                ) : null}
                <p className="mt-1 font-display text-xl font-medium text-[#183D32]">
                  {person.name}
                </p>
                <p className="mt-1 text-xs font-mono text-[#6E6A61]">
                  {person.phone}
                </p>
              </div>

              <div className="flex items-center gap-2.5 pt-2 border-t border-[#EFE8D6]">
                <a
                  href={`tel:${person.phone.replace(/\s+/g, '')}`}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 border border-[#183D32] px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#183D32] transition hover:bg-[#183D32] hover:text-[#FDFBF4]"
                >
                  <Phone className="h-3.5 w-3.5" />
                  {isHi ? 'कॉल' : 'Call'}
                </a>
                {digits ? (
                  <a
                    href={`https://wa.me/${digits}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-1.5 border border-[#183D32] bg-[#183D32] px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#FDFBF4] transition hover:bg-[#0E221C]"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-[#D4BA7A]" />
                    WhatsApp
                  </a>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
