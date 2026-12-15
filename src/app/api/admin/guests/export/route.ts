import { NextResponse } from 'next/server';
import { exportGuestsToCsv } from '@/lib/domain/csv';
import { requireAdminUser } from '@/lib/supabase/server';
import type { GuestRecord } from '@/types/wedding';

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return auth.errorResponse;
  }

  const { data, error } = await auth.supabase
    .from('guests')
    .select('*')
    .order('created_at', { ascending: true });

  if (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to export guests.' },
      { status: 500 }
    );
  }

  const csv = exportGuestsToCsv((data ?? []) as GuestRecord[]);

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="wedding-guests.csv"',
      'Cache-Control': 'no-store',
    },
  });
}
