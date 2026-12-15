'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Car,
  Crown,
  Gift,
  LayoutDashboard,
  Loader2,
  LogOut,
  RefreshCw,
  Settings,
  Users,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type {
  ExpenseRecord,
  GuestRecord,
  WeddingEvent,
  WeddingSettings,
  WishRecord,
} from '@/types/wedding';
import OverviewTab from './OverviewTab';
import GuestsTab from './GuestsTab';
import LogisticsTab from './LogisticsTab';
import ShagunBudgetTab from './ShagunBudgetTab';
import SettingsTab from './SettingsTab';

type AdminTabId =
  | 'overview'
  | 'guests'
  | 'logistics'
  | 'shagun'
  | 'settings';

interface AdminOverviewPayload {
  guests: GuestRecord[];
  events: WeddingEvent[];
  settings: WeddingSettings;
  wishes: WishRecord[];
  expenses: ExpenseRecord[];
}

export function AdminSignOutButton({
  className = '',
  label = 'Sign Out',
}: {
  className?: string;
  label?: string;
}) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } finally {
      router.push('/admin/login');
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={signingOut}
      className={
        className ||
        'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/15 bg-white/10 text-[#FAF5EC] text-xs font-medium hover:bg-white/20 transition cursor-pointer disabled:opacity-60 backdrop-blur-sm'
      }
    >
      {signingOut ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E6C667]" />
      ) : (
        <LogOut className="w-3.5 h-3.5 text-[#E6C667]" />
      )}
      {signingOut ? 'Signing out...' : label}
    </button>
  );
}

const TABS: Array<{
  id: AdminTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'guests', label: 'Guests & Permissions', icon: Users },
  { id: 'logistics', label: 'Logistics & Rooms', icon: Car },
  { id: 'shagun', label: 'Shagun & Budget', icon: Gift },
  { id: 'settings', label: 'Event Settings', icon: Settings },
];

export default function AdminDashboard({
  adminEmail,
}: {
  adminEmail: string;
}) {
  const [activeTab, setActiveTab] = useState<AdminTabId>('overview');
  const [data, setData] = useState<AdminOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const res = await fetch('/api/admin/overview', { cache: 'no-store' });
      const payload = await res.json();
      if (!res.ok) {
        setError(payload.error || 'Failed to load admin dashboard data.');
      } else {
        setData({
          guests: payload.guests || [],
          events: payload.events || [],
          settings: payload.settings,
          wishes: payload.wishes || [],
          expenses: payload.expenses || [],
        });
      }
    } catch {
      setError('Network error loading dashboard data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview(false);
  }, [loadOverview]);

  const coupleNames = data?.settings?.couple_names || 'Wedding Host Console';

  const tabCounts: Partial<Record<AdminTabId, number>> = data
    ? {
        guests: data.guests.length,
        logistics: data.guests.filter(
          (g) => Boolean(g.arrival_details?.pickup_needed)
        ).length,
      }
    : {};

  return (
    <div className="min-h-screen bg-[#FAF5EC] text-[#23140E]">
      {/* Sticky Luxury Header + Clean Sub-Navigation */}
      <header className="sticky top-0 z-30 shadow-sm">
        <div className="h-1 w-full royal-gold-shimmer" />

        {/* Top Velvet Brand Bar */}
        <div className="royal-hero-pattern text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white/10 border border-[#C9A227]/45 flex items-center justify-center text-[#F3E5AB] shadow-inner">
                <Crown className="w-5 h-5 text-[#E6C667]" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-semibold font-display text-white leading-none">
                    {coupleNames}
                  </h1>
                  <span className="hidden sm:inline-flex items-center rounded-full border border-[#C9A227]/40 bg-[#C9A227]/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F3E5AB]">
                    Host Console
                  </span>
                </div>
                <p className="text-[11px] text-[#F3E5AB]/70 mt-1">
                  Signed in as {adminEmail}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadOverview(true)}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/15 bg-white/10 text-[#FAF5EC] text-xs font-medium hover:bg-white/20 transition cursor-pointer disabled:opacity-60 backdrop-blur-sm"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-[#E6C667] ${refreshing ? 'animate-spin' : ''}`}
                />
                Refresh
              </button>
              <AdminSignOutButton />
            </div>
          </div>
        </div>

        {/* Crisp Light Navigation Bar */}
        <div className="bg-white/95 backdrop-blur-md border-b border-[#C9A227]/25">
          <nav
            aria-label="Admin sections"
            className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1.5 overflow-x-auto py-2.5 no-scrollbar"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              const badge = tabCounts[tab.id];
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap transition cursor-pointer ${
                    isActive
                      ? 'bg-[#5A0B15] text-[#FAF5EC] font-semibold shadow-sm shadow-[#5A0B15]/25'
                      : 'text-[#23140E]/75 hover:bg-[#FAF5EC] hover:text-[#5A0B15]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#E6C667]' : 'text-[#9E7B16]'
                    }`}
                  />
                  <span>{tab.label}</span>
                  {typeof badge === 'number' && badge > 0 ? (
                    <span
                      className={`ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none ${
                        isActive
                          ? 'bg-white/20 text-[#F6E8B1]'
                          : 'bg-[#FAF5EC] text-[#6B0F1A] border border-[#C9A227]/35'
                      }`}
                    >
                      {badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-7">
        {loading ? (
          <div className="royal-card rounded-3xl p-14 text-center">
            <div className="w-9 h-9 border-2 border-[#6B0F1A] border-t-transparent rounded-full animate-spin mx-auto mb-3.5" />
            <p className="text-sm font-medium text-[#23140E]/70">
              Loading your wedding command center...
            </p>
          </div>
        ) : error ? (
          <div className="royal-card rounded-3xl p-8 text-center space-y-3 border-rose-200">
            <p className="text-rose-800 font-medium text-sm">{error}</p>
            <button
              type="button"
              onClick={() => void loadOverview(false)}
              className="px-5 py-2.5 rounded-xl bg-[#6B0F1A] text-white text-sm font-semibold hover:bg-[#4A0810] transition cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : data ? (
          <div className="animate-royal-fade-up">
            {activeTab === 'overview' && (
              <OverviewTab guests={data.guests} events={data.events} />
            )}
            {activeTab === 'guests' && (
              <GuestsTab
                guests={data.guests}
                events={data.events}
                settings={data.settings}
                onGuestsUpdated={() => loadOverview(true)}
              />
            )}
            {activeTab === 'logistics' && (
              <LogisticsTab
                guests={data.guests}
                onGuestsUpdated={() => loadOverview(true)}
              />
            )}
            {activeTab === 'shagun' && (
              <ShagunBudgetTab
                guests={data.guests}
                expenses={data.expenses}
                onDataUpdated={() => loadOverview(true)}
              />
            )}
            {activeTab === 'settings' && (
              <SettingsTab
                settings={data.settings}
                events={data.events}
                wishes={data.wishes}
                onDataUpdated={() => loadOverview(true)}
              />
            )}
          </div>
        ) : null}
      </main>
    </div>
  );
}
