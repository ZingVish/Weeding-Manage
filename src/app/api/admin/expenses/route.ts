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

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return auth.errorResponse;
  }

  const { data, error } = await auth.supabase
    .from('expenses')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to load expenses.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ expenses: data ?? [] });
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

  const category = body.category as ExpenseCategory;
  if (!VALID_EXPENSE_CATEGORIES.has(category)) {
    return NextResponse.json(
      { error: 'Invalid expense category.' },
      { status: 400 }
    );
  }

  const vendorName = String(body.vendor_name ?? '').trim();
  if (!vendorName) {
    return NextResponse.json(
      { error: 'vendor_name is required.' },
      { status: 400 }
    );
  }

  const totalAmount = Number(body.total_amount ?? 0);
  const paidAmount = Number(body.paid_amount ?? 0);

  if (!Number.isFinite(totalAmount) || totalAmount < 0) {
    return NextResponse.json(
      { error: 'total_amount must be a non-negative number.' },
      { status: 400 }
    );
  }

  if (!Number.isFinite(paidAmount) || paidAmount < 0) {
    return NextResponse.json(
      { error: 'paid_amount must be a non-negative number.' },
      { status: 400 }
    );
  }

  const dueDateRaw = String(body.due_date ?? '').trim();
  const dueDate = dueDateRaw ? dueDateRaw : null;

  const { data, error } = await auth.supabase
    .from('expenses')
    .insert({
      category,
      vendor_name: vendorName,
      total_amount: totalAmount,
      paid_amount: paidAmount,
      due_date: dueDate,
      notes: String(body.notes ?? '').trim(),
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to create expense.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ expense: data }, { status: 201 });
}
