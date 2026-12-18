'use client';

import React, { useMemo, useState } from 'react';
import {
  BedDouble,
  Car,
  CheckCircle2,
  Loader2,
  MapPin,
  Save,
  Search,
} from 'lucide-react';
import type { GuestRecord } from '@/types/wedding';

interface LogisticsTabProps {
  guests: GuestRecord[];
  onGuestsUpdated: () => Promise<void>;
}

interface DraftLogistics {
  hotel_room: string;
  cab_coordinator_notes: string;
}

export default function LogisticsTab({
  guests,
  onGuestsUpdated,
}: LogisticsTabProps) {
  const [filterMode, setFilterMode] = useState<
    'pickup' | 'outstation' | 'rooms' | 'all'
  >('pickup');
  const [search, setSearch] = useState('');
  const [drafts, setDrafts] = useState<Record<string, DraftLogistics>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const pickupCount = useMemo(
    () =>
      guests.filter(
        (g) =>
          g.arrival_details?.pickup_needed === true &&
          g.rsvp_status !== 'Declined'
      ).length,
    [guests]
  );

  const outstationCount = useMemo(
    () =>
      guests.filter((g) => g.arrival_details?.is_outstation === true).length,
    [guests]
  );

  const roomsAssignedCount = useMemo(
    () => guests.filter((g) => (g.hotel_room || '').trim().length > 0).length,
    [guests]
  );

  const filteredGuests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return guests.filter((g) => {
      if (filterMode === 'pickup') {
        if (
          g.arrival_details?.pickup_needed !== true ||
          g.rsvp_status === 'Declined'
        ) {
          return false;
        }
      } else if (filterMode === 'outstation') {
        if (g.arrival_details?.is_outstation !== true) return false;
      } else if (filterMode === 'rooms') {
        if (!(g.hotel_room || '').trim()) return false;
      }

      if (!q) return true;
      return (
        g.guest_name.toLowerCase().includes(q) ||
        g.invite_code.toLowerCase().includes(q) ||
        (g.hotel_room || '').toLowerCase().includes(q) ||
        (g.arrival_details?.cab_coordinator_notes || '')
          .toLowerCase()
          .includes(q)
      );
    });
  }, [guests, filterMode, search]);

  function getDraft(guest: GuestRecord): DraftLogistics {
    if (drafts[guest.id]) return drafts[guest.id];
    return {
      hotel_room: guest.hotel_room || '',
      cab_coordinator_notes: guest.arrival_details?.cab_coordinator_notes || '',
    };
  }

  function updateDraft(
    guest: GuestRecord,
    patch: Partial<DraftLogistics>
  ) {
    const current = getDraft(guest);
    setDrafts((prev) => ({
      ...prev,
      [guest.id]: { ...current, ...patch },
    }));
  }

  async function handleSave(guest: GuestRecord) {
    const draft = getDraft(guest);
    setSavingId(guest.id);
    setStatusMessage(null);

    try {
      const res = await fetch(`/api/admin/guests/${guest.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hotel_room: draft.hotel_room,
          arrival_details: {
            ...(guest.arrival_details || {}),
            cab_coordinator_notes: draft.cab_coordinator_notes,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMessage({
          type: 'error',
          text: data.error || 'Failed to update logistics.',
        });
      } else {
        setStatusMessage({
          type: 'success',
          text: `Saved stay & pickup details for ${guest.guest_name}.`,
        });
        await onGuestsUpdated();
      }
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Network error saving logistics.',
      });
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-4">
      {/* Summary Strip */}
      <div className="grid grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => setFilterMode('pickup')}
          className={`royal-card rounded-2xl p-4 text-left transition cursor-pointer ${
            filterMode === 'pickup' ? 'ring-2 ring-[#183D32]' : ''
          }`}
        >
          <div className="flex items-center justify-between text-[#183D32]">
            <span className="text-xs font-semibold uppercase">Pickups</span>
            <Car className="w-4 h-4" />
          </div>
          <p className="mt-1 text-2xl font-bold font-display text-[#183D32]">
            {pickupCount}
          </p>
          <p className="text-[11px] text-[#3D3A34]/65">Need station/airport cab</p>
        </button>

        <button
          type="button"
          onClick={() => setFilterMode('outstation')}
          className={`royal-card rounded-2xl p-4 text-left transition cursor-pointer ${
            filterMode === 'outstation' ? 'ring-2 ring-[#183D32]' : ''
          }`}
        >
          <div className="flex items-center justify-between text-[#927741]">
            <span className="text-xs font-semibold uppercase">Outstation</span>
            <MapPin className="w-4 h-4" />
          </div>
          <p className="mt-1 text-2xl font-bold font-display text-[#3D3A34]">
            {outstationCount}
          </p>
          <p className="text-[11px] text-[#3D3A34]/65">Travelling guests</p>
        </button>

        <button
          type="button"
          onClick={() => setFilterMode('rooms')}
          className={`royal-card rounded-2xl p-4 text-left transition cursor-pointer ${
            filterMode === 'rooms' ? 'ring-2 ring-[#183D32]' : ''
          }`}
        >
          <div className="flex items-center justify-between text-emerald-700">
            <span className="text-xs font-semibold uppercase">Rooms</span>
            <BedDouble className="w-4 h-4" />
          </div>
          <p className="mt-1 text-2xl font-bold font-display text-emerald-700">
            {roomsAssignedCount}
          </p>
          <p className="text-[11px] text-[#3D3A34]/65">Synced to guest invite</p>
        </button>
      </div>

      {statusMessage && (
        <div
          className={`rounded-xl px-4 py-3 text-sm border flex items-center gap-2 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Search & Filter */}
      <div className="royal-card rounded-2xl p-4 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#3D3A34]/45 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by guest, room, or coordinator note..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#D4BA7A]/40 bg-[#FDFBF4]/60 text-sm focus:outline-none focus:ring-2 focus:ring-[#D4BA7A]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5 text-xs">
          {(
            [
              { id: 'pickup', label: 'Pickup Requests' },
              { id: 'outstation', label: 'All Outstation' },
              { id: 'rooms', label: 'Rooms Assigned' },
              { id: 'all', label: 'All Guests' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`px-3 py-1.5 rounded-full border font-medium cursor-pointer ${
                filterMode === tab.id
                  ? 'bg-[#183D32] text-white border-[#183D32]'
                  : 'bg-white text-[#3D3A34]/75 border-[#D4BA7A]/35 hover:bg-[#FDFBF4]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Logistics Cards */}
      {filteredGuests.length === 0 ? (
        <div className="royal-card rounded-2xl p-8 text-center text-sm text-[#3D3A34]/60">
          No guests in this logistics view. Switch to &ldquo;All Guests&rdquo; to
          assign rooms to any guest.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredGuests.map((guest) => {
            const draft = getDraft(guest);
            const arrival = guest.arrival_details || {};
            const isSaving = savingId === guest.id;

            return (
              <div key={guest.id} className="royal-card rounded-2xl p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[#D4BA7A]/20">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-[#183D32]">
                        {guest.guest_name}
                      </h3>
                      <span className="text-xs text-[#3D3A34]/65">
                        ({guest.confirmed_pax || guest.max_pax} pax Â· {guest.side})
                      </span>
                      {arrival.pickup_needed && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                          Pickup Requested
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#3D3A34]/70">
                      <span>Phone: {guest.phone || 'â€”'}</span>
                      <span>
                        Travel:{' '}
                        {arrival.is_outstation
                          ? `${arrival.travel_mode || 'Outstation'} Â· ${
                              arrival.arrival_datetime || 'Time TBD'
                            }`
                          : 'Local / Not outstation'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                  <div className="md:col-span-5">
                    <label className="block text-xs font-semibold text-[#3D3A34]/75 mb-1">
                      Hotel & Room Assignment (Shown on Guest Invite)
                    </label>
                    <input
                      type="text"
                      value={draft.hotel_room}
                      onChange={(e) =>
                        updateDraft(guest, { hotel_room: e.target.value })
                      }
                      placeholder="e.g., Taj Lake Palace - Room 204"
                      className="w-full px-3 py-2 rounded-xl border border-[#D4BA7A]/40 bg-[#FDFBF4]/50 text-sm focus:outline-none focus:ring-2 focus:ring-[#D4BA7A]"
                    />
                  </div>
                  <div className="md:col-span-5">
                    <label className="block text-xs font-semibold text-[#3D3A34]/75 mb-1">
                      Cab & Coordinator Notes
                    </label>
                    <input
                      type="text"
                      value={draft.cab_coordinator_notes}
                      onChange={(e) =>
                        updateDraft(guest, {
                          cab_coordinator_notes: e.target.value,
                        })
                      }
                      placeholder="e.g., Driver Ramesh (+91 98xxx) - Udaipur Airport 2PM"
                      className="w-full px-3 py-2 rounded-xl border border-[#D4BA7A]/40 bg-[#FDFBF4]/50 text-sm focus:outline-none focus:ring-2 focus:ring-[#D4BA7A]"
                    />
                  </div>
                  <div className="md:col-span-2 flex justify-end">
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleSave(guest)}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#183D32] text-white text-sm font-medium hover:bg-[#0E221C] disabled:opacity-60 cursor-pointer"
                    >
                      {isSaving ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      {isSaving ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
