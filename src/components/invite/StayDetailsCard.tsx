'use client';

import { BedDouble, CarFront } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import type { PublicGuestInvite } from '@/types/wedding';

interface StayDetailsCardProps {
  guest: PublicGuestInvite;
}

export default function StayDetailsCard({ guest }: StayDetailsCardProps) {
  const { isHi } = useLanguage();
  const hotelRoom = (guest.hotel_room || '').trim();
  if (!hotelRoom) {
    return null;
  }

  const coordinatorNotes = (
    guest.arrival_details?.cab_coordinator_notes || ''
  ).trim();

  return (
    <div className="heritage-frame mx-auto max-w-2xl p-6 sm:p-8 text-center">
      <div className="mx-auto flex h-10 w-10 items-center justify-center border border-[#D4BA7A]/60 text-[#927741]">
        <BedDouble className="h-4 w-4" />
      </div>

      <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#927741]">
        {isHi ? 'आतिथ्य एवं आवास' : 'Hospitality & Accommodation'}
      </p>
      <h3 className="mt-1 font-display text-2xl font-medium text-[#183D32]">
        {isHi ? 'आपके ठहरने की व्यवस्था' : 'Your Stay Details'}
      </h3>

      <p className="mt-3 text-base sm:text-lg font-medium text-[#3D3A34]">
        {hotelRoom}
      </p>

      {coordinatorNotes ? (
        <div className="mt-4 inline-flex items-start gap-2 border-t border-[#E6DEC8] pt-4 text-left text-xs sm:text-sm text-[#6E6A61]">
          <CarFront className="mt-0.5 h-4 w-4 shrink-0 text-[#927741]" />
          <div>
            <span className="font-semibold text-[#183D32]">
              {isHi ? 'पिकअप एवं समन्वयक नोट: ' : 'Pickup & Coordinator Note: '}
            </span>
            {coordinatorNotes}
          </div>
        </div>
      ) : null}
    </div>
  );
}
