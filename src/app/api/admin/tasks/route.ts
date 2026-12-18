import { NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/supabase/server';

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return auth.errorResponse;
  }

  const { data, error } = await auth.supabase
    .from('wedding_tasks')
    .select('*')
    .order('status', { ascending: false })
    .order('due_date', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to load wedding tasks.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ tasks: data ?? [] });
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

  const title = String(body.title ?? '').trim();
  if (!title) {
    return NextResponse.json(
      { error: 'Task title is required.' },
      { status: 400 }
    );
  }

  const category = String(body.category ?? 'General').trim() || 'General';
  const assignee = String(body.assignee ?? '').trim();
  const dueDate = String(body.due_date ?? '').trim() || null;
  const status = body.status === 'Done' ? 'Done' : 'Pending';
  const notes = String(body.notes ?? '').trim();

  const { data, error } = await auth.supabase
    .from('wedding_tasks')
    .insert({
      title,
      category,
      assignee,
      due_date: dueDate,
      status,
      notes,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to create task.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ task: data }, { status: 201 });
}
