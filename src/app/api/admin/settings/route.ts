import { NextResponse } from 'next/server';
import { sanitizeHttpUrl } from '@/lib/domain/invite';
import { requireAdminUser } from '@/lib/supabase/server';

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return auth.errorResponse;
  }

  const { data, error } = await auth.supabase
    .from('wedding_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to load wedding settings.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    settings: data ?? {
      id: 1,
      couple_names: 'Our Wedding',
      wedding_date: '2027-01-31',
      venue_city: '',
      photo_upload_url: '',
      welcome_message:
        'With the blessings of our families, we invite you to celebrate our union.',
    },
  });
}

export async function PATCH(request: Request) {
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

  const updates: Record<string, unknown> = { id: 1 };

  if (body.couple_names !== undefined) {
    const coupleNames = String(body.couple_names).trim();
    if (!coupleNames) {
      return NextResponse.json(
        { error: 'couple_names cannot be empty.' },
        { status: 400 }
      );
    }
    updates.couple_names = coupleNames;
  }

  if (body.wedding_date !== undefined) {
    const weddingDate = String(body.wedding_date).trim();
    if (!weddingDate) {
      return NextResponse.json(
        { error: 'wedding_date cannot be empty.' },
        { status: 400 }
      );
    }
    updates.wedding_date = weddingDate;
  }

  if (body.venue_city !== undefined) {
    const venueCity = String(body.venue_city).trim();
    if (!venueCity) {
      return NextResponse.json(
        { error: 'venue_city cannot be empty.' },
        { status: 400 }
      );
    }
    updates.venue_city = venueCity;
  }

  if (body.photo_upload_url !== undefined) {
    const rawPhotoUrl = String(body.photo_upload_url).trim();
    if (!rawPhotoUrl) {
      updates.photo_upload_url = '';
    } else {
      const validated = sanitizeHttpUrl(rawPhotoUrl);
      if (!validated) {
        return NextResponse.json(
          { error: 'photo_upload_url must be a valid http(s) URL.' },
          { status: 400 }
        );
      }
      updates.photo_upload_url = validated;
    }
  }

  if (body.welcome_message !== undefined) {
    updates.welcome_message = String(body.welcome_message).trim();
  }

  if (body.shagun_upi_id !== undefined) {
    const rawUpi = String(body.shagun_upi_id).trim();
    if (rawUpi && !/^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/.test(rawUpi)) {
      return NextResponse.json(
        { error: 'shagun_upi_id must be a valid UPI ID (e.g., name@okaxis).' },
        { status: 400 }
      );
    }
    updates.shagun_upi_id = rawUpi;
  }

  if (body.shagun_payee_name !== undefined) {
    updates.shagun_payee_name = String(body.shagun_payee_name).trim();
  }

  if (body.shagun_note !== undefined) {
    updates.shagun_note = String(body.shagun_note).trim();
  }

  if (body.weather_tip !== undefined) {
    updates.weather_tip = String(body.weather_tip).trim();
  }

  if (body.coordinators !== undefined) {
    if (!Array.isArray(body.coordinators)) {
      return NextResponse.json(
        { error: 'coordinators must be an array.' },
        { status: 400 }
      );
    }
    updates.coordinators = body.coordinators
      .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
      .map((c) => ({
        name: String(c.name ?? '').trim(),
        role: String(c.role ?? '').trim(),
        phone: String(c.phone ?? '').trim(),
      }))
      .filter((c) => c.name && c.phone)
      .slice(0, 12);
  }

  if (body.couple_story !== undefined) {
    if (!Array.isArray(body.couple_story)) {
      return NextResponse.json(
        { error: 'couple_story must be an array.' },
        { status: 400 }
      );
    }
    updates.couple_story = body.couple_story
      .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
      .map((s) => ({
        year: String(s.year ?? '').trim(),
        title: String(s.title ?? '').trim(),
        description: String(s.description ?? '').trim(),
      }))
      .filter((s) => s.title)
      .slice(0, 12);
  }

  if (body.gallery_photos !== undefined) {
    if (!Array.isArray(body.gallery_photos)) {
      return NextResponse.json(
        { error: 'gallery_photos must be an array.' },
        { status: 400 }
      );
    }
    const cleanPhotos: Array<{ url: string; caption: string }> = [];
    for (const item of body.gallery_photos) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const rawUrl = String(rec.url ?? '').trim();
      if (!rawUrl) continue;
      const safeUrl = sanitizeHttpUrl(rawUrl);
      if (!safeUrl) {
        return NextResponse.json(
          { error: 'Every gallery photo URL must be a valid http(s) URL.' },
          { status: 400 }
        );
      }
      cleanPhotos.push({
        url: safeUrl,
        caption: String(rec.caption ?? '').trim(),
      });
    }
    updates.gallery_photos = cleanPhotos.slice(0, 20);
  }

  const { data, error } = await auth.supabase
    .from('wedding_settings')
    .upsert(updates, { onConflict: 'id' })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to update wedding settings.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ settings: data });
}
