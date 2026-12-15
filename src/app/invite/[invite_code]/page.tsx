import { CalendarHeart } from 'lucide-react';
import EventCard from '@/components/invite/EventCard';
import InviteHeader from '@/components/invite/InviteHeader';
import InviteNotFound from '@/components/invite/InviteNotFound';
import PhotoUploadSection from '@/components/invite/PhotoUploadSection';
import RsvpForm from '@/components/invite/RsvpForm';
import ShagunQrSection from '@/components/invite/ShagunQrSection';
import StayDetailsCard from '@/components/invite/StayDetailsCard';
import WishingWall from '@/components/invite/WishingWall';
import {
  filterEventsForGuest,
  normalizeInviteCode,
  sanitizeGuestForPublic,
} from '@/lib/domain/invite';
import { createClient } from '@/lib/supabase/server';
import type {
  GuestRecord,
  PublicWish,
  WeddingEvent,
  WeddingSettings,
} from '@/types/wedding';

export const dynamic = 'force-dynamic';

interface RawInviteBundle {
  guest?: GuestRecord;
  events?: WeddingEvent[];
  settings?: WeddingSettings;
  wishes?: Array<PublicWish & { invite_code?: string }>;
}

export default async function InvitePage({
  params,
}: {
  params: Promise<{ invite_code: string }>;
}) {
  const { invite_code } = await params;
  const code = normalizeInviteCode(invite_code);

  if (!code) {
    return <InviteNotFound />;
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_invite_by_code', {
    p_invite_code: code,
  });

  const rawBundle = data as RawInviteBundle | null;

  if (error || !rawBundle || !rawBundle.guest) {
    return <InviteNotFound inviteCode={code} />;
  }

  const publicGuest = sanitizeGuestForPublic(rawBundle.guest);
  const filteredEvents = filterEventsForGuest(
    Array.isArray(rawBundle.events) ? rawBundle.events : [],
    publicGuest.allowed_events
  );
  const publicWishes: PublicWish[] = (
    Array.isArray(rawBundle.wishes) ? rawBundle.wishes : []
  ).map((wish) => ({
    id: wish.id,
    guest_name: wish.guest_name,
    message: wish.message,
    is_approved: wish.is_approved,
    created_at: wish.created_at,
  }));

  const settings: WeddingSettings = rawBundle.settings ?? {
    id: 1,
    couple_names: 'Our Wedding',
    wedding_date: '2027-01-31',
    venue_city: '',
    photo_upload_url: '',
    welcome_message:
      'With the blessings of our families, we invite you to celebrate our union.',
  };

  return (
    <main className="mx-auto w-full max-w-3xl overflow-x-hidden space-y-5 sm:space-y-7 px-3.5 py-5 pb-12 sm:px-6 sm:py-10">
      <InviteHeader guest={publicGuest} settings={settings} />

      <StayDetailsCard guest={publicGuest} />

      <section aria-labelledby="celebrations-heading" className="space-y-4">
        <div className="flex items-center gap-2.5 px-1">
          <CalendarHeart className="h-5 w-5 text-[#6B0F1A]" />
          <h2
            id="celebrations-heading"
            className="font-display text-2xl font-bold text-[#4A0810]"
          >
            Your Wedding Celebrations
          </h2>
        </div>

        {filteredEvents.length === 0 ? (
          <div className="royal-card rounded-2xl p-6 text-center text-sm text-[#2B1810]/75">
            Your celebration schedule is being finalized by the hosts.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                inviteCode={publicGuest.invite_code}
              />
            ))}
          </div>
        )}
      </section>

      <RsvpForm guest={publicGuest} events={filteredEvents} />

      <ShagunQrSection
        upiId={settings.shagun_upi_id}
        payeeName={settings.shagun_payee_name}
        coupleNames={settings.couple_names}
        guestName={publicGuest.guest_name}
        shagunNote={settings.shagun_note}
      />

      <PhotoUploadSection
        photoUploadUrl={settings.photo_upload_url}
        coupleNames={settings.couple_names}
      />

      <WishingWall
        inviteCode={publicGuest.invite_code}
        defaultGuestName={publicGuest.guest_name}
        initialWishes={publicWishes}
      />

      <footer className="pt-2 text-center text-xs text-[#2B1810]/60">
        With love &amp; warmth &bull; {settings.couple_names} &bull;{' '}
        {settings.venue_city}
      </footer>
    </main>
  );
}
