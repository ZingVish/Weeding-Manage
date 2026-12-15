import { NextResponse } from 'next/server';
import { normalizeInviteCode } from '@/lib/domain/invite';
import { requireAdminUser } from '@/lib/supabase/server';
import type {
  ArrivalDetails,
  GuestCategory,
  GuestRecord,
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

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return auth.errorResponse;
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: 'Guest ID is required.' }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const { data: existing, error: fetchError } = await auth.supabase
    .from('guests')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (fetchError) {
    return NextResponse.json(
      { error: fetchError.message || 'Failed to load guest.' },
      { status: 500 }
    );
  }
  if (!existing) {
    return NextResponse.json({ error: 'Guest not found.' }, { status: 404 });
  }

  const current = existing as GuestRecord;
  const updates: Record<string, unknown> = {};

  if (body.invite_code !== undefined) {
    const normalized = normalizeInviteCode(String(body.invite_code));
    if (!normalized) {
      return NextResponse.json(
        { error: 'invite_code cannot be empty.' },
        { status: 400 }
      );
    }
    updates.invite_code = normalized;
  }

  if (body.guest_name !== undefined) {
    const guestName = String(body.guest_name).trim();
    if (!guestName) {
      return NextResponse.json(
        { error: 'guest_name cannot be empty.' },
        { status: 400 }
      );
    }
    updates.guest_name = guestName;
  }

  if (body.phone !== undefined) {
    updates.phone = String(body.phone).trim();
  }

  if (body.side !== undefined) {
    const side = body.side as WeddingSide;
    if (!VALID_SIDES.has(side)) {
      return NextResponse.json({ error: 'Invalid side.' }, { status: 400 });
    }
    updates.side = side;
  }

  if (body.category !== undefined) {
    const category = body.category as GuestCategory;
    if (!VALID_CATEGORIES.has(category)) {
      return NextResponse.json({ error: 'Invalid category.' }, { status: 400 });
    }
    updates.category = category;
  }

  const nextMaxPax =
    body.max_pax !== undefined ? Number(body.max_pax) : current.max_pax;
  if (!Number.isInteger(nextMaxPax) || nextMaxPax < 1) {
    return NextResponse.json(
      { error: 'max_pax must be an integer >= 1.' },
      { status: 400 }
    );
  }
  if (body.max_pax !== undefined) {
    updates.max_pax = nextMaxPax;
  }

  const nextRsvpStatus =
    body.rsvp_status !== undefined
      ? (body.rsvp_status as RsvpStatus)
      : current.rsvp_status;
  if (!VALID_RSVP_STATUSES.has(nextRsvpStatus)) {
    return NextResponse.json({ error: 'Invalid rsvp_status.' }, { status: 400 });
  }
  if (body.rsvp_status !== undefined) {
    updates.rsvp_status = nextRsvpStatus;
  }

  let nextConfirmedPax =
    body.confirmed_pax !== undefined
      ? Number(body.confirmed_pax)
      : Math.min(current.confirmed_pax, nextMaxPax);
  if (
    !Number.isInteger(nextConfirmedPax) ||
    nextConfirmedPax < 0 ||
    nextConfirmedPax > nextMaxPax
  ) {
    return NextResponse.json(
      { error: `confirmed_pax must be an integer between 0 and ${nextMaxPax}.` },
      { status: 400 }
    );
  }
  if (nextRsvpStatus === 'Declined') {
    nextConfirmedPax = 0;
  }
  if (
    body.confirmed_pax !== undefined ||
    body.max_pax !== undefined ||
    body.rsvp_status !== undefined
  ) {
    updates.confirmed_pax = nextConfirmedPax;
  }

  if (body.allowed_events !== undefined) {
    if (!Array.isArray(body.allowed_events)) {
      return NextResponse.json(
        { error: 'allowed_events must be an array.' },
        { status: 400 }
      );
    }
    const allowedEvents = Array.from(
      new Set(
        body.allowed_events
          .map((ev) => String(ev).trim().toLowerCase())
          .filter(Boolean)
      )
    );
    updates.allowed_events = allowedEvents;

    // Keep event_rsvps keys synced with allowed_events
    const baseEventRsvps =
      body.event_rsvps &&
      typeof body.event_rsvps === 'object' &&
      !Array.isArray(body.event_rsvps)
        ? (body.event_rsvps as Record<string, boolean>)
        : current.event_rsvps || {};
    const filteredRsvps: Record<string, boolean> = {};
    for (const evId of allowedEvents) {
      if (baseEventRsvps[evId] !== undefined) {
        filteredRsvps[evId] = Boolean(baseEventRsvps[evId]);
      }
    }
    updates.event_rsvps = filteredRsvps;
  } else if (body.event_rsvps !== undefined) {
    if (
      !body.event_rsvps ||
      typeof body.event_rsvps !== 'object' ||
      Array.isArray(body.event_rsvps)
    ) {
      return NextResponse.json(
        { error: 'event_rsvps must be an object.' },
        { status: 400 }
      );
    }
    updates.event_rsvps = body.event_rsvps;
  }

  if (body.arrival_details !== undefined) {
    if (
      !body.arrival_details ||
      typeof body.arrival_details !== 'object' ||
      Array.isArray(body.arrival_details)
    ) {
      return NextResponse.json(
        { error: 'arrival_details must be an object.' },
        { status: 400 }
      );
    }
    updates.arrival_details = {
      ...(current.arrival_details || {}),
      ...(body.arrival_details as ArrivalDetails),
    };
  }

  if (body.hotel_room !== undefined) {
    updates.hotel_room = String(body.hotel_room).trim();
  }

  if (body.shagun_amount !== undefined) {
    const shagunAmount = Number(body.shagun_amount);
    if (!Number.isFinite(shagunAmount) || shagunAmount < 0) {
      return NextResponse.json(
        { error: 'shagun_amount must be a non-negative number.' },
        { status: 400 }
      );
    }
    updates.shagun_amount = shagunAmount;
  }

  if (body.shagun_note !== undefined) {
    updates.shagun_note = String(body.shagun_note).trim();
  }

  if (body.notes !== undefined) {
    updates.notes = String(body.notes).trim();
  }

  const { data: updated, error: updateError } = await auth.supabase
    .from('guests')
    .update(updates)
    .eq('id', id)
    .select('*')
    .single();

  if (updateError) {
    const status = updateError.code === '23505' ? 409 : 500;
    return NextResponse.json(
      { error: updateError.message || 'Failed to update guest.' },
      { status }
    );
  }

  return NextResponse.json({ guest: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return auth.errorResponse;
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: 'Guest ID is required.' }, { status: 400 });
  }

  const { error } = await auth.supabase.from('guests').delete().eq('id', id);

  if (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to delete guest.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ deleted: true, id });
}
