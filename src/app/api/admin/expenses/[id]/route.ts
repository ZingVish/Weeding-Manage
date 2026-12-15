import { NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/supabase/server';
import type { ExpenseCategory } from '@/types/wedding';

const VALID_EXPENSE_CATEGORIES: ReadonlySet<ExpenseCategory> = new Set([
  'Catering',
  'Decor',
  'Photography',
  'Venue',
  'Clothing',
  'Misc',
]);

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
    return NextResponse.json(
      { error: 'Expense ID is required.' },
      { status: 400 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};

  if (body.category !== undefined) {
    const category = body.category as ExpenseCategory;
    if (!VALID_EXPENSE_CATEGORIES.has(category)) {
      return NextResponse.json(
        { error: 'Invalid expense category.' },
        { status: 400 }
      );
    }
    updates.category = category;
  }

  if (body.vendor_name !== undefined) {
    const vendorName = String(body.vendor_name).trim();
    if (!vendorName) {
      return NextResponse.json(
        { error: 'vendor_name cannot be empty.' },
        { status: 400 }
      );
    }
    updates.vendor_name = vendorName;
  }

  if (body.total_amount !== undefined) {
    const totalAmount = Number(body.total_amount);
    if (!Number.isFinite(totalAmount) || totalAmount < 0) {
      return NextResponse.json(
        { error: 'total_amount must be a non-negative number.' },
        { status: 400 }
      );
    }
    updates.total_amount = totalAmount;
  }

  if (body.paid_amount !== undefined) {
    const paidAmount = Number(body.paid_amount);
    if (!Number.isFinite(paidAmount) || paidAmount < 0) {
      return NextResponse.json(
        { error: 'paid_amount must be a non-negative number.' },
        { status: 400 }
      );
    }
    updates.paid_amount = paidAmount;
  }

  if (body.due_date !== undefined) {
    const dueDateRaw =
      body.due_date === null ? '' : String(body.due_date).trim();
    updates.due_date = dueDateRaw ? dueDateRaw : null;
  }

  if (body.notes !== undefined) {
    updates.notes = String(body.notes).trim();
  }

  const { data, error } = await auth.supabase
    .from('expenses')
    .update(updates)
    .eq('id', id)
    .select('*')
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to update expense.' },
      { status: 500 }
    );
  }
  if (!data) {
    return NextResponse.json({ error: 'Expense not found.' }, { status: 404 });
  }

  return NextResponse.json({ expense: data });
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
    return NextResponse.json(
      { error: 'Expense ID is required.' },
      { status: 400 }
    );
  }

  const { error } = await auth.supabase.from('expenses').delete().eq('id', id);

  if (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to delete expense.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ deleted: true, id });
}
