'use client';

import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  EyeOff,
  Gift,
  Heart,
  Image as ImageIcon,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  WeddingEvent,
  WeddingSettings,
  WishRecord,
} from '@/types/wedding';

interface SettingsTabProps {
  settings: WeddingSettings;
  events: WeddingEvent[];
  wishes: WishRecord[];
  onDataUpdated: () => Promise<void>;
}

export default function SettingsTab({
  settings,
  events,
  wishes,
  onDataUpdated,
}: SettingsTabProps) {
  const [settingsForm, setSettingsForm] = useState<WeddingSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  const [eventDrafts, setEventDrafts] = useState<Record<string, WeddingEvent>>(
    {}
  );
  const [savingEventId, setSavingEventId] = useState<string | null>(null);
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [creatingEvent, setCreatingEvent] = useState(false);
  const [newEvent, setNewEvent] = useState({
    id: '',
    name: '',
    date: '2027-01-31',
    time: '',
    venue_name: '',
    google_maps_url: '',
    dress_code: '',
    description: '',
  });
  const [wishActionId, setWishActionId] = useState<string | null>(null);
  const [wishFilter, setWishFilter] = useState<'all' | 'pending' | 'approved'>(
    'all'
  );
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  useEffect(() => {
    const map: Record<string, WeddingEvent> = {};
    for (const ev of events) {
      map[ev.id] = ev;
    }
    setEventDrafts(map);
  }, [events]);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          couple_names: settingsForm.couple_names,
          wedding_date: settingsForm.wedding_date,
          venue_city: settingsForm.venue_city,
          photo_upload_url: settingsForm.photo_upload_url,
          welcome_message: settingsForm.welcome_message,
          shagun_upi_id: settingsForm.shagun_upi_id ?? '',
          shagun_payee_name: settingsForm.shagun_payee_name ?? '',
          shagun_note: settingsForm.shagun_note ?? '',
          weather_tip: settingsForm.weather_tip ?? '',
          coordinators: settingsForm.coordinators ?? [],
          couple_story: settingsForm.couple_story ?? [],
          gallery_photos: settingsForm.gallery_photos ?? [],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: data.error || 'Failed to update wedding settings.',
        });
      } else {
        setFeedback({
          type: 'success',
          message: 'Saved wedding details & Google Drive photo upload link.',
        });
        await onDataUpdated();
      }
    } catch {
      setFeedback({
        type: 'error',
        message: 'Network error saving wedding settings.',
      });
    } finally {
      setSavingSettings(false);
    }
  }

  function updateEventDraft(
    eventId: string,
    patch: Partial<WeddingEvent>
  ) {
    setEventDrafts((prev) => ({
      ...prev,
      [eventId]: { ...prev[eventId], ...patch },
    }));
  }

  async function handleSaveEvent(eventId: string) {
    const draft = eventDrafts[eventId];
    if (!draft) return;
    setSavingEventId(eventId);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/events/${eventId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: draft.name,
          date: draft.date,
          time: draft.time,
          venue_name: draft.venue_name,
          google_maps_url: draft.google_maps_url,
          dress_code: draft.dress_code,
          description: draft.description,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: data.error || `Failed to update ${draft.name}.`,
        });
      } else {
        setFeedback({
          type: 'success',
          message: `Updated ${draft.name} event details.`,
        });
        await onDataUpdated();
      }
    } catch {
      setFeedback({
        type: 'error',
        message: 'Network error saving event.',
      });
    } finally {
      setSavingEventId(null);
    }
  }

  async function handleCreateEvent(e: React.FormEvent) {
    e.preventDefault();
    setCreatingEvent(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/admin/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: newEvent.id.trim() || newEvent.name.trim(),
          name: newEvent.name.trim(),
          date: newEvent.date,
          time: newEvent.time.trim(),
          venue_name: newEvent.venue_name.trim(),
          google_maps_url: newEvent.google_maps_url.trim(),
          dress_code: newEvent.dress_code.trim(),
          description: newEvent.description.trim(),
          sort_order: events.length + 1,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: data.error || 'Failed to create event.',
        });
      } else {
        setFeedback({
          type: 'success',
          message: `Added ${data.event?.name || newEvent.name} ceremony.`,
        });
        setNewEvent({
          id: '',
          name: '',
          date: '2027-01-31',
          time: '',
          venue_name: '',
          google_maps_url: '',
          dress_code: '',
          description: '',
        });
        setShowAddEvent(false);
        await onDataUpdated();
      }
    } catch {
      setFeedback({
        type: 'error',
        message: 'Network error creating event.',
      });
    } finally {
      setCreatingEvent(false);
    }
  }

  async function handleToggleWishApproval(wish: WishRecord) {
    setWishActionId(wish.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/wishes/${wish.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_approved: !wish.is_approved }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: data.error || 'Failed to update wish status.',
        });
      } else {
        await onDataUpdated();
      }
    } catch {
      setFeedback({
        type: 'error',
        message: 'Network error updating wish.',
      });
    } finally {
      setWishActionId(null);
    }
  }

  async function handleDeleteWish(wish: WishRecord) {
    if (!confirm(`Delete wish from ${wish.guest_name}?`)) return;
    setWishActionId(wish.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/wishes/${wish.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: data.error || 'Failed to delete wish.',
        });
      } else {
        await onDataUpdated();
      }
    } catch {
      setFeedback({
        type: 'error',
        message: 'Network error deleting wish.',
      });
    } finally {
      setWishActionId(null);
    }
  }

  const filteredWishes = wishes.filter((w) => {
    if (wishFilter === 'pending') return !w.is_approved;
    if (wishFilter === 'approved') return w.is_approved;
    return true;
  });

  const sortedEvents = events.slice().sort((a, b) => {
    if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
    return a.date.localeCompare(b.date);
  });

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

      {/* Wedding Settings & Google Drive Photo Upload Link */}
      <div className="royal-card rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-2.5 pb-3 border-b border-[#D4BA7A]/25">
          <Sparkles className="w-5 h-5 text-[#183D32]" />
          <div>
            <h2 className="text-lg font-bold text-[#183D32] font-display">
              Wedding Details & Shared Photo Link
            </h2>
            <p className="text-xs text-[#3D3A34]/65">
              Changes appear immediately on all guest invite pages
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveSettings} className="mt-4 space-y-4 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#3D3A34]/75 mb-1">
                Couple Names *
              </label>
              <input
                required
                type="text"
                value={settingsForm.couple_names}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    couple_names: e.target.value,
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#D4BA7A]/40"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D3A34]/75 mb-1">
                Wedding Date *
              </label>
              <input
                required
                type="date"
                value={settingsForm.wedding_date}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    wedding_date: e.target.value,
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#D4BA7A]/40"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D3A34]/75 mb-1">
                Venue City *
              </label>
              <input
                required
                type="text"
                value={settingsForm.venue_city}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    venue_city: e.target.value,
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#D4BA7A]/40"
              />
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-[#3D3A34]/75 mb-1">
              <ImageIcon className="w-3.5 h-3.5 text-[#183D32]" />
              Google Drive Shared Photo Upload URL
            </label>
            <input
              type="url"
              value={settingsForm.photo_upload_url}
              onChange={(e) =>
                setSettingsForm({
                  ...settingsForm,
                  photo_upload_url: e.target.value,
                })
              }
              placeholder="https://drive.google.com/drive/folders/..."
              className="w-full px-3 py-2 rounded-xl border border-[#D4BA7A]/40 font-mono text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3D3A34]/75 mb-1">
              Welcome Message
            </label>
            <textarea
              rows={2}
              value={settingsForm.welcome_message}
              onChange={(e) =>
                setSettingsForm({
                  ...settingsForm,
                  welcome_message: e.target.value,
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-[#D4BA7A]/40"
            />
          </div>

          {/* Digital Shagun (UPI Payment QR) Configuration */}
          <div className="rounded-2xl border border-[#D4BA7A]/35 bg-[#FDFBF4]/75 p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Gift className="w-4 h-4 text-[#183D32]" />
              <div>
                <h3 className="text-sm font-semibold text-[#0E221C]">
                  Digital Shagun (UPI Payment QR)
                </h3>
                <p className="text-[11px] text-[#3D3A34]/60">
                  Add your UPI ID to display a scannable Shagun QR &amp; Pay via
                  UPI button on guest invite pages (leave blank to hide)
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#3D3A34]/75 mb-1">
                  UPI ID (VPA)
                </label>
                <input
                  type="text"
                  value={settingsForm.shagun_upi_id ?? ''}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      shagun_upi_id: e.target.value,
                    })
                  }
                  placeholder="e.g. yourname@okaxis or 9876543210@ybl"
                  className="w-full px-3 py-2 rounded-xl border border-[#D4BA7A]/40 bg-white font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3D3A34]/75 mb-1">
                  Account / Payee Name
                </label>
                <input
                  type="text"
                  value={settingsForm.shagun_payee_name ?? ''}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      shagun_payee_name: e.target.value,
                    })
                  }
                  placeholder="e.g. Account Holder Name"
                  className="w-full px-3 py-2 rounded-xl border border-[#D4BA7A]/40 bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3D3A34]/75 mb-1">
                Shagun Card Message
              </label>
              <input
                type="text"
                value={settingsForm.shagun_note ?? ''}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    shagun_note: e.target.value,
                  })
                }
                placeholder="Your blessings mean the world to us. If you wish to send a digital Shagun, scan below."
                className="w-full px-3 py-2 rounded-xl border border-[#D4BA7A]/40 bg-white"
              />
            </div>
          </div>

          {/* #4 Weather & Packing Tip */}
          <div>
            <label className="block text-xs font-semibold text-[#3D3A34]/75 mb-1">
              Weather &amp; Packing Tip (shown under Live Countdown)
            </label>
            <input
              type="text"
              value={settingsForm.weather_tip ?? ''}
              onChange={(e) =>
                setSettingsForm({
                  ...settingsForm,
                  weather_tip: e.target.value,
                })
              }
              placeholder="e.g., Late January evenings are chilly â€” please carry a light shawl or jacket."
              className="w-full px-3 py-2 rounded-xl border border-[#D4BA7A]/40"
            />
          </div>

          {/* #1 Family & Wedding Coordinators */}
          <div className="rounded-2xl border border-[#D4BA7A]/35 bg-[#FDFBF4]/75 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#0E221C]">
                  Family &amp; Wedding Coordinators (Call / WhatsApp Card)
                </h3>
                <p className="text-[11px] text-[#3D3A34]/60">
                  Shown on guest invites so guests can contact transport/hotel coordinators directly
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setSettingsForm({
                    ...settingsForm,
                    coordinators: [
                      ...(settingsForm.coordinators ?? []),
                      { name: '', role: '', phone: '' },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#183D32] text-white text-xs font-semibold hover:bg-[#0E221C] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Contact
              </button>
            </div>
            {(settingsForm.coordinators ?? []).map((coord, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-7 gap-2 items-center"
              >
                <input
                  type="text"
                  value={coord.name}
                  onChange={(e) => {
                    const next = [...(settingsForm.coordinators ?? [])];
                    next[idx] = { ...next[idx], name: e.target.value };
                    setSettingsForm({ ...settingsForm, coordinators: next });
                  }}
                  placeholder="Name"
                  className="sm:col-span-2 px-3 py-1.5 rounded-xl border border-[#D4BA7A]/40 bg-white text-xs"
                />
                <input
                  type="text"
                  value={coord.role}
                  onChange={(e) => {
                    const next = [...(settingsForm.coordinators ?? [])];
                    next[idx] = { ...next[idx], role: e.target.value };
                    setSettingsForm({ ...settingsForm, coordinators: next });
                  }}
                  placeholder="Role (e.g., Transport / Hotel)"
                  className="sm:col-span-2 px-3 py-1.5 rounded-xl border border-[#D4BA7A]/40 bg-white text-xs"
                />
                <input
                  type="text"
                  value={coord.phone}
                  onChange={(e) => {
                    const next = [...(settingsForm.coordinators ?? [])];
                    next[idx] = { ...next[idx], phone: e.target.value };
                    setSettingsForm({ ...settingsForm, coordinators: next });
                  }}
                  placeholder="+91 98765 43210"
                  className="sm:col-span-2 px-3 py-1.5 rounded-xl border border-[#D4BA7A]/40 bg-white text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={() => {
                    const next = (settingsForm.coordinators ?? []).filter(
                      (_, i) => i !== idx
                    );
                    setSettingsForm({ ...settingsForm, coordinators: next });
                  }}
                  className="inline-flex items-center justify-center p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* #5 Our Story Milestones */}
          <div className="rounded-2xl border border-[#D4BA7A]/35 bg-[#FDFBF4]/75 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#0E221C]">
                  Our Story Timeline
                </h3>
                <p className="text-[11px] text-[#3D3A34]/60">
                  Add 2â€“5 milestones (e.g., First Met, Proposal, Wedding Day)
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setSettingsForm({
                    ...settingsForm,
                    couple_story: [
                      ...(settingsForm.couple_story ?? []),
                      { year: '', title: '', description: '' },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#183D32] text-white text-xs font-semibold hover:bg-[#0E221C] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Milestone
              </button>
            </div>
            {(settingsForm.couple_story ?? []).map((item, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
              >
                <input
                  type="text"
                  value={item.year}
                  onChange={(e) => {
                    const next = [...(settingsForm.couple_story ?? [])];
                    next[idx] = { ...next[idx], year: e.target.value };
                    setSettingsForm({ ...settingsForm, couple_story: next });
                  }}
                  placeholder="2023"
                  className="sm:col-span-2 px-3 py-1.5 rounded-xl border border-[#D4BA7A]/40 bg-white text-xs"
                />
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) => {
                    const next = [...(settingsForm.couple_story ?? [])];
                    next[idx] = { ...next[idx], title: e.target.value };
                    setSettingsForm({ ...settingsForm, couple_story: next });
                  }}
                  placeholder="Milestone title"
                  className="sm:col-span-4 px-3 py-1.5 rounded-xl border border-[#D4BA7A]/40 bg-white text-xs"
                />
                <input
                  type="text"
                  value={item.description}
                  onChange={(e) => {
                    const next = [...(settingsForm.couple_story ?? [])];
                    next[idx] = { ...next[idx], description: e.target.value };
                    setSettingsForm({ ...settingsForm, couple_story: next });
                  }}
                  placeholder="Short memory..."
                  className="sm:col-span-5 px-3 py-1.5 rounded-xl border border-[#D4BA7A]/40 bg-white text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    const next = (settingsForm.couple_story ?? []).filter(
                      (_, i) => i !== idx
                    );
                    setSettingsForm({ ...settingsForm, couple_story: next });
                  }}
                  className="inline-flex items-center justify-center p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* #5 Pre-Wedding Photo Gallery */}
          <div className="rounded-2xl border border-[#D4BA7A]/35 bg-[#FDFBF4]/75 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#0E221C]">
                  Pre-Wedding Photo Gallery
                </h3>
                <p className="text-[11px] text-[#3D3A34]/60">
                  Paste public image URLs (Supabase Storage, Cloudinary, or direct links)
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setSettingsForm({
                    ...settingsForm,
                    gallery_photos: [
                      ...(settingsForm.gallery_photos ?? []),
                      { url: '', caption: '' },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#183D32] text-white text-xs font-semibold hover:bg-[#0E221C] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Photo
              </button>
            </div>
            {(settingsForm.gallery_photos ?? []).map((photo, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
              >
                <input
                  type="url"
                  value={photo.url}
                  onChange={(e) => {
                    const next = [...(settingsForm.gallery_photos ?? [])];
                    next[idx] = { ...next[idx], url: e.target.value };
                    setSettingsForm({ ...settingsForm, gallery_photos: next });
                  }}
                  placeholder="https://.../photo.jpg"
                  className="sm:col-span-7 px-3 py-1.5 rounded-xl border border-[#D4BA7A]/40 bg-white text-xs font-mono"
                />
                <input
                  type="text"
                  value={photo.caption}
                  onChange={(e) => {
                    const next = [...(settingsForm.gallery_photos ?? [])];
                    next[idx] = { ...next[idx], caption: e.target.value };
                    setSettingsForm({ ...settingsForm, gallery_photos: next });
                  }}
                  placeholder="Caption (optional)"
                  className="sm:col-span-4 px-3 py-1.5 rounded-xl border border-[#D4BA7A]/40 bg-white text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    const next = (settingsForm.gallery_photos ?? []).filter(
                      (_, i) => i !== idx
                    );
                    setSettingsForm({ ...settingsForm, gallery_photos: next });
                  }}
                  className="inline-flex items-center justify-center p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#183D32] text-white font-semibold hover:bg-[#0E221C] disabled:opacity-60 cursor-pointer"
            >
              {savingSettings ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {savingSettings ? 'Saving...' : 'Save Wedding Settings'}
            </button>
          </div>
        </form>
      </div>

      {/* Event Timings, Venues & Maps Editor */}
      <div className="royal-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#D4BA7A]/25">
          <div className="flex items-center gap-2.5">
            <Calendar className="w-5 h-5 text-[#183D32]" />
            <div>
              <h2 className="text-lg font-bold text-[#183D32] font-display">
                Ceremony & Event Details
              </h2>
              <p className="text-xs text-[#3D3A34]/65">
                Add ceremonies or update timings, venues, Google Maps links, and dress codes anytime
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowAddEvent((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#183D32] text-white text-xs font-semibold hover:bg-[#0E221C] cursor-pointer"
          >
            {showAddEvent ? (
              <>
                <X className="w-3.5 h-3.5" />
                Cancel
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                Add Event
              </>
            )}
          </button>
        </div>

        {showAddEvent && (
          <form
            onSubmit={handleCreateEvent}
            className="rounded-2xl border-2 border-[#D4BA7A]/50 bg-[#FDFBF4] p-4 space-y-3 text-sm"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-[#183D32]">New Ceremony / Event</h3>
              <span className="text-[11px] text-[#3D3A34]/60">
                Slug auto-generates from Event Name if left blank
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#3D3A34]/70 mb-1">
                  Event Name *
                </label>
                <input
                  type="text"
                  required
                  value={newEvent.name}
                  onChange={(e) =>
                    setNewEvent((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="Haldi Ceremony"
                  className="w-full px-3 py-1.5 rounded-xl border border-[#D4BA7A]/40 bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#3D3A34]/70 mb-1">
                  Event ID / Slug (optional)
                </label>
                <input
                  type="text"
                  value={newEvent.id}
                  onChange={(e) =>
                    setNewEvent((prev) => ({ ...prev, id: e.target.value }))
                  }
                  placeholder="haldi"
                  className="w-full px-3 py-1.5 rounded-xl border border-[#D4BA7A]/40 bg-white font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#3D3A34]/70 mb-1">
                  Dress Code
                </label>
                <input
                  type="text"
                  value={newEvent.dress_code}
                  onChange={(e) =>
                    setNewEvent((prev) => ({
                      ...prev,
                      dress_code: e.target.value,
                    }))
                  }
                  placeholder="Yellow & Floral"
                  className="w-full px-3 py-1.5 rounded-xl border border-[#D4BA7A]/40 bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#3D3A34]/70 mb-1">
                  Date *
                </label>
                <input
                  type="date"
                  required
                  value={newEvent.date}
                  onChange={(e) =>
                    setNewEvent((prev) => ({ ...prev, date: e.target.value }))
                  }
                  className="w-full px-3 py-1.5 rounded-xl border border-[#D4BA7A]/40 bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#3D3A34]/70 mb-1">
                  Time *
                </label>
                <input
                  type="text"
                  required
                  value={newEvent.time}
                  onChange={(e) =>
                    setNewEvent((prev) => ({ ...prev, time: e.target.value }))
                  }
                  placeholder="10:00 AM"
                  className="w-full px-3 py-1.5 rounded-xl border border-[#D4BA7A]/40 bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#3D3A34]/70 mb-1">
                  Venue Name *
                </label>
                <input
                  type="text"
                  required
                  value={newEvent.venue_name}
                  onChange={(e) =>
                    setNewEvent((prev) => ({
                      ...prev,
                      venue_name: e.target.value,
                    }))
                  }
                  placeholder="Courtyard Lawns, Heritage Palace"
                  className="w-full px-3 py-1.5 rounded-xl border border-[#D4BA7A]/40 bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#3D3A34]/70 mb-1">
                Google Maps URL
              </label>
              <input
                type="url"
                value={newEvent.google_maps_url}
                onChange={(e) =>
                  setNewEvent((prev) => ({
                    ...prev,
                    google_maps_url: e.target.value,
                  }))
                }
                placeholder="https://maps.google.com/?q=..."
                className="w-full px-3 py-1.5 rounded-xl border border-[#D4BA7A]/40 bg-white font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#3D3A34]/70 mb-1">
                Description
              </label>
              <textarea
                rows={2}
                value={newEvent.description}
                onChange={(e) =>
                  setNewEvent((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder="Short ceremony note for guests..."
                className="w-full px-3 py-1.5 rounded-xl border border-[#D4BA7A]/40 bg-white"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={creatingEvent}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#183D32] text-white text-xs font-semibold hover:bg-[#0E221C] disabled:opacity-60 cursor-pointer"
              >
                {creatingEvent ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                {creatingEvent ? 'Adding...' : 'Create Event'}
              </button>
            </div>
          </form>
        )}

        {sortedEvents.length === 0 && !showAddEvent && (
          <div className="rounded-xl border border-dashed border-[#D4BA7A]/50 bg-[#FDFBF4]/60 p-6 text-center text-sm text-[#3D3A34]/70">
            No ceremonies added yet. Click <strong>Add Event</strong> above (or run{' '}
            <code className="px-1.5 py-0.5 rounded bg-[#183D32]/10 text-[#183D32] text-xs">
              supabase/seed.sql
            </code>{' '}
            in Supabase SQL Editor to load Haldi, Sangeet, Wedding & Reception).
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {sortedEvents.map((ev) => {
            const draft = eventDrafts[ev.id] || ev;
            const isSaving = savingEventId === ev.id;
            return (
              <div
                key={ev.id}
                className="rounded-2xl border border-[#D4BA7A]/35 bg-[#FDFBF4]/55 p-4 space-y-3 text-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase px-2 py-0.5 rounded bg-[#183D32]/10 text-[#183D32]">
                    {ev.id}
                  </span>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleSaveEvent(ev.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#183D32] text-white text-xs font-semibold hover:bg-[#0E221C] disabled:opacity-60 cursor-pointer"
                  >
                    {isSaving ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    {isSaving ? 'Saving...' : 'Save Event'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#3D3A34]/70 mb-1">
                      Event Name
                    </label>
                    <input
                      type="text"
                      value={draft.name}
                      onChange={(e) =>
                        updateEventDraft(ev.id, { name: e.target.value })
                      }
                      className="w-full px-3 py-1.5 rounded-xl border border-[#D4BA7A]/40 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#3D3A34]/70 mb-1">
                      Dress Code
                    </label>
                    <input
                      type="text"
                      value={draft.dress_code}
                      onChange={(e) =>
                        updateEventDraft(ev.id, { dress_code: e.target.value })
                      }
                      className="w-full px-3 py-1.5 rounded-xl border border-[#D4BA7A]/40 bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#3D3A34]/70 mb-1">
                      Date
                    </label>
                    <input
                      type="date"
                      value={draft.date}
                      onChange={(e) =>
                        updateEventDraft(ev.id, { date: e.target.value })
                      }
                      className="w-full px-3 py-1.5 rounded-xl border border-[#D4BA7A]/40 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#3D3A34]/70 mb-1">
                      Time
                    </label>
                    <input
                      type="text"
                      value={draft.time}
                      onChange={(e) =>
                        updateEventDraft(ev.id, { time: e.target.value })
                      }
                      placeholder="10:00 AM"
                      className="w-full px-3 py-1.5 rounded-xl border border-[#D4BA7A]/40 bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#3D3A34]/70 mb-1">
                    Venue Name
                  </label>
                  <input
                    type="text"
                    value={draft.venue_name}
                    onChange={(e) =>
                      updateEventDraft(ev.id, { venue_name: e.target.value })
                    }
                    className="w-full px-3 py-1.5 rounded-xl border border-[#D4BA7A]/40 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#3D3A34]/70 mb-1">
                    Google Maps URL
                  </label>
                  <input
                    type="url"
                    value={draft.google_maps_url}
                    onChange={(e) =>
                      updateEventDraft(ev.id, {
                        google_maps_url: e.target.value,
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-xl border border-[#D4BA7A]/40 bg-white font-mono text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#3D3A34]/70 mb-1">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={draft.description}
                    onChange={(e) =>
                      updateEventDraft(ev.id, { description: e.target.value })
                    }
                    className="w-full px-3 py-1.5 rounded-xl border border-[#D4BA7A]/40 bg-white text-xs"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Digital Wishing Wall Moderation */}
      <div className="royal-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#D4BA7A]/25">
          <div className="flex items-center gap-2.5">
            <Heart className="w-5 h-5 text-[#183D32]" />
            <div>
              <h2 className="text-lg font-bold text-[#183D32] font-display">
                Digital Wishing Wall Moderation
              </h2>
              <p className="text-xs text-[#3D3A34]/65">
                Approve guest blessings before they appear on public invites
              </p>
            </div>
          </div>
          <div className="flex gap-1.5 text-xs">
            {(
              [
                { id: 'all', label: `All (${wishes.length})` },
                {
                  id: 'pending',
                  label: `Pending (${wishes.filter((w) => !w.is_approved).length})`,
                },
                {
                  id: 'approved',
                  label: `Approved (${wishes.filter((w) => w.is_approved).length})`,
                },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setWishFilter(f.id)}
                className={`px-3 py-1 rounded-full border cursor-pointer ${
                  wishFilter === f.id
                    ? 'bg-[#183D32] text-white border-[#183D32]'
                    : 'bg-white text-[#3D3A34]/75 border-[#D4BA7A]/35'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filteredWishes.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#3D3A34]/60">
            No wishes in this filter.
          </p>
        ) : (
          <div className="space-y-2.5">
            {filteredWishes.map((wish) => {
              const isBusy = wishActionId === wish.id;
              return (
                <div
                  key={wish.id}
                  className="rounded-xl border border-[#D4BA7A]/30 bg-[#FDFBF4]/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#183D32]">
                        {wish.guest_name}
                      </span>
                      {wish.invite_code && (
                        <span className="text-[11px] font-mono text-[#3D3A34]/60">
                          ({wish.invite_code})
                        </span>
                      )}
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          wish.is_approved
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {wish.is_approved ? 'Approved' : 'Pending Approval'}
                      </span>
                    </div>
                    <p className="text-sm text-[#3D3A34]">{wish.message}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleWishApproval(wish)}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                        wish.is_approved
                          ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                          : 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700'
                      }`}
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : wish.is_approved ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          Hide
                        </>
                      ) : (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Approve
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDeleteWish(wish)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-rose-200 text-rose-700 text-xs hover:bg-rose-50 disabled:opacity-60 cursor-pointer"
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
