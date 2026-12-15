import { NextRequest, NextResponse } from 'next/server';
import { normalizeInviteCode } from '@/lib/domain/invite';
import { createClient } from '@/lib/supabase/server';
import type { PublicWish } from '@/types/wedding';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ invite_code: string }> }
) {
  const { invite_code } = await params;
  const code = normalizeInviteCode(invite_code);

  if (!code) {
    return NextResponse.json({ error: 'Invite not found.' }, { status: 404 });
  }

  let body: { guest_name?: unknown; message?: unknown };
  try {
    body = (await request.json()) as { guest_name?: unknown; message?: unknown };
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const guestName =
    typeof body.guest_name === 'string' ? body.guest_name.trim() : '';
  const message =
    typeof body.message === 'string' ? body.message.trim() : '';

  if (!guestName) {
    return NextResponse.json(
      { error: 'Please enter your name.' },
      { status: 400 }
    );
  }

  if (message.length < 1 || message.length > 500) {
    return NextResponse.json(
      { error: 'Please write a blessing between 1 and 500 characters.' },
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

  const bundle = bundleData as { guest?: unknown } | null;
  if (!bundle || !bundle.guest) {
    return NextResponse.json({ error: 'Invite not found.' }, { status: 404 });
  }

  const { data: wishData, error: wishError } = await supabase.rpc(
    'submit_guest_wish',
    {
      p_invite_code: code,
      p_guest_name: guestName,
      p_message: message,
    }
  );

  if (wishError || !wishData) {
    return NextResponse.json(
      { error: wishError?.message || 'Unable to submit blessing.' },
      { status: 400 }
    );
  }

  const rawWish = wishData as PublicWish & { invite_code?: string };
  const publicWish: PublicWish = {
    id: rawWish.id,
    guest_name: rawWish.guest_name,
    message: rawWish.message,
    is_approved: rawWish.is_approved,
    created_at: rawWish.created_at,
  };

  return NextResponse.json(
    { wish: publicWish, pendingModeration: true },
    { status: 201 }
  );
}
