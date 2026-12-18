'use client';

import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Circle,
  ClipboardList,
  Loader2,
  Plus,
  Search,
  Trash2,
  User,
} from 'lucide-react';
import type { WeddingTaskRecord } from '@/types/wedding';

interface ChecklistTabProps {
  tasks: WeddingTaskRecord[];
  onTasksUpdated: () => Promise<void>;
}

const CATEGORIES = [
  'General',
  'Rituals & Panditji',
  'Catering & Sweets',
  'Decor & Venue',
  'Transport & Stay',
  'Shopping & Gifts',
  'Photography & Music',
];

export default function ChecklistTab({
  tasks,
  onTasksUpdated,
}: ChecklistTabProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('General');
  const [assignee, setAssignee] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [creating, setCreating] = useState(false);

  const [filter, setFilter] = useState<'all' | 'Pending' | 'Done'>('all');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const stats = useMemo(() => {
    const total = tasks.length;
    const done = tasks.filter((t) => t.status === 'Done').length;
    const pending = total - done;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { total, done, pending, pct };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (filter !== 'all' && t.status !== filter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.assignee.toLowerCase().includes(q) ||
        t.notes.toLowerCase().includes(q)
      );
    });
  }, [tasks, filter, search]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setCreating(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/admin/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          category,
          assignee: assignee.trim(),
          due_date: dueDate || null,
          notes: notes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message:
            data.error ||
            'Failed to add task. Make sure migration 20261218000003_wedding_enhancements.sql has been run.',
        });
      } else {
        setTitle('');
        setAssignee('');
        setDueDate('');
        setNotes('');
        setFeedback({ type: 'success', message: 'Task added to wedding checklist.' });
        await onTasksUpdated();
      }
    } catch {
      setFeedback({ type: 'error', message: 'Network error adding task.' });
    } finally {
      setCreating(false);
    }
  }

  async function handleToggle(task: WeddingTaskRecord) {
    setBusyId(task.id);
    setFeedback(null);
    const nextStatus = task.status === 'Done' ? 'Pending' : 'Done';
    try {
      const res = await fetch(`/api/admin/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: data.error || 'Failed to update task.',
        });
      } else {
        await onTasksUpdated();
      }
    } catch {
      setFeedback({ type: 'error', message: 'Network error updating task.' });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(task: WeddingTaskRecord) {
    if (!confirm(`Delete task "${task.title}"?`)) return;
    setBusyId(task.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/tasks/${task.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: data.error || 'Failed to delete task.',
        });
      } else {
        await onTasksUpdated();
      }
    } catch {
      setFeedback({ type: 'error', message: 'Network error deleting task.' });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`rounded-xl px-4 py-3 text-sm border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Progress Banner */}
      <div className="royal-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#183D32]/10 flex items-center justify-center text-[#183D32]">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-[#0E221C] font-display">
                Wedding Checklist &amp; Task Assigner
              </h2>
              <p className="text-xs text-[#3D3A34]/60">
                Assign tasks to family members and track readiness before the big day
              </p>
            </div>
          </div>

          <div className="text-right">
            <span className="text-2xl font-semibold font-display text-[#183D32]">
              {stats.done}/{stats.total}
            </span>
            <span className="block text-[11px] text-[#3D3A34]/60">
              {stats.pct}% complete ({stats.pending} pending)
            </span>
          </div>
        </div>

        <div className="mt-4 h-2 w-full rounded-full bg-[#D4BA7A]/20 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#183D32] via-[#1B4538] to-[#D4BA7A] transition-all duration-500"
            style={{ width: `${stats.pct}%` }}
          />
        </div>
      </div>

      {/* Quick Add Task Form */}
      <form
        onSubmit={handleCreate}
        className="royal-card rounded-3xl p-5 sm:p-6 space-y-4 text-sm"
      >
        <h3 className="font-display text-lg font-semibold text-[#0E221C]">
          Add New Task
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#3D3A34]/70 mb-1">
              Task Title *
            </label>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Confirm Panditji & Samagri list"
              className="w-full px-3 py-2 rounded-xl border border-[#D4BA7A]/40 bg-[#FDFBF4]/50"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3D3A34]/70 mb-1">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#D4BA7A]/40 bg-white"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3D3A34]/70 mb-1">
              Assigned To
            </label>
            <input
              type="text"
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
              placeholder="e.g., Rohan / Chacha Ji"
              className="w-full px-3 py-2 rounded-xl border border-[#D4BA7A]/40 bg-[#FDFBF4]/50"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div>
            <label className="block text-xs font-semibold text-[#3D3A34]/70 mb-1">
              Due Date
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#D4BA7A]/40 bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#3D3A34]/70 mb-1">
              Notes
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional vendor phone or reminder..."
              className="w-full px-3 py-2 rounded-xl border border-[#D4BA7A]/40 bg-[#FDFBF4]/50"
            />
          </div>
          <div>
            <button
              type="submit"
              disabled={creating}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#183D32] text-white font-semibold hover:bg-[#0E221C] disabled:opacity-60 cursor-pointer"
            >
              {creating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              {creating ? 'Adding...' : 'Add Task'}
            </button>
          </div>
        </div>
      </form>

      {/* Task List */}
      <div className="royal-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {(['all', 'Pending', 'Done'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                  filter === tab
                    ? 'bg-[#183D32] text-white border-[#183D32]'
                    : 'bg-[#FDFBF4] text-[#183D32] border-[#D4BA7A]/40'
                }`}
              >
                {tab === 'all' ? `All (${stats.total})` : tab === 'Pending' ? `Pending (${stats.pending})` : `Done (${stats.done})`}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#3D3A34]/45 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks or assignee..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#D4BA7A]/40 bg-[#FDFBF4]/50 text-xs"
            />
          </div>
        </div>

        {filteredTasks.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#3D3A34]/60">
            No tasks match your filter. Add your first wedding checklist item above!
          </p>
        ) : (
          <div className="space-y-2.5">
            {filteredTasks.map((task) => {
              const isBusy = busyId === task.id;
              const isDone = task.status === 'Done';
              return (
                <div
                  key={task.id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border p-4 transition ${
                    isDone
                      ? 'bg-emerald-50/40 border-emerald-200/70'
                      : 'bg-[#FDFBF4]/60 border-[#D4BA7A]/30'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggle(task)}
                      aria-label={isDone ? 'Mark pending' : 'Mark done'}
                      className="mt-0.5 shrink-0 text-[#183D32] hover:scale-105 transition cursor-pointer disabled:opacity-50"
                    >
                      {isBusy ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : isDone ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <Circle className="w-5 h-5 text-[#D4BA7A]" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <p
                        className={`font-semibold text-sm ${
                          isDone
                            ? 'line-through text-[#3D3A34]/55'
                            : 'text-[#0E221C]'
                        }`}
                      >
                        {task.title}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#3D3A34]/65">
                        <span className="rounded-full bg-white border border-[#D4BA7A]/35 px-2.5 py-0.5 text-[11px] font-medium text-[#183D32]">
                          {task.category}
                        </span>
                        {task.assignee ? (
                          <span className="inline-flex items-center gap-1">
                            <User className="w-3 h-3 text-[#927741]" />
                            {task.assignee}
                          </span>
                        ) : null}
                        {task.due_date ? (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-[#927741]" />
                            {task.due_date}
                          </span>
                        ) : null}
                      </div>
                      {task.notes ? (
                        <p className="mt-1 text-xs text-[#3D3A34]/70">
                          {task.notes}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDelete(task)}
                    title="Delete task"
                    className="self-end sm:self-center inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-rose-200 text-rose-700 text-xs hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
