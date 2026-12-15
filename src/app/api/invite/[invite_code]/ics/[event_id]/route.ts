import { NextRequest, NextResponse } from 'next/server';
import { generateEventIcs } from '@/lib/domain/ics';
import { filterEventsForGuest, normalizeInviteCode } from '@/lib/domain/invite';
import { createClient } from '@/lib/supabase/server';
import type { PublicGuestInvite, WeddingEvent, WeddingSettings } from '@/types/wedding';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ invite_code: string; event_id: string }> }
) {
  const { invite_code, event_id } = await params;
  const code = normalizeInviteCode(invite_code);
  const cleanEventId = typeof event_id === 'string' ? event_id.trim() : '';

  if (!code || !cleanEventId) {
    return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_invite_by_code', {
    p_invite_code: code,
  });

  if (error) {
    return NextResponse.json(
      { error: 'Unable to load calendar invite.' },
      { status: 500 }
    );
  }

  const bundle = data as {
    guest?: PublicGuestInvite;
    events?: WeddingEvent[];
    settings?: WeddingSettings;
  } | null;

  if (!bundle || !bundle.guest) {
    return NextResponse.json({ error: 'Invite not found.' }, { status: 404 });
  }

  const allowedEvents = filterEventsForGuest(
    Array.isArray(bundle.events) ? bundle.events : [],
    bundle.guest.allowed_events
  );

  const event = allowedEvents.find((item) => item.id === cleanEventId);
  if (!event) {
    return NextResponse.json(
      { error: 'Event not found in your invitation.' },
      { status: 404 }
    );
  }

  const icsContent = generateEventIcs(event, bundle.settings?.couple_names);
  const safeFilename =
    event.id.replace(/[^a-zA-Z0-9_-]/g, '') || 'wedding-event';

  return new NextResponse(icsContent, {
    status: 200,
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="${safeFilename}.ics"`,
      'Cache-Control': 'no-store',
    },
  });
}
