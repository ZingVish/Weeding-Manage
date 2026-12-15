import { NextResponse } from 'next/server';
import { normalizeInviteCode } from '@/lib/domain/invite';
import { requireAdminUser } from '@/lib/supabase/server';
import type {
  ArrivalDetails,
  GuestCategory,
  RsvpStatus,
  WeddingSide,
} from '@/types/wedding';

const VALID_SIDES: ReadonlySet<WeddingSide> = new Set(['Groom', 'Bride']);
const VALID_CATEGORIES: ReadonlySet<GuestCategory> = new Set([
  'Family',
  'Friends',
  'Colleagues',
  'VIP',
]);
const VALID_RSVP_STATUSES: ReadonlySet<RsvpStatus> = new Set([
  'Pending',
  'Confirmed',
  'Declined',
]);

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return auth.errorResponse;
  }

  const { data, error } = await auth.supabase
    .from('guests')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to load guests.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ guests: data ?? [] });
}

export async function POST(request: Request) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return auth.errorResponse;
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const inviteCode = normalizeInviteCode(String(body.invite_code ?? ''));
  const guestName = String(body.guest_name ?? '').trim();

  if (!inviteCode) {
    return NextResponse.json(
      { error: 'invite_code is required.' },
      { status: 400 }
    );
  }
  if (!guestName) {
    return NextResponse.json(
      { error: 'guest_name is required.' },
      { status: 400 }
    );
  }

  const side = (body.side ?? 'Groom') as WeddingSide;
  if (!VALID_SIDES.has(side)) {
    return NextResponse.json(
      { error: 'Invalid side. Expected Groom or Bride.' },
      { status: 400 }
    );
  }

  const category = (body.category ?? 'Family') as GuestCategory;
  if (!VALID_CATEGORIES.has(category)) {
    return NextResponse.json(
      { error: 'Invalid category. Expected Family, Friends, Colleagues, or VIP.' },
      { status: 400 }
    );
  }

  const maxPax = Number(body.max_pax ?? 1);
  if (!Number.isInteger(maxPax) || maxPax < 1) {
    return NextResponse.json(
      { error: 'max_pax must be an integer >= 1.' },
      { status: 400 }
    );
  }

  const rsvpStatus = (body.rsvp_status ?? 'Pending') as RsvpStatus;
  if (!VALID_RSVP_STATUSES.has(rsvpStatus)) {
    return NextResponse.json(
      { error: 'Invalid rsvp_status.' },
      { status: 400 }
    );
  }

  let confirmedPax =
    body.confirmed_pax === undefined ? 0 : Number(body.confirmed_pax);
  if (!Number.isInteger(confirmedPax) || confirmedPax < 0 || confirmedPax > maxPax) {
    return NextResponse.json(
      { error: `confirmed_pax must be an integer between 0 and ${maxPax}.` },
      { status: 400 }
    );
  }
  if (rsvpStatus === 'Declined') {
    confirmedPax = 0;
  }

  const shagunAmount =
    body.shagun_amount === undefined ? 0 : Number(body.shagun_amount);
  if (!Number.isFinite(shagunAmount) || shagunAmount < 0) {
    return NextResponse.json(
      { error: 'shagun_amount must be a non-negative number.' },
      { status: 400 }
    );
  }

  const allowedEvents = Array.isArray(body.allowed_events)
    ? Array.from(
        new Set(
          body.allowed_events
            .map((ev) => String(ev).trim().toLowerCase())
            .filter(Boolean)
        )
      )
    : [];

  const rawEventRsvps =
    body.event_rsvps &&
    typeof body.event_rsvps === 'object' &&
    !Array.isArray(body.event_rsvps)
      ? (body.event_rsvps as Record<string, unknown>)
      : {};
  const eventRsvps: Record<string, boolean> = {};
  for (const eventId of allowedEvents) {
    eventRsvps[eventId] = rsvpStatus === 'Declined' ? false : Boolean(rawEventRsvps[eventId]);
  }

  const arrivalDetails: ArrivalDetails =
    body.arrival_details &&
    typeof body.arrival_details === 'object' &&
    !Array.isArray(body.arrival_details)
      ? (body.arrival_details as ArrivalDetails)
      : {};

  const insertRow = {
    invite_code: inviteCode,
    guest_name: guestName,
    phone: String(body.phone ?? '').trim(),
    side,
    category,
    max_pax: maxPax,
    confirmed_pax: confirmedPax,
    allowed_events: allowedEvents,
    event_rsvps: eventRsvps,
    rsvp_status: rsvpStatus,
    arrival_details: arrivalDetails,
    hotel_room: String(body.hotel_room ?? '').trim(),
    shagun_amount: shagunAmount,
    shagun_note: String(body.shagun_note ?? '').trim(),
    notes: String(body.notes ?? '').trim(),
  };

  const { data, error } = await auth.supabase
    .from('guests')
    .insert(insertRow)
    .select('*')
    .single();

  if (error) {
    const status = error.code === '23505' ? 409 : 500;
    return NextResponse.json(
      { error: error.message || 'Failed to create guest.' },
      { status }
    );
  }

  return NextResponse.json({ guest: data }, { status: 201 });
}
