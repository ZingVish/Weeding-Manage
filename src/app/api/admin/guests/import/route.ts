import { NextResponse } from 'next/server';
import { parseGuestsCsv } from '@/lib/domain/csv';
import { normalizeInviteCode } from '@/lib/domain/invite';
import { requireAdminUser } from '@/lib/supabase/server';

export async function POST(request: Request) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return auth.errorResponse;
  }

  let csvText = '';
  const contentType = request.headers.get('content-type') || '';

  try {
    if (contentType.includes('application/json')) {
      const body = (await request.json()) as { csv?: string; csvText?: string };
      csvText = String(body.csvText ?? body.csv ?? '');
    } else if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file');
      const rawText = formData.get('csvText');
      if (file && typeof file === 'object' && 'text' in file) {
        csvText = await (file as File).text();
      } else if (typeof rawText === 'string') {
        csvText = rawText;
      }
    } else {
      csvText = await request.text();
    }
  } catch {
    return NextResponse.json(
      { error: 'Failed to read CSV payload.' },
      { status: 400 }
    );
  }

  const { guests, errors } = parseGuestsCsv(csvText);
  if (guests.length === 0) {
    return NextResponse.json(
      {
        error: errors[0] || 'No valid guest rows found in CSV.',
        errors,
        importedCount: 0,
      },
      { status: 400 }
    );
  }

  const dedupedByCode = new Map<
    string,
    {
      invite_code: string;
      guest_name: string;
      phone: string;
      side: string;
      category: string;
      max_pax: number;
      confirmed_pax: number;
      rsvp_status: string;
      allowed_events: string[];
      hotel_room: string;
      shagun_amount: number;
      shagun_note: string;
      notes: string;
    }
  >();

  for (const guest of guests) {
    const inviteCode = normalizeInviteCode(guest.invite_code || '');
    if (!inviteCode) continue;
    dedupedByCode.set(inviteCode, {
      invite_code: inviteCode,
      guest_name: guest.guest_name || '',
      phone: guest.phone || '',
      side: guest.side || 'Groom',
      category: guest.category || 'Family',
      max_pax: guest.max_pax ?? 1,
      confirmed_pax: guest.confirmed_pax ?? 0,
      rsvp_status: guest.rsvp_status || 'Pending',
      allowed_events: guest.allowed_events || [],
      hotel_room: guest.hotel_room || '',
      shagun_amount: guest.shagun_amount ?? 0,
      shagun_note: guest.shagun_note || '',
      notes: guest.notes || '',
    });
  }

  const dedupedRows = Array.from(dedupedByCode.values());
  if (dedupedRows.length === 0) {
    return NextResponse.json(
      {
        error: errors[0] || 'No valid guest rows found in CSV.',
        errors,
        importedCount: 0,
      },
      { status: 400 }
    );
  }

  const { data, error } = await auth.supabase
    .from('guests')
    .upsert(dedupedRows, { onConflict: 'invite_code' })
    .select('*');

  if (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to import guests.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    importedCount: data?.length ?? dedupedRows.length,
    guests: data ?? [],
    errors,
  });
}
