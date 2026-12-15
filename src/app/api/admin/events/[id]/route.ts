import { NextResponse } from 'next/server';
import { sanitizeHttpUrl } from '@/lib/domain/invite';
import { requireAdminUser } from '@/lib/supabase/server';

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
    return NextResponse.json({ error: 'Event ID is required.' }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};

  if (body.name !== undefined) {
    const name = String(body.name).trim();
    if (!name) {
      return NextResponse.json(
        { error: 'Event name cannot be empty.' },
        { status: 400 }
      );
    }
    updates.name = name;
  }

  if (body.date !== undefined) {
    const date = String(body.date).trim();
    if (!date) {
      return NextResponse.json(
        { error: 'Event date cannot be empty.' },
        { status: 400 }
      );
    }
    updates.date = date;
  }

  if (body.time !== undefined) {
    const time = String(body.time).trim();
    if (!time) {
      return NextResponse.json(
        { error: 'Event time cannot be empty.' },
        { status: 400 }
      );
    }
    updates.time = time;
  }

  if (body.venue_name !== undefined) {
    const venueName = String(body.venue_name).trim();
    if (!venueName) {
      return NextResponse.json(
        { error: 'Venue name cannot be empty.' },
        { status: 400 }
      );
    }
    updates.venue_name = venueName;
  }

  if (body.google_maps_url !== undefined) {
    const rawMaps = String(body.google_maps_url).trim();
    if (!rawMaps) {
      updates.google_maps_url = '';
    } else {
      const validated = sanitizeHttpUrl(rawMaps);
      if (!validated) {
        return NextResponse.json(
          { error: 'google_maps_url must be a valid http(s) URL.' },
          { status: 400 }
        );
      }
      updates.google_maps_url = validated;
    }
  }

  if (body.dress_code !== undefined) {
    updates.dress_code = String(body.dress_code).trim();
  }

  if (body.description !== undefined) {
    updates.description = String(body.description).trim();
  }

  if (body.sort_order !== undefined) {
    const sortOrder = Number(body.sort_order);
    if (!Number.isFinite(sortOrder)) {
      return NextResponse.json(
        { error: 'sort_order must be a number.' },
        { status: 400 }
      );
    }
    updates.sort_order = Math.trunc(sortOrder);
  }

  const { data, error } = await auth.supabase
    .from('events')
    .update(updates)
    .eq('id', id)
    .select('*')
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to update event.' },
      { status: 500 }
    );
  }
  if (!data) {
    return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
  }

  return NextResponse.json({ event: data });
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
    return NextResponse.json({ error: 'Event ID is required.' }, { status: 400 });
  }

  const { error } = await auth.supabase.from('events').delete().eq('id', id);

  if (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to delete event.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ deleted: true, id });
}
