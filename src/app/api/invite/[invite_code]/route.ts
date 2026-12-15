import { NextResponse } from 'next/server';
import {
  filterEventsForGuest,
  normalizeInviteCode,
  sanitizeGuestForPublic,
} from '@/lib/domain/invite';
import { createClient } from '@/lib/supabase/server';
import type {
  GuestRecord,
  InviteBundle,
  PublicWish,
  WeddingEvent,
  WeddingSettings,
} from '@/types/wedding';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ invite_code: string }> }
) {
  const { invite_code } = await params;
  const code = normalizeInviteCode(invite_code);

  if (!code) {
    return NextResponse.json({ error: 'Invite not found.' }, { status: 404 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_invite_by_code', {
    p_invite_code: code,
  });

  if (error) {
    return NextResponse.json(
      { error: 'Unable to load invitation.' },
      { status: 500 }
    );
  }

  const rawBundle = data as
    | (Omit<InviteBundle, 'guest' | 'wishes'> & {
        guest?: GuestRecord;
        wishes?: Array<PublicWish & { invite_code?: string }>;
      })
    | null;

  if (!rawBundle || !rawBundle.guest) {
    return NextResponse.json({ error: 'Invite not found.' }, { status: 404 });
  }

  const publicGuest = sanitizeGuestForPublic(rawBundle.guest);
  const filteredEvents: WeddingEvent[] = filterEventsForGuest(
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

  const settings: WeddingSettings = rawBundle.settings;

  const responseBundle: InviteBundle = {
    guest: publicGuest,
    events: filteredEvents,
    settings,
    wishes: publicWishes,
  };

  return NextResponse.json(responseBundle, { status: 200 });
}
