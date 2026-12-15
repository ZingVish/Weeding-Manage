import { NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/supabase/server';

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return auth.errorResponse;
  }

  const { data, error } = await auth.supabase
    .from('wishes')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to load wishes.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ wishes: data ?? [] });
}
