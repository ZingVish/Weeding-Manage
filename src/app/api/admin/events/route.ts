import { NextResponse } from 'next/server';
import { normalizeInviteCode, sanitizeHttpUrl } from '@/lib/domain/invite';
import { requireAdminUser } from '@/lib/supabase/server';

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return auth.errorResponse;
  }

  const { data, error } = await auth.supabase
    .from('events')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('date', { ascending: true });

  if (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to load events.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ events: data ?? [] });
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

  const name = String(body.name ?? '').trim();
  const id = normalizeInviteCode(String(body.id ?? name));
  const date = String(body.date ?? '').trim();
  const time = String(body.time ?? '').trim();
  const venueName = String(body.venue_name ?? '').trim();

  if (!id || !name || !date || !time || !venueName) {
    return NextResponse.json(
      { error: 'id, name, date, time, and venue_name are required.' },
      { status: 400 }
    );
  }

  const rawMapsUrl = String(body.google_maps_url ?? '').trim();
  let safeMapsUrl = '';
  if (rawMapsUrl) {
    const validated = sanitizeHttpUrl(rawMapsUrl);
    if (!validated) {
      return NextResponse.json(
        { error: 'google_maps_url must be a valid http(s) URL.' },
        { status: 400 }
      );
    }
    safeMapsUrl = validated;
  }

  const sortOrder = Number(body.sort_order ?? 0);

  const { data, error } = await auth.supabase
    .from('events')
    .insert({
      id,
      name,
      date,
      time,
      venue_name: venueName,
      google_maps_url: safeMapsUrl,
      dress_code: String(body.dress_code ?? '').trim(),
      description: String(body.description ?? '').trim(),
      sort_order: Number.isFinite(sortOrder) ? Math.trunc(sortOrder) : 0,
    })
    .select('*')
    .single();

  if (error) {
    const status = error.code === '23505' ? 409 : 500;
    return NextResponse.json(
      { error: error.message || 'Failed to create event.' },
      { status }
    );
  }

  return NextResponse.json({ event: data }, { status: 201 });
}
