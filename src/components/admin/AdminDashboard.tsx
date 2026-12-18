'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Car,
  ClipboardList,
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
  WeddingTaskRecord,
  WishRecord,
} from '@/types/wedding';
import OverviewTab from './OverviewTab';
import GuestsTab from './GuestsTab';
import LogisticsTab from './LogisticsTab';
import ShagunBudgetTab from './ShagunBudgetTab';
import ChecklistTab from './ChecklistTab';
import SettingsTab from './SettingsTab';

type AdminTabId =
  | 'overview'
  | 'guests'
  | 'logistics'
  | 'shagun'
  | 'checklist'
  | 'settings';

interface AdminOverviewPayload {
  guests: GuestRecord[];
  events: WeddingEvent[];
  settings: WeddingSettings;
  wishes: WishRecord[];
  expenses: ExpenseRecord[];
  tasks: WeddingTaskRecord[];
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
        'inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#D4BA7A]/35 bg-[#0B221B]/50 text-[#EFE4BE] text-[11px] font-semibold uppercase tracking-[0.14em] hover:border-[#D4BA7A] hover:bg-[#183D32] transition cursor-pointer disabled:opacity-60'
      }
    >
      {signingOut ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D4BA7A]" />
      ) : (
        <LogOut className="w-3.5 h-3.5 text-[#D4BA7A]" />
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
  { id: 'checklist', label: 'Checklist', icon: ClipboardList },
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
          tasks: payload.tasks || [],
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
        checklist: data.tasks.filter((t) => t.status === 'Pending').length,
      }
    : {};

  return (
    <div className="min-h-screen bg-[#FDFBF4] text-[#3D3A34]">
      {/* Sticky Emerald Heritage Header + Crisp Sub-Navigation */}
      <header className="sticky top-0 z-30 shadow-xs">
        <div className="h-0.5 w-full bg-gradient-to-r from-[#927741] via-[#D4BA7A] to-[#927741]" />

        {/* Top Deep Emerald Brand Bar */}
        <div className="emerald-band text-[#FDFBF4]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 border border-[#D4BA7A]/45 bg-[#0B221B]/60 flex items-center justify-center text-[#EFE4BE]">
                <Crown className="w-4 h-4 text-[#D4BA7A]" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="text-2xl sm:text-3xl font-script text-[#EFE4BE] leading-none">
                    {coupleNames}
                  </h1>
                  <span className="hidden sm:inline-flex items-center border border-[#D4BA7A]/40 bg-[#0B221B]/50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#CBB57C]">
                    Host Console
                  </span>
                </div>
                <p className="text-[11px] text-[#E6E2D5]/65 mt-0.5">
                  Signed in as {adminEmail}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadOverview(true)}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#D4BA7A]/35 bg-[#0B221B]/50 text-[#EFE4BE] text-[11px] font-semibold uppercase tracking-[0.14em] hover:border-[#D4BA7A] hover:bg-[#183D32] transition cursor-pointer disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-[#D4BA7A] ${refreshing ? 'animate-spin' : ''}`}
                />
                Refresh
              </button>
              <AdminSignOutButton />
            </div>
          </div>
        </div>

        {/* Crisp Light Ivory Navigation Bar */}
        <div className="bg-[#FDFBF4]/95 backdrop-blur-md border-b border-[#E6DEC8]">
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
                  className={`inline-flex items-center gap-2 px-3.5 py-2 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.12em] whitespace-nowrap transition cursor-pointer border ${
                    isActive
                      ? 'bg-[#183D32] text-[#FDFBF4] border-[#183D32]'
                      : 'bg-transparent text-[#3D3A34]/75 border-transparent hover:bg-[#EBF0EA] hover:text-[#183D32]'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive ? 'text-[#D4BA7A]' : 'text-[#927741]'
                    }`}
                  />
                  <span>{tab.label}</span>
                  {typeof badge === 'number' && badge > 0 ? (
                    <span
                      className={`ml-0.5 px-1.5 py-0.5 text-[10px] font-semibold leading-none ${
                        isActive
                          ? 'bg-[#D4BA7A]/20 text-[#EFE4BE]'
                          : 'bg-[#EBF0EA] text-[#183D32] border border-[#D4BA7A]/40'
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
          <div className="heritage-frame p-14 text-center">
            <div className="w-8 h-8 border-2 border-[#183D32] border-t-transparent rounded-full animate-spin mx-auto mb-3.5" />
            <p className="text-sm font-medium text-[#6E6A61]">
              Loading your wedding command center...
            </p>
          </div>
        ) : error ? (
          <div className="heritage-frame p-8 text-center space-y-3 border-rose-300">
            <p className="text-rose-800 font-medium text-sm">{error}</p>
            <button
              type="button"
              onClick={() => void loadOverview(false)}
              className="px-5 py-2.5 bg-[#183D32] text-[#FDFBF4] text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#0E221C] transition cursor-pointer"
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
            {activeTab === 'checklist' && (
              <ChecklistTab
                tasks={data.tasks}
                onTasksUpdated={() => loadOverview(true)}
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
