'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Edit3,
  Gift,
  IndianRupee,
  Loader2,
  Plus,
  Search,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import {
  computeBudgetSummary,
  computeShagunTotals,
} from '@/lib/domain/admin-stats';
import type {
  ExpenseCategory,
  ExpenseRecord,
  GuestRecord,
} from '@/types/wedding';

interface ShagunBudgetTabProps {
  guests: GuestRecord[];
  expenses: ExpenseRecord[];
  onDataUpdated: () => Promise<void>;
}

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Catering',
  'Decor',
  'Photography',
  'Venue',
  'Clothing',
  'Misc',
];

function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function ShagunBudgetTab({
  guests,
  expenses,
  onDataUpdated,
}: ShagunBudgetTabProps) {
  // Shagun quick-entry state
  const [guestSearch, setGuestSearch] = useState('');
  const [selectedGuestId, setSelectedGuestId] = useState('');
  const [shagunAmount, setShagunAmount] = useState('');
  const [shagunNote, setShagunNote] = useState('');
  const [savingShagun, setSavingShagun] = useState(false);

  // Expense state
  const [categoryFilter, setCategoryFilter] = useState<'All' | ExpenseCategory>(
    'All'
  );
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseRecord | null>(
    null
  );
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('Catering');
  const [expVendor, setExpVendor] = useState('');
  const [expTotal, setExpTotal] = useState('');
  const [expPaid, setExpPaid] = useState('');
  const [expDueDate, setExpDueDate] = useState('');
  const [expNotes, setExpNotes] = useState('');
  const [savingExpense, setSavingExpense] = useState(false);

  useEffect(() => {
    if (!expenseModalOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [expenseModalOpen]);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const shagunTotals = useMemo(() => computeShagunTotals(guests), [guests]);
  const budgetSummary = useMemo(
    () => computeBudgetSummary(expenses),
    [expenses]
  );

  const matchingGuests = useMemo(() => {
    const q = guestSearch.trim().toLowerCase();
    if (!q) return guests;
    return guests.filter(
      (g) =>
        g.guest_name.toLowerCase().includes(q) ||
        g.invite_code.toLowerCase().includes(q)
    );
  }, [guests, guestSearch]);

  const shagunLog = useMemo(
    () =>
      guests
        .filter((g) => (Number(g.shagun_amount) || 0) > 0 || (g.shagun_note || '').trim() !== '')
        .sort((a, b) => (Number(b.shagun_amount) || 0) - (Number(a.shagun_amount) || 0)),
    [guests]
  );

  const filteredExpenses = useMemo(
    () =>
      expenses.filter(
        (e) => categoryFilter === 'All' || e.category === categoryFilter
      ),
    [expenses, categoryFilter]
  );

  function handleSelectGuest(id: string) {
    setSelectedGuestId(id);
    const found = guests.find((g) => g.id === id);
    if (found) {
      setShagunAmount(
        found.shagun_amount ? String(found.shagun_amount) : ''
      );
      setShagunNote(found.shagun_note || '');
    }
  }

  async function handleSaveShagun(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedGuestId) {
      setFeedback({ type: 'error', message: 'Please select a guest first.' });
      return;
    }
    const amt = Number(shagunAmount || 0);
    if (!Number.isFinite(amt) || amt < 0) {
      setFeedback({
        type: 'error',
        message: 'Shagun amount must be 0 or greater.',
      });
      return;
    }

    setSavingShagun(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/guests/${selectedGuestId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shagun_amount: amt,
          shagun_note: shagunNote.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: data.error || 'Failed to save Shagun entry.',
        });
      } else {
        setFeedback({
          type: 'success',
          message: `Recorded Shagun for ${data.guest?.guest_name || 'guest'}.`,
        });
        setSelectedGuestId('');
        setShagunAmount('');
        setShagunNote('');
        await onDataUpdated();
      }
    } catch {
      setFeedback({
        type: 'error',
        message: 'Network error saving Shagun entry.',
      });
    } finally {
      setSavingShagun(false);
    }
  }

  function openAddExpense() {
    setEditingExpense(null);
    setExpCategory('Catering');
    setExpVendor('');
    setExpTotal('');
    setExpPaid('');
    setExpDueDate('');
    setExpNotes('');
    setExpenseModalOpen(true);
  }

  function openEditExpense(exp: ExpenseRecord) {
    setEditingExpense(exp);
    setExpCategory(exp.category);
    setExpVendor(exp.vendor_name);
    setExpTotal(String(exp.total_amount));
    setExpPaid(String(exp.paid_amount));
    setExpDueDate(exp.due_date || '');
    setExpNotes(exp.notes || '');
    setExpenseModalOpen(true);
  }

  async function handleSaveExpense(e: React.FormEvent) {
    e.preventDefault();
    const totalAmount = Number(expTotal || 0);
    const paidAmount = Number(expPaid || 0);
    if (!Number.isFinite(totalAmount) || totalAmount < 0) {
      setFeedback({
        type: 'error',
        message: 'Total amount must be non-negative.',
      });
      return;
    }
    if (!Number.isFinite(paidAmount) || paidAmount < 0) {
      setFeedback({
        type: 'error',
        message: 'Paid amount must be non-negative.',
      });
      return;
    }

    setSavingExpense(true);
    setFeedback(null);

    try {
      const url = editingExpense
        ? `/api/admin/expenses/${editingExpense.id}`
        : '/api/admin/expenses';
      const method = editingExpense ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: expCategory,
          vendor_name: expVendor.trim(),
          total_amount: totalAmount,
          paid_amount: paidAmount,
          due_date: expDueDate || null,
          notes: expNotes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: data.error || 'Failed to save vendor expense.',
        });
      } else {
        setExpenseModalOpen(false);
        setFeedback({
          type: 'success',
          message: editingExpense
            ? `Updated ${expVendor}.`
            : `Added expense for ${expVendor}.`,
        });
        await onDataUpdated();
      }
    } catch {
      setFeedback({
        type: 'error',
        message: 'Network error saving vendor expense.',
      });
    } finally {
      setSavingExpense(false);
    }
  }

  async function handleDeleteExpense(exp: ExpenseRecord) {
    if (!confirm(`Delete expense for ${exp.vendor_name}?`)) return;
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/expenses/${exp.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: data.error || 'Failed to delete expense.',
        });
      } else {
        setFeedback({
          type: 'success',
          message: `Deleted ${exp.vendor_name}.`,
        });
        await onDataUpdated();
      }
    } catch {
      setFeedback({
        type: 'error',
        message: 'Network error deleting expense.',
      });
    }
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`rounded-xl px-4 py-3 text-sm border flex items-center justify-between ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span>{feedback.message}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Shagun (Lifafa) Quick Logger & Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 royal-card rounded-2xl p-5">
          <div className="flex items-center justify-between pb-3 border-b border-[#D4BA7A]/25">
            <div className="flex items-center gap-2">
              <Gift className="w-5 h-5 text-[#183D32]" />
              <h2 className="text-lg font-bold text-[#183D32] font-display">
                Quick Shagun (Lifafa) Entry
              </h2>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#FDFBF4] border border-[#D4BA7A]/40 text-[#183D32]">
              {shagunTotals.contributorsCount} gifts
            </span>
          </div>

          <div className="mt-4 rounded-xl bg-gradient-to-r from-[#183D32] to-[#1B4538] text-white p-4">
            <p className="text-xs uppercase tracking-wider text-[#EFE4BE]">
              Total Shagun Received
            </p>
            <p className="mt-1 text-2xl font-bold font-display">
              {formatInr(shagunTotals.totalShagun)}
            </p>
          </div>

          <form onSubmit={handleSaveShagun} className="mt-4 space-y-3 text-sm">
            <div>
              <label className="block text-xs font-semibold text-[#3D3A34]/75 mb-1">
                Search Guest
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-[#3D3A34]/45 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={guestSearch}
                  onChange={(e) => setGuestSearch(e.target.value)}
                  placeholder="Type family name to filter..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#D4BA7A]/40 bg-[#FDFBF4]/50 focus:outline-none focus:ring-2 focus:ring-[#D4BA7A]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3D3A34]/75 mb-1">
                Select Guest *
              </label>
              <select
                required
                value={selectedGuestId}
                onChange={(e) => handleSelectGuest(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D4BA7A]/40 bg-white focus:outline-none focus:ring-2 focus:ring-[#D4BA7A]"
              >
                <option value="">-- Choose a guest --</option>
                {matchingGuests.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.guest_name} ({g.invite_code})
                    {g.shagun_amount > 0
                      ? ` — ${formatInr(g.shagun_amount)}`
                      : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3D3A34]/75 mb-1">
                Shagun Amount (INR) *
              </label>
              <input
                required
                type="number"
                min={0}
                step="1"
                value={shagunAmount}
                onChange={(e) => setShagunAmount(e.target.value)}
                placeholder="e.g., 11000"
                className="w-full px-3 py-2 rounded-xl border border-[#D4BA7A]/40 focus:outline-none focus:ring-2 focus:ring-[#D4BA7A]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3D3A34]/75 mb-1">
                Cash / Gift Note
              </label>
              <input
                type="text"
                value={shagunNote}
                onChange={(e) => setShagunNote(e.target.value)}
                placeholder="e.g., Lifafa + Gold Coin"
                className="w-full px-3 py-2 rounded-xl border border-[#D4BA7A]/40 focus:outline-none focus:ring-2 focus:ring-[#D4BA7A]"
              />
            </div>

            <button
              type="submit"
              disabled={savingShagun}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#183D32] text-white font-semibold hover:bg-[#0E221C] disabled:opacity-60 cursor-pointer"
            >
              {savingShagun && <Loader2 className="w-4 h-4 animate-spin" />}
              {savingShagun ? 'Saving...' : 'Save Shagun Entry'}
            </button>
          </form>
        </div>

        {/* Shagun Log Table */}
        <div className="lg:col-span-7 royal-card rounded-2xl p-5">
          <h3 className="text-lg font-bold text-[#183D32] font-display pb-3 border-b border-[#D4BA7A]/25">
            Recorded Shagun & Gifts
          </h3>
          {shagunLog.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#3D3A34]/60">
              No Shagun entries logged yet.
            </p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="text-xs uppercase text-[#3D3A34]/60 border-b border-[#D4BA7A]/25">
                    <th className="py-2 pr-3">Guest</th>
                    <th className="py-2 pr-3">Side</th>
                    <th className="py-2 pr-3">Amount</th>
                    <th className="py-2 pr-3">Gift / Note</th>
                    <th className="py-2 text-right">Edit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D4BA7A]/15">
                  {shagunLog.map((g) => (
                    <tr key={g.id}>
                      <td className="py-2.5 pr-3 font-medium text-[#3D3A34]">
                        {g.guest_name}
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-[#3D3A34]/70">
                        {g.side}
                      </td>
                      <td className="py-2.5 pr-3 font-semibold text-[#183D32]">
                        {formatInr(Number(g.shagun_amount) || 0)}
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-[#3D3A34]/75">
                        {g.shagun_note || '—'}
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleSelectGuest(g.id)}
                          className="text-xs font-medium text-[#183D32] hover:underline cursor-pointer"
                        >
                          Update
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Vendor Payment & Budget Tracker */}
      <div className="royal-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#D4BA7A]/25">
          <div className="flex items-center gap-2.5">
            <Wallet className="w-5 h-5 text-[#183D32]" />
            <div>
              <h2 className="text-lg font-bold text-[#183D32] font-display">
                Vendor Payment & Budget Tracker
              </h2>
              <p className="text-xs text-[#3D3A34]/65">
                Track wedding contracts, advances, and balances due
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openAddExpense}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#183D32] text-white text-sm font-medium hover:bg-[#0E221C] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Expense
          </button>
        </div>

        {/* Budget Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl bg-[#FDFBF4] border border-[#D4BA7A]/35 p-4">
            <div className="flex items-center justify-between text-xs uppercase font-semibold text-[#3D3A34]/65">
              <span>Total Budget</span>
              <IndianRupee className="w-4 h-4 text-[#927741]" />
            </div>
            <p className="mt-1 text-2xl font-bold text-[#3D3A34] font-display">
              {formatInr(budgetSummary.totalBudget)}
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4">
            <div className="flex items-center justify-between text-xs uppercase font-semibold text-emerald-800">
              <span>Total Paid</span>
              <IndianRupee className="w-4 h-4 text-emerald-700" />
            </div>
            <p className="mt-1 text-2xl font-bold text-emerald-800 font-display">
              {formatInr(budgetSummary.totalPaid)}
            </p>
          </div>
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-4">
            <div className="flex items-center justify-between text-xs uppercase font-semibold text-rose-800">
              <span>Balance Due</span>
              <IndianRupee className="w-4 h-4 text-rose-700" />
            </div>
            <p className="mt-1 text-2xl font-bold text-rose-800 font-display">
              {formatInr(budgetSummary.balanceDue)}
            </p>
          </div>
        </div>

        {/* Category filter */}
        <div className="flex flex-wrap gap-1.5 text-xs">
          {(['All', ...EXPENSE_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1 rounded-full border cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[#183D32] text-white border-[#183D32]'
                  : 'bg-white text-[#3D3A34]/75 border-[#D4BA7A]/35 hover:bg-[#FDFBF4]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Expenses List */}
        {filteredExpenses.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#3D3A34]/60">
            No vendor expenses found in this category.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="text-xs uppercase text-[#3D3A34]/60 border-b border-[#D4BA7A]/25">
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 pr-3">Vendor</th>
                  <th className="py-2 pr-3">Total</th>
                  <th className="py-2 pr-3">Paid</th>
                  <th className="py-2 pr-3">Balance</th>
                  <th className="py-2 pr-3">Due Date</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4BA7A]/15">
                {filteredExpenses.map((exp) => {
                  const balance =
                    (Number(exp.total_amount) || 0) -
                    (Number(exp.paid_amount) || 0);
                  return (
                    <tr key={exp.id}>
                      <td className="py-3 pr-3">
                        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-[#FDFBF4] border border-[#D4BA7A]/35 text-[#183D32]">
                          {exp.category}
                        </span>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-medium text-[#3D3A34]">
                          {exp.vendor_name}
                        </div>
                        {exp.notes && (
                          <div className="text-xs text-[#3D3A34]/60">
                            {exp.notes}
                          </div>
                        )}
                      </td>
                      <td className="py-3 pr-3 font-medium">
                        {formatInr(Number(exp.total_amount) || 0)}
                      </td>
                      <td className="py-3 pr-3 text-emerald-700 font-medium">
                        {formatInr(Number(exp.paid_amount) || 0)}
                      </td>
                      <td className="py-3 pr-3 font-semibold text-rose-700">
                        {formatInr(balance)}
                      </td>
                      <td className="py-3 pr-3 text-xs text-[#3D3A34]/70">
                        {exp.due_date || '—'}
                      </td>
                      <td className="py-3 text-right space-x-1">
                        <button
                          type="button"
                          onClick={() => openEditExpense(exp)}
                          className="p-1.5 rounded-lg border border-[#D4BA7A]/40 text-[#183D32] hover:bg-[#FDFBF4] cursor-pointer"
                          title="Edit expense"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteExpense(exp)}
                          className="p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                          title="Delete expense"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Expense Modal */}
      {expenseModalOpen && (
        <div
          onClick={() => setExpenseModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 border border-[#D4BA7A]/50 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#D4BA7A]/25">
              <h3 className="text-lg font-bold text-[#183D32] font-display">
                {editingExpense ? 'Edit Vendor Expense' : 'Add Vendor Expense'}
              </h3>
              <button
                type="button"
                onClick={() => setExpenseModalOpen(false)}
                className="p-1 text-[#3D3A34]/60 hover:text-[#183D32]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveExpense} className="mt-4 space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-[#3D3A34]/75 mb-1">
                  Category *
                </label>
                <select
                  value={expCategory}
                  onChange={(e) =>
                    setExpCategory(e.target.value as ExpenseCategory)
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#D4BA7A]/40 bg-white"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3D3A34]/75 mb-1">
                  Vendor Name *
                </label>
                <input
                  required
                  type="text"
                  value={expVendor}
                  onChange={(e) => setExpVendor(e.target.value)}
                  placeholder="e.g., Royal Mewar Caterers"
                  className="w-full px-3 py-2 rounded-xl border border-[#D4BA7A]/40"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#3D3A34]/75 mb-1">
                    Total Amount (INR) *
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    step="1"
                    value={expTotal}
                    onChange={(e) => setExpTotal(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4BA7A]/40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3D3A34]/75 mb-1">
                    Paid Amount (INR) *
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    step="1"
                    value={expPaid}
                    onChange={(e) => setExpPaid(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4BA7A]/40"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3D3A34]/75 mb-1">
                  Due Date (Optional)
                </label>
                <input
                  type="date"
                  value={expDueDate}
                  onChange={(e) => setExpDueDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4BA7A]/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3D3A34]/75 mb-1">
                  Notes
                </label>
                <input
                  type="text"
                  value={expNotes}
                  onChange={(e) => setExpNotes(e.target.value)}
                  placeholder="Contract terms or milestone..."
                  className="w-full px-3 py-2 rounded-xl border border-[#D4BA7A]/40"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setExpenseModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#D4BA7A]/40"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingExpense}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#183D32] text-white font-semibold hover:bg-[#0E221C] disabled:opacity-60 cursor-pointer"
                >
                  {savingExpense && <Loader2 className="w-4 h-4 animate-spin" />}
                  {savingExpense ? 'Saving...' : 'Save Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
