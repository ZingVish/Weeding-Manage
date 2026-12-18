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
    return NextResponse.json({ error: 'Task id is required.' }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  if (body.title !== undefined) {
    const title = String(body.title).trim();
    if (!title) {
      return NextResponse.json(
        { error: 'Task title cannot be empty.' },
        { status: 400 }
      );
    }
    updates.title = title;
  }
  if (body.category !== undefined) {
    updates.category = String(body.category).trim() || 'General';
  }
  if (body.assignee !== undefined) {
    updates.assignee = String(body.assignee).trim();
  }
  if (body.due_date !== undefined) {
    updates.due_date = String(body.due_date ?? '').trim() || null;
  }
  if (body.status !== undefined) {
    if (body.status !== 'Pending' && body.status !== 'Done') {
      return NextResponse.json(
        { error: 'status must be Pending or Done.' },
        { status: 400 }
      );
    }
    updates.status = body.status;
  }
  if (body.notes !== undefined) {
    updates.notes = String(body.notes).trim();
  }

  const { data, error } = await auth.supabase
    .from('wedding_tasks')
    .update(updates)
    .eq('id', id)
    .select('*')
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to update task.' },
      { status: 500 }
    );
  }
  if (!data) {
    return NextResponse.json({ error: 'Task not found.' }, { status: 404 });
  }

  return NextResponse.json({ task: data });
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
    return NextResponse.json({ error: 'Task id is required.' }, { status: 400 });
  }

  const { error } = await auth.supabase
    .from('wedding_tasks')
    .delete()
    .eq('id', id);

  if (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to delete task.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ deleted: true });
}
