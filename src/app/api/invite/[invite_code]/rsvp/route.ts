import { NextRequest, NextResponse } from 'next/server';
import {
  normalizeInviteCode,
  sanitizeGuestForPublic,
  validateRsvpSubmission,
} from '@/lib/domain/invite';
import { createClient } from '@/lib/supabase/server';
import type { GuestRecord, RsvpSubmissionInput } from '@/types/wedding';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ invite_code: string }> }
) {
  const { invite_code } = await params;
  const code = normalizeInviteCode(invite_code);

  if (!code) {
    return NextResponse.json({ error: 'Invite not found.' }, { status: 404 });
  }

  let body: RsvpSubmissionInput;
  try {
    body = (await request.json()) as RsvpSubmissionInput;
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data: bundleData, error: fetchError } = await supabase.rpc(
    'get_invite_by_code',
    { p_invite_code: code }
  );

  if (fetchError) {
    return NextResponse.json(
      { error: 'Unable to verify invitation.' },
      { status: 500 }
    );
  }

  const bundle = bundleData as { guest?: GuestRecord } | null;
  if (!bundle || !bundle.guest) {
    return NextResponse.json({ error: 'Invite not found.' }, { status: 404 });
  }

  const validation = validateRsvpSubmission(bundle.guest, body);
  if (!validation.valid) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const { data: updatedGuest, error: updateError } = await supabase.rpc(
    'submit_guest_rsvp',
    {
      p_invite_code: code,
      p_rsvp_status: validation.sanitized.rsvp_status,
      p_confirmed_pax: validation.sanitized.confirmed_pax,
      p_event_rsvps: validation.sanitized.event_rsvps,
      p_arrival_details: validation.sanitized.arrival_details,
    }
  );

  if (updateError || !updatedGuest) {
    return NextResponse.json(
      { error: updateError?.message || 'Unable to save RSVP.' },
      { status: 400 }
    );
  }

  const sanitizedGuest = sanitizeGuestForPublic(updatedGuest as GuestRecord);
  return NextResponse.json({ guest: sanitizedGuest }, { status: 200 });
}
