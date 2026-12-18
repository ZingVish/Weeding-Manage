import CoordinatorsCard from '@/components/invite/CoordinatorsCard';
import DownloadInviteCard from '@/components/invite/DownloadInviteCard';
import EventCard from '@/components/invite/EventCard';
import InviteHeader from '@/components/invite/InviteHeader';
import InviteNotFound from '@/components/invite/InviteNotFound';
import {
  CelebrationsSectionHeading,
  EmptyCelebrationsMessage,
  InvitePageFooter,
} from '@/components/invite/InvitePageChrome';
import LiveCountdownWeather from '@/components/invite/LiveCountdownWeather';
import PhotoUploadSection from '@/components/invite/PhotoUploadSection';
import RsvpForm from '@/components/invite/RsvpForm';
import ShagunQrSection from '@/components/invite/ShagunQrSection';
import StayDetailsCard from '@/components/invite/StayDetailsCard';
import StoryAndGallery from '@/components/invite/StoryAndGallery';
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

  const hasStoryOrGallery =
    (Array.isArray(settings.couple_story) &&
      settings.couple_story.some((s) => s?.title?.trim())) ||
    (Array.isArray(settings.gallery_photos) &&
      settings.gallery_photos.some((p) => p?.url?.trim()));

  const hasCoordinators =
    Array.isArray(settings.coordinators) &&
    settings.coordinators.some((c) => c?.name?.trim() && c?.phone?.trim());

  const hasShagun = Boolean((settings.shagun_upi_id || '').trim());

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#FDFBF4] text-[#3D3A34]">
      {/* Band 1: Sticky Nav + Full-Bleed Deep Emerald Hero */}
      <InviteHeader guest={publicGuest} settings={settings} />

      {/* Band 2: Full-Bleed Soft Sage Celebrations, Stay & Keepsake */}
      <section
        id="celebrations"
        aria-labelledby="celebrations-heading"
        className="sage-band w-full px-4 py-16 sm:px-6 sm:py-24"
      >
        <div className="mx-auto max-w-3xl space-y-10">
          <div id="celebrations-heading">
            <CelebrationsSectionHeading />
          </div>

          <StayDetailsCard guest={publicGuest} />

          {filteredEvents.length === 0 ? (
            <EmptyCelebrationsMessage />
          ) : (
            <div className="space-y-6">
              {filteredEvents.map((event, idx) => (
                <EventCard
                  key={event.id}
                  event={event}
                  inviteCode={publicGuest.invite_code}
                  index={idx}
                />
              ))}
            </div>
          )}

          <DownloadInviteCard
            guest={publicGuest}
            events={filteredEvents}
            settings={settings}
          />
        </div>
      </section>

      {/* Band 3: Full-Bleed Deep Emerald Live Countdown & Weather Tip */}
      <LiveCountdownWeather
        weddingDate={settings.wedding_date}
        weatherTip={settings.weather_tip}
      />

      {/* Band 4: Full-Bleed Warm Ivory RSVP */}
      <section
        id="rsvp"
        className="ivory-band w-full px-4 py-16 sm:px-6 sm:py-24"
      >
        <div className="mx-auto max-w-2xl">
          <RsvpForm guest={publicGuest} events={filteredEvents} />
        </div>
      </section>

      {/* Band 5 (Optional): Story & Gallery on Soft Sage */}
      {hasStoryOrGallery && (
        <section className="sage-band w-full border-t border-[#D4BA7A]/20 px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-3xl">
            <StoryAndGallery
              story={settings.couple_story}
              photos={settings.gallery_photos}
            />
          </div>
        </section>
      )}

      {/* Band 6 (Optional): Digital Shagun & Shared Photo Upload on Warm Ivory */}
      {(hasShagun || Boolean((settings.photo_upload_url || '').trim())) && (
        <section className="ivory-band w-full border-t border-[#E6DEC8] px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-3xl space-y-12">
            {hasShagun && (
              <ShagunQrSection
                upiId={settings.shagun_upi_id}
                payeeName={settings.shagun_payee_name}
                coupleNames={settings.couple_names}
                guestName={publicGuest.guest_name}
                shagunNote={settings.shagun_note}
              />
            )}

            <PhotoUploadSection
              photoUploadUrl={settings.photo_upload_url}
              coupleNames={settings.couple_names}
            />
          </div>
        </section>
      )}

      {/* Band 7: Digital Wishing Wall & Coordinators on Soft Sage */}
      <section
        id="wishes"
        className="sage-band w-full border-t border-[#D4BA7A]/20 px-4 py-16 sm:px-6 sm:py-24"
      >
        <div className="mx-auto max-w-3xl space-y-14">
          <WishingWall
            inviteCode={publicGuest.invite_code}
            defaultGuestName={publicGuest.guest_name}
            initialWishes={publicWishes}
          />

          {hasCoordinators && (
            <CoordinatorsCard coordinators={settings.coordinators} />
          )}
        </div>
      </section>

      {/* Band 8: Compact Deep Emerald Footer */}
      <InvitePageFooter
        coupleNames={settings.couple_names}
        weddingDate={settings.wedding_date}
        venueCity={settings.venue_city}
      />
    </div>
  );
}
