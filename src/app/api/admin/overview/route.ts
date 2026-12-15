import { NextResponse } from 'next/server';
import { computeAdminOverviewStats } from '@/lib/domain/admin-stats';
import { requireAdminUser } from '@/lib/supabase/server';
import type {
  ExpenseRecord,
  GuestRecord,
  WeddingEvent,
  WeddingSettings,
  WishRecord,
} from '@/types/wedding';

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return auth.errorResponse;
  }

  const { supabase } = auth;

  const [guestsRes, eventsRes, settingsRes, wishesRes, expensesRes] =
    await Promise.all([
      supabase
        .from('guests')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('events')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('date', { ascending: true }),
      supabase.from('wedding_settings').select('*').eq('id', 1).maybeSingle(),
      supabase
        .from('wishes')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('expenses')
        .select('*')
        .order('created_at', { ascending: false }),
    ]);

  const firstError =
    guestsRes.error ||
    eventsRes.error ||
    settingsRes.error ||
    wishesRes.error ||
    expensesRes.error;

  if (firstError) {
    return NextResponse.json(
      { error: firstError.message || 'Failed to load admin overview.' },
      { status: 500 }
    );
  }

  const guests = (guestsRes.data ?? []) as GuestRecord[];
  const events = (eventsRes.data ?? []) as WeddingEvent[];
  const wishes = (wishesRes.data ?? []) as WishRecord[];
  const expenses = (expensesRes.data ?? []) as ExpenseRecord[];
  const settings: WeddingSettings = (settingsRes.data as WeddingSettings | null) ?? {
    id: 1,
    couple_names: 'Aarav & Ananya',
    wedding_date: '2027-01-31',
    venue_city: 'Udaipur, Rajasthan',
    photo_upload_url: 'https://drive.google.com',
    welcome_message:
      'With the blessings of our families, we invite you to celebrate our union.',
  };

  const stats = computeAdminOverviewStats(guests, events);

  return NextResponse.json({
    guests,
    events,
    settings,
    wishes,
    expenses,
    stats,
  });
}
