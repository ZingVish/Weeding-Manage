import HomeInviteLookup from '@/components/invite/HomeInviteLookup';
import { createClient, hasSupabaseEnv } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let coupleNames = 'Our Wedding';
  let weddingDate = '2027-01-31';
  let venueCity = '';

  if (hasSupabaseEnv()) {
    try {
      const supabase = await createClient();
      const { data } = await supabase
        .from('wedding_settings')
        .select('couple_names, wedding_date, venue_city')
        .eq('id', 1)
        .maybeSingle();

      if (data) {
        if (data.couple_names) coupleNames = data.couple_names;
        if (data.wedding_date) weddingDate = data.wedding_date;
        if (data.venue_city) venueCity = data.venue_city;
      }
    } catch {
      // Fallback gracefully if DB is unreachable
    }
  }

  return (
    <HomeInviteLookup
      coupleNames={coupleNames}
      weddingDate={weddingDate}
      venueCity={venueCity}
    />
  );
}
