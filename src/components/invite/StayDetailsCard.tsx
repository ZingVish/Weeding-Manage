import { BedDouble, CarFront } from 'lucide-react';
import type { PublicGuestInvite } from '@/types/wedding';

interface StayDetailsCardProps {
  guest: PublicGuestInvite;
}

export default function StayDetailsCard({ guest }: StayDetailsCardProps) {
  const hotelRoom = (guest.hotel_room || '').trim();
  if (!hotelRoom) {
    return null;
  }

  const coordinatorNotes = (
    guest.arrival_details?.cab_coordinator_notes || ''
  ).trim();

  return (
    <section
      aria-labelledby="stay-details-heading"
      className="royal-card rounded-2xl border-[#D4AF37]/55 bg-gradient-to-br from-[#FFFDF9] to-[#FDF8F0] p-5 sm:p-6"
    >
      <div className="flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#6B0F1A] text-[#D4AF37] shadow-sm">
          <BedDouble className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B8860B]">
            Hospitality &amp; Accommodation
          </p>
          <h2
            id="stay-details-heading"
            className="mt-0.5 font-display text-xl font-bold text-[#4A0810]"
          >
            Your Stay Details
          </h2>
          <p className="mt-2 rounded-xl border border-[#D4AF37]/35 bg-white px-4 py-3 text-base font-semibold text-[#2B1810]">
            {hotelRoom}
          </p>

          {coordinatorNotes ? (
            <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-[#6B0F1A]/15 bg-[#F5EBD6]/60 px-4 py-3 text-sm text-[#2B1810]">
              <CarFront className="mt-0.5 h-4 w-4 shrink-0 text-[#6B0F1A]" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#6B0F1A]">
                  Pickup &amp; Coordinator Note
                </p>
                <p className="mt-0.5">{coordinatorNotes}</p>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
