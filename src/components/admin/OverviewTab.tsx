'use client';

import React from 'react';
import {
  CalendarCheck,
  Car,
  Clock,
  Users,
  UserCheck,
  UserX,
  Utensils,
} from 'lucide-react';
import { computeAdminOverviewStats } from '@/lib/domain/admin-stats';
import type { GuestRecord, WeddingEvent } from '@/types/wedding';

interface OverviewTabProps {
  guests: GuestRecord[];
  events: WeddingEvent[];
}

export default function OverviewTab({ guests, events }: OverviewTabProps) {
  const stats = computeAdminOverviewStats(guests, events);

  const responseRate =
    guests.length > 0
      ? Math.round(
          ((stats.confirmedGuestsCount + stats.declinedGuestsCount) /
            guests.length) *
            100
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
        <div className="royal-card royal-card-hover rounded-2xl p-4 sm:p-5 relative overflow-hidden">
          <div className="flex items-start justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3D3A34]/60">
              Total Invited Pax
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#FDFBF4] border border-[#D4BA7A]/35 flex items-center justify-center text-[#927741]">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl sm:text-4xl font-semibold text-[#0E221C] font-display leading-none">
            {stats.totalInvitedPax}
          </p>
          <p className="mt-2 text-xs text-[#3D3A34]/60">
            Across {guests.length} {guests.length === 1 ? 'invite' : 'invites'}
          </p>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#D4BA7A]/70 to-transparent" />
        </div>

        <div className="royal-card royal-card-hover rounded-2xl p-4 sm:p-5 relative overflow-hidden">
          <div className="flex items-start justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3D3A34]/60">
              Confirmed Pax
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-700">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl sm:text-4xl font-semibold text-emerald-800 font-display leading-none">
            {stats.totalConfirmedPax}
          </p>
          <p className="mt-2 text-xs text-[#3D3A34]/60">
            {stats.confirmedGuestsCount} families/parties confirmed
          </p>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-emerald-500/70 to-transparent" />
        </div>

        <div className="royal-card royal-card-hover rounded-2xl p-4 sm:p-5 relative overflow-hidden">
          <div className="flex items-start justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3D3A34]/60">
              Pending RSVPs
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200/80 flex items-center justify-center text-amber-700">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl sm:text-4xl font-semibold text-amber-800 font-display leading-none">
            {stats.pendingRsvpsCount}
          </p>
          <p className="mt-2 text-xs text-[#3D3A34]/60">
            {responseRate}% response rate ({stats.declinedGuestsCount} declined)
          </p>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-amber-500/70 to-transparent" />
        </div>

        <div className="royal-card royal-card-hover rounded-2xl p-4 sm:p-5 relative overflow-hidden">
          <div className="flex items-start justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3D3A34]/60">
              Pickup Requests
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200/80 flex items-center justify-center text-[#183D32]">
              <Car className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl sm:text-4xl font-semibold text-[#183D32] font-display leading-none">
            {stats.pickupRequestsCount}
          </p>
          <p className="mt-2 text-xs text-[#3D3A34]/60">
            Active station/airport pickups
          </p>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#183D32]/70 to-transparent" />
        </div>
      </div>

      {/* Catering Plate Counts per Event */}
      <div className="royal-card rounded-3xl p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#D4BA7A]/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#183D32]/10 border border-[#183D32]/15 flex items-center justify-center text-[#183D32]">
              <Utensils className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-[#0E221C] font-display">
                Catering Plate Counts by Event
              </h2>
              <p className="text-xs text-[#3D3A34]/60">
                Live confirmed headcount attending each ceremony
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 rounded-full bg-[#FDFBF4] border border-[#D4BA7A]/40 text-[#183D32]">
            <CalendarCheck className="w-3.5 h-3.5 text-[#927741]" />
            {events.length} {events.length === 1 ? 'Ceremony' : 'Ceremonies'}
          </span>
        </div>

        {stats.eventPlateCounts.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-[#D4BA7A]/45 bg-[#FDFBF4]/60 py-10 px-4 text-center text-sm text-[#3D3A34]/65">
            No wedding ceremonies configured yet. Head to{' '}
            <strong className="text-[#183D32]">Event Settings</strong> to add
            your ceremonies.
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {stats.eventPlateCounts.map((plate) => {
              const invitedForEvent = guests
                .filter(
                  (g) =>
                    Array.isArray(g.allowed_events) &&
                    g.allowed_events.includes(plate.eventId)
                )
                .reduce((sum, g) => sum + (Number(g.max_pax) || 0), 0);
              const pct =
                invitedForEvent > 0
                  ? Math.min(
                      100,
                      Math.round((plate.confirmedPax / invitedForEvent) * 100)
                    )
                  : 0;

              return (
                <div
                  key={plate.eventId}
                  className="rounded-2xl border border-[#D4BA7A]/25 bg-[#FDFBF4]/75 p-4 sm:p-5 transition hover:border-[#D4BA7A]/50"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-[#0E221C]">
                        {plate.eventName}
                      </h3>
                      <p className="text-xs text-[#3D3A34]/55 mt-0.5">
                        {plate.date}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-2xl font-semibold text-[#183D32] font-display leading-none">
                        {plate.confirmedPax}
                      </span>
                      <span className="block text-[11px] text-[#3D3A34]/60 mt-1">
                        of {invitedForEvent} invited ({pct}%)
                      </span>
                    </div>
                  </div>
                  <div className="mt-3.5 h-2 w-full rounded-full bg-[#D4BA7A]/20 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#183D32] via-[#1B4538] to-[#D4BA7A] transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* RSVP Breakdown */}
      <div className="royal-card rounded-3xl p-5 sm:p-7">
        <h3 className="text-lg font-semibold text-[#0E221C] font-display mb-4">
          RSVP Status Summary
        </h3>
        <div className="grid grid-cols-3 gap-3.5 text-center">
          <div className="rounded-2xl bg-emerald-50/80 border border-emerald-200/80 p-4">
            <UserCheck className="w-4 h-4 text-emerald-700 mx-auto mb-1.5" />
            <div className="text-2xl font-semibold font-display text-emerald-900">
              {stats.confirmedGuestsCount}
            </div>
            <div className="text-xs font-medium text-emerald-800/80 mt-0.5">
              Confirmed
            </div>
          </div>
          <div className="rounded-2xl bg-amber-50/80 border border-amber-200/80 p-4">
            <Clock className="w-4 h-4 text-amber-700 mx-auto mb-1.5" />
            <div className="text-2xl font-semibold font-display text-amber-900">
              {stats.pendingRsvpsCount}
            </div>
            <div className="text-xs font-medium text-amber-800/80 mt-0.5">
              Pending
            </div>
          </div>
          <div className="rounded-2xl bg-rose-50/80 border border-rose-200/80 p-4">
            <UserX className="w-4 h-4 text-rose-700 mx-auto mb-1.5" />
            <div className="text-2xl font-semibold font-display text-rose-900">
              {stats.declinedGuestsCount}
            </div>
            <div className="text-xs font-medium text-rose-800/80 mt-0.5">
              Declined
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
