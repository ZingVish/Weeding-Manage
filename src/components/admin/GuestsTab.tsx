'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  Download,
  Edit3,
  ExternalLink,
  Loader2,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { normalizeInviteCode } from '@/lib/domain/invite';
import { buildWhatsAppShareUrl } from '@/lib/domain/whatsapp';
import type {
  GuestCategory,
  GuestRecord,
  RsvpStatus,
  WeddingEvent,
  WeddingSettings,
  WeddingSide,
} from '@/types/wedding';

interface GuestsTabProps {
  guests: GuestRecord[];
  events: WeddingEvent[];
  settings: WeddingSettings;
  onGuestsUpdated: () => Promise<void>;
}

interface GuestFormState {
  invite_code: string;
  guest_name: string;
  phone: string;
  side: WeddingSide;
  category: GuestCategory;
  max_pax: number;
  confirmed_pax: number;
  rsvp_status: RsvpStatus;
  allowed_events: string[];
  hotel_room: string;
  notes: string;
}

const DEFAULT_FORM: GuestFormState = {
  invite_code: '',
  guest_name: '',
  phone: '',
  side: 'Groom',
  category: 'Family',
  max_pax: 2,
  confirmed_pax: 0,
  rsvp_status: 'Pending',
  allowed_events: [],
  hotel_room: '',
  notes: '',
};

export default function GuestsTab({
  guests,
  events,
  settings,
  onGuestsUpdated,
}: GuestsTabProps) {
  const [search, setSearch] = useState('');
  const [rsvpFilter, setRsvpFilter] = useState<'All' | RsvpStatus>('All');
  const [sideFilter, setSideFilter] = useState<'All' | WeddingSide>('All');
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Add/Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGuest, setEditingGuest] = useState<GuestRecord | null>(null);
  const [form, setForm] = useState<GuestFormState>(DEFAULT_FORM);
  const [savingGuest, setSavingGuest] = useState(false);

  // CSV Import Modal
  const [importOpen, setImportOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [importingCsv, setImportingCsv] = useState(false);

  const sortedEvents = useMemo(
    () =>
      events.slice().sort((a, b) => {
        if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
        return a.date.localeCompare(b.date);
      }),
    [events]
  );

  const baseUrl = useMemo(() => {
    if (typeof window !== 'undefined' && window.location?.origin) {
      return window.location.origin;
    }
    return process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  }, []);

  const filteredGuests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return guests.filter((g) => {
      if (rsvpFilter !== 'All' && g.rsvp_status !== rsvpFilter) return false;
      if (sideFilter !== 'All' && g.side !== sideFilter) return false;
      if (!q) return true;
      return (
        g.guest_name.toLowerCase().includes(q) ||
        g.invite_code.toLowerCase().includes(q) ||
        (g.phone || '').toLowerCase().includes(q) ||
        (g.hotel_room || '').toLowerCase().includes(q)
      );
    });
  }, [guests, search, rsvpFilter, sideFilter]);

  function openAddModal() {
    setEditingGuest(null);
    setForm({
      ...DEFAULT_FORM,
      allowed_events: sortedEvents.map((e) => e.id),
    });
    setModalOpen(true);
  }

  function openEditModal(guest: GuestRecord) {
    setEditingGuest(guest);
    setForm({
      invite_code: guest.invite_code,
      guest_name: guest.guest_name,
      phone: guest.phone || '',
      side: guest.side,
      category: guest.category,
      max_pax: guest.max_pax,
      confirmed_pax: guest.confirmed_pax,
      rsvp_status: guest.rsvp_status,
      allowed_events: Array.isArray(guest.allowed_events)
        ? guest.allowed_events
        : [],
      hotel_room: guest.hotel_room || '',
      notes: guest.notes || '',
    });
    setModalOpen(true);
  }

  async function handleSaveGuest(e: React.FormEvent) {
    e.preventDefault();
    setSavingGuest(true);
    setFeedback(null);

    const payload = {
      ...form,
      invite_code: normalizeInviteCode(form.invite_code),
      max_pax: Number(form.max_pax),
      confirmed_pax:
        form.rsvp_status === 'Declined' ? 0 : Number(form.confirmed_pax),
    };

    try {
      const url = editingGuest
        ? `/api/admin/guests/${editingGuest.id}`
        : '/api/admin/guests';
      const method = editingGuest ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: data.error || 'Failed to save guest.',
        });
      } else {
        setModalOpen(false);
        setFeedback({
          type: 'success',
          message: editingGuest
            ? `Updated ${data.guest?.guest_name || form.guest_name}.`
            : `Added ${data.guest?.guest_name || form.guest_name}.`,
        });
        await onGuestsUpdated();
      }
    } catch {
      setFeedback({ type: 'error', message: 'Network error while saving guest.' });
    } finally {
      setSavingGuest(false);
    }
  }

  async function handleDeleteGuest(guest: GuestRecord) {
    if (!confirm(`Delete ${guest.guest_name} (${guest.invite_code})?`)) return;
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/guests/${guest.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: data.error || 'Failed to delete guest.',
        });
      } else {
        setFeedback({
          type: 'success',
          message: `Removed ${guest.guest_name}.`,
        });
        await onGuestsUpdated();
      }
    } catch {
      setFeedback({ type: 'error', message: 'Network error deleting guest.' });
    }
  }

  async function handleToggleEvent(guest: GuestRecord, eventId: string) {
    const key = `${guest.id}:${eventId}`;
    setTogglingKey(key);
    setFeedback(null);

    const currentAllowed = Array.isArray(guest.allowed_events)
      ? guest.allowed_events
      : [];
    const isCurrentlyAllowed = currentAllowed.includes(eventId);
    const nextAllowed = isCurrentlyAllowed
      ? currentAllowed.filter((id) => id !== eventId)
      : [...currentAllowed, eventId];

    try {
      const res = await fetch(`/api/admin/guests/${guest.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ allowed_events: nextAllowed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: data.error || 'Failed to toggle event permission.',
        });
      } else {
        await onGuestsUpdated();
      }
    } catch {
      setFeedback({
        type: 'error',
        message: 'Network error updating event permission.',
      });
    } finally {
      setTogglingKey(null);
    }
  }

  async function handleCsvImport(e: React.FormEvent) {
    e.preventDefault();
    if (!csvText.trim()) return;
    setImportingCsv(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/admin/guests/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csvText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: data.error || 'CSV import failed.',
        });
      } else {
        const warn =
          Array.isArray(data.errors) && data.errors.length > 0
            ? ` (${data.errors.length} row warnings)`
            : '';
        setFeedback({
          type: 'success',
          message: `Imported ${data.importedCount} guests${warn}.`,
        });
        setImportOpen(false);
        setCsvText('');
        await onGuestsUpdated();
      }
    } catch {
      setFeedback({ type: 'error', message: 'Network error importing CSV.' });
    } finally {
      setImportingCsv(false);
    }
  }

  function handleCsvFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvText(reader.result);
      }
    };
    reader.readAsText(file);
  }

  async function handleExportCsv() {
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/guests/export', { cache: 'no-store' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setFeedback({
          type: 'error',
          message: err.error || 'Failed to export CSV.',
        });
        return;
      }
      const csv = await res.text();
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'wedding-guests.csv';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      setFeedback({ type: 'error', message: 'Network error exporting CSV.' });
    }
  }

  return (
    <div className="space-y-4">
      {feedback && (
        <div
          className={`rounded-xl px-4 py-3 text-sm border flex items-center justify-between ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="ml-3 opacity-70 hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Toolbar */}
      <div className="royal-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#2B1810]/45 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search guest name, invite code, phone, or room..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#D4AF37]/40 bg-[#FDF8F0]/60 text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#6B0F1A] text-white text-sm font-medium hover:bg-[#4A0810] transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Guest
            </button>
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D4AF37]/50 bg-[#FDF8F0] text-[#6B0F1A] text-sm font-medium hover:bg-[#F5EBD6] transition cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              Import CSV
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D4AF37]/50 bg-white text-[#2B1810] text-sm font-medium hover:bg-[#FDF8F0] transition cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-[#2B1810]/70">RSVP:</span>
          {(['All', 'Pending', 'Confirmed', 'Declined'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setRsvpFilter(st)}
              className={`px-2.5 py-1 rounded-full border transition cursor-pointer ${
                rsvpFilter === st
                  ? 'bg-[#6B0F1A] text-white border-[#6B0F1A]'
                  : 'bg-white text-[#2B1810]/75 border-[#D4AF37]/35 hover:bg-[#FDF8F0]'
              }`}
            >
              {st}
            </button>
          ))}
          <span className="font-semibold text-[#2B1810]/70 ml-2">Side:</span>
          {(['All', 'Groom', 'Bride'] as const).map((side) => (
            <button
              key={side}
              type="button"
              onClick={() => setSideFilter(side)}
              className={`px-2.5 py-1 rounded-full border transition cursor-pointer ${
                sideFilter === side
                  ? 'bg-[#B8860B] text-white border-[#B8860B]'
                  : 'bg-white text-[#2B1810]/75 border-[#D4AF37]/35 hover:bg-[#FDF8F0]'
              }`}
            >
              {side}
            </button>
          ))}
          <span className="ml-auto text-[#2B1810]/60">
            Showing {filteredGuests.length} of {guests.length}
          </span>
        </div>
      </div>

      {/* Guest List */}
      {filteredGuests.length === 0 ? (
        <div className="royal-card rounded-2xl p-8 text-center text-sm text-[#2B1810]/60">
          No guests match the current search/filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredGuests.map((guest) => {
            const allowedSet = new Set(
              Array.isArray(guest.allowed_events) ? guest.allowed_events : []
            );
            const whatsappUrl = buildWhatsAppShareUrl(
              guest,
              sortedEvents,
              baseUrl,
              settings.couple_names
            );

            const statusBadge =
              guest.rsvp_status === 'Confirmed'
                ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                : guest.rsvp_status === 'Declined'
                ? 'bg-rose-100 text-rose-800 border-rose-200'
                : 'bg-amber-100 text-amber-800 border-amber-200';

            return (
              <div
                key={guest.id}
                className="royal-card rounded-2xl p-4 transition hover:border-[#D4AF37]"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  {/* Guest info */}
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-[#6B0F1A] text-base">
                        {guest.guest_name}
                      </h3>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${statusBadge}`}
                      >
                        {guest.rsvp_status}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#FDF8F0] border border-[#D4AF37]/35 text-[#2B1810]/80">
                        {guest.side} · {guest.category}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#2B1810]/70">
                      <span className="font-mono bg-[#FDF8F0] px-1.5 py-0.5 rounded border border-[#D4AF37]/25">
                        /invite/{guest.invite_code}
                      </span>
                      <span>
                        Pax: <strong>{guest.confirmed_pax}</strong> /{' '}
                        {guest.max_pax}
                      </span>
                      {guest.phone && <span>📞 {guest.phone}</span>}
                      {guest.hotel_room && (
                        <span className="text-[#6B0F1A] font-medium">
                          🏨 {guest.hotel_room}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Dynamic 1-Click Event Permission Pills */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {sortedEvents.map((ev) => {
                      const isAllowed = allowedSet.has(ev.id);
                      const isBusy = togglingKey === `${guest.id}:${ev.id}`;
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleEvent(guest, ev.id)}
                          title={
                            isAllowed
                              ? `Click to remove ${ev.name} access`
                              : `Click to grant ${ev.name} access`
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border transition cursor-pointer ${
                            isAllowed
                              ? 'bg-[#6B0F1A] text-white border-[#6B0F1A] shadow-xs'
                              : 'bg-white text-[#2B1810]/55 border-[#2B1810]/20 hover:border-[#6B0F1A]/50'
                          } ${isBusy ? 'opacity-50' : ''}`}
                        >
                          {isBusy ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            isAllowed && <Check className="w-3 h-3" />
                          )}
                          {ev.name}
                        </button>
                      );
                    })}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp
                    </a>
                    <a
                      href={`/invite/${encodeURIComponent(guest.invite_code)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Preview guest invite page"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#D4AF37]/40 text-xs text-[#2B1810] hover:bg-[#FDF8F0]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => openEditModal(guest)}
                      title="Edit guest"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#D4AF37]/40 text-xs text-[#6B0F1A] hover:bg-[#FDF8F0] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteGuest(guest)}
                      title="Delete guest"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-rose-200 text-xs text-rose-700 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Guest Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 border border-[#D4AF37]/50 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#D4AF37]/25">
              <h3 className="text-lg font-bold text-[#6B0F1A] font-display">
                {editingGuest ? 'Edit Guest' : 'Add New Guest'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-[#2B1810]/60 hover:text-[#6B0F1A]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveGuest} className="mt-4 space-y-3 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#2B1810]/75 mb-1">
                    Guest / Family Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.guest_name}
                    onChange={(e) =>
                      setForm({ ...form, guest_name: e.target.value })
                    }
                    placeholder="Sharma Family"
                    className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/40 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2B1810]/75 mb-1">
                    Invite Code Slug *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.invite_code}
                    onChange={(e) =>
                      setForm({ ...form, invite_code: e.target.value })
                    }
                    placeholder="sharma-family"
                    className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/40 font-mono focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#2B1810]/75 mb-1">
                    Phone (with country code)
                  </label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+919876543210"
                    className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2B1810]/75 mb-1">
                    Side
                  </label>
                  <select
                    value={form.side}
                    onChange={(e) =>
                      setForm({ ...form, side: e.target.value as WeddingSide })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/40 bg-white"
                  >
                    <option value="Groom">Groom</option>
                    <option value="Bride">Bride</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2B1810]/75 mb-1">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        category: e.target.value as GuestCategory,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/40 bg-white"
                  >
                    <option value="Family">Family</option>
                    <option value="Friends">Friends</option>
                    <option value="Colleagues">Colleagues</option>
                    <option value="VIP">VIP</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#2B1810]/75 mb-1">
                    Max Pax *
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={form.max_pax}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        max_pax: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2B1810]/75 mb-1">
                    Confirmed Pax
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={form.max_pax}
                    value={form.confirmed_pax}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        confirmed_pax: Math.min(
                          form.max_pax,
                          Math.max(0, Number(e.target.value) || 0)
                        ),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2B1810]/75 mb-1">
                    RSVP Status
                  </label>
                  <select
                    value={form.rsvp_status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        rsvp_status: e.target.value as RsvpStatus,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/40 bg-white"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Declined">Declined</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2B1810]/75 mb-1.5">
                  Invited Events
                </label>
                <div className="flex flex-wrap gap-2">
                  {sortedEvents.map((ev) => {
                    const checked = form.allowed_events.includes(ev.id);
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => {
                          setForm({
                            ...form,
                            allowed_events: checked
                              ? form.allowed_events.filter((id) => id !== ev.id)
                              : [...form.allowed_events, ev.id],
                          });
                        }}
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border cursor-pointer ${
                          checked
                            ? 'bg-[#6B0F1A] text-white border-[#6B0F1A]'
                            : 'bg-[#FDF8F0] text-[#2B1810]/75 border-[#D4AF37]/40'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3" />}
                        {ev.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#2B1810]/75 mb-1">
                    Hotel & Room (Optional)
                  </label>
                  <input
                    type="text"
                    value={form.hotel_room}
                    onChange={(e) =>
                      setForm({ ...form, hotel_room: e.target.value })
                    }
                    placeholder="Taj Lake Palace - Room 204"
                    className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2B1810]/75 mb-1">
                    Internal Notes
                  </label>
                  <input
                    type="text"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="VIP welcome basket..."
                    className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/40"
                  />
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#D4AF37]/40 text-sm text-[#2B1810] hover:bg-[#FDF8F0]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingGuest}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6B0F1A] text-white text-sm font-semibold hover:bg-[#4A0810] disabled:opacity-60 cursor-pointer"
                >
                  {savingGuest && <Loader2 className="w-4 h-4 animate-spin" />}
                  {savingGuest ? 'Saving...' : editingGuest ? 'Save Changes' : 'Create Guest'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSV Import Modal */}
      {importOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 border border-[#D4AF37]/50 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#D4AF37]/25">
              <h3 className="text-lg font-bold text-[#6B0F1A] font-display">
                Bulk Import Guests (CSV)
              </h3>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="p-1 text-[#2B1810]/60 hover:text-[#6B0F1A]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCsvImport} className="mt-4 space-y-3 text-sm">
              <p className="text-xs text-[#2B1810]/70">
                Upload a CSV file or paste CSV rows with headers:{' '}
                <code className="bg-[#FDF8F0] px-1 rounded">
                  invite_code,guest_name,phone,side,category,max_pax,allowed_events
                </code>{' '}
                (separate multiple events with <code>;</code>).
              </p>

              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvFileSelect}
                className="block w-full text-xs text-[#2B1810] file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:bg-[#FDF8F0] file:text-[#6B0F1A] file:font-semibold"
              />

              <textarea
                rows={7}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder="invite_code,guest_name,phone,side,category,max_pax,allowed_events&#10;patel-family,Patel Family,+919876543210,Bride,Family,4,haldi;sangeet;wedding;reception"
                className="w-full p-3 rounded-xl border border-[#D4AF37]/40 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
              />

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setImportOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#D4AF37]/40 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={importingCsv || !csvText.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6B0F1A] text-white text-sm font-semibold hover:bg-[#4A0810] disabled:opacity-60 cursor-pointer"
                >
                  {importingCsv && <Loader2 className="w-4 h-4 animate-spin" />}
                  {importingCsv ? 'Importing...' : 'Import Guests'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
