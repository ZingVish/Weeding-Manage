import { NextResponse } from 'next/server';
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
    return NextResponse.json({ error: 'Wish ID is required.' }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  if (typeof body.is_approved !== 'boolean') {
    return NextResponse.json(
      { error: 'is_approved boolean is required.' },
      { status: 400 }
    );
  }

  const { data, error } = await auth.supabase
    .from('wishes')
    .update({ is_approved: body.is_approved })
    .eq('id', id)
    .select('*')
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to update wish.' },
      { status: 500 }
    );
  }
  if (!data) {
    return NextResponse.json({ error: 'Wish not found.' }, { status: 404 });
  }

  return NextResponse.json({ wish: data });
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
    return NextResponse.json({ error: 'Wish ID is required.' }, { status: 400 });
  }

  const { error } = await auth.supabase.from('wishes').delete().eq('id', id);

  if (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to delete wish.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ deleted: true, id });
}
