import { describe, expect, it } from 'vitest';
import {
  computeAdminOverviewStats,
  computeBudgetSummary,
  computeShagunTotals,
} from '@/lib/domain/admin-stats';
import type {
  ExpenseRecord,
  GuestRecord,
  WeddingEvent,
} from '@/types/wedding';

const EVENTS: WeddingEvent[] = [
  {
    id: 'haldi',
    name: 'Haldi Ceremony',
    date: '2027-01-30',
    time: '10:00 AM',
    venue_name: 'Courtyard',
    google_maps_url: '',
    dress_code: '',
    description: '',
    sort_order: 1,
  },
  {
    id: 'wedding',
    name: 'Shaadi / Wedding',
    date: '2027-01-31',
    time: '11:00 AM',
    venue_name: 'Pavilion',
    google_maps_url: '',
    dress_code: '',
    description: '',
    sort_order: 2,
  },
  {
    id: 'reception',
    name: 'Grand Reception',
    date: '2027-01-31',
    time: '07:30 PM',
    venue_name: 'Ballroom',
    google_maps_url: '',
    dress_code: '',
    description: '',
    sort_order: 3,
  },
];

const GUESTS: GuestRecord[] = [
  {
    id: '1',
    invite_code: 'g1',
    guest_name: 'Family 1',
    phone: '',
    side: 'Groom',
    category: 'Family',
    max_pax: 4,
    confirmed_pax: 3,
    allowed_events: ['haldi', 'wedding', 'reception'],
    event_rsvps: { haldi: true, wedding: true, reception: false },
    rsvp_status: 'Confirmed',
    arrival_details: { is_outstation: true, pickup_needed: true },
    hotel_room: 'Room 101',
    shagun_amount: 11000,
    shagun_note: 'Lifafa',
    notes: '',
  },
  {
    id: '2',
    invite_code: 'g2',
    guest_name: 'Family 2 (Declined with stale pickup)',
    phone: '',
    side: 'Bride',
    category: 'VIP',
    max_pax: 3,
    confirmed_pax: 2, // should NOT count toward confirmed pax because Declined
    allowed_events: ['haldi', 'wedding', 'reception'],
    event_rsvps: { haldi: true, wedding: true, reception: true },
    rsvp_status: 'Declined',
    arrival_details: { is_outstation: true, pickup_needed: true },
    hotel_room: '',
    shagun_amount: 0,
    shagun_note: '',
    notes: '',
  },
  {
    id: '3',
    invite_code: 'g3',
    guest_name: 'Pending Guest (Uninvited reception flag ignored)',
    phone: '',
    side: 'Groom',
    category: 'Friends',
    max_pax: 2,
    confirmed_pax: 2, // Pending should not count
    allowed_events: ['wedding'],
    event_rsvps: { wedding: true, reception: true },
    rsvp_status: 'Pending',
    arrival_details: { is_outstation: true, pickup_needed: true },
    hotel_room: '',
    shagun_amount: 5100,
    shagun_note: 'Gift',
    notes: '',
  },
  {
    id: '4',
    invite_code: 'g4',
    guest_name: 'Confirmed No-Reception Guest',
    phone: '',
    side: 'Bride',
    category: 'Colleagues',
    max_pax: 5,
    confirmed_pax: 4,
    allowed_events: ['wedding'],
    // even if event_rsvps had reception: true, allowed_events excludes reception
    event_rsvps: { wedding: true, reception: true },
    rsvp_status: 'Confirmed',
    arrival_details: { is_outstation: false, pickup_needed: false },
    hotel_room: '',
    shagun_amount: 2100,
    shagun_note: '',
    notes: '',
  },
];

describe('computeAdminOverviewStats', () => {
  it('computes invited/confirmed pax, per-event plate counts, and pickup requests excluding Declined', () => {
    const stats = computeAdminOverviewStats(GUESTS, EVENTS);

    expect(stats.totalInvitedPax).toBe(4 + 3 + 2 + 5);
    expect(stats.totalConfirmedPax).toBe(3 + 4);
    expect(stats.confirmedGuestsCount).toBe(2);
    expect(stats.declinedGuestsCount).toBe(1);
    expect(stats.pendingRsvpsCount).toBe(1);
    // g1 (Confirmed + pickup) + g3 (Pending + pickup); g2 (Declined) excluded
    expect(stats.pickupRequestsCount).toBe(2);

    expect(stats.eventPlateCounts).toEqual([
      {
        eventId: 'haldi',
        eventName: 'Haldi Ceremony',
        date: '2027-01-30',
        confirmedPax: 3,
      },
      {
        eventId: 'wedding',
        eventName: 'Shaadi / Wedding',
        date: '2027-01-31',
        confirmedPax: 7,
      },
      {
        eventId: 'reception',
        eventName: 'Grand Reception',
        date: '2027-01-31',
        confirmedPax: 0,
      },
    ]);
  });
});

describe('computeShagunTotals', () => {
  it('calculates totalShagun and contributorsCount', () => {
    expect(computeShagunTotals(GUESTS)).toEqual({
      totalShagun: 18200,
      contributorsCount: 3,
    });
  });
});

describe('computeBudgetSummary', () => {
  it('calculates totalBudget, totalPaid, and balanceDue', () => {
    const expenses: ExpenseRecord[] = [
      {
        id: 'e1',
        category: 'Catering',
        vendor_name: 'Royal Mewar',
        total_amount: 850000,
        paid_amount: 400000,
        due_date: '2027-01-20',
        notes: '',
      },
      {
        id: 'e2',
        category: 'Decor',
        vendor_name: 'Marigold Designs',
        total_amount: 450000,
        paid_amount: 200000,
        due_date: null,
        notes: '',
      },
    ];

    expect(computeBudgetSummary(expenses)).toEqual({
      totalBudget: 1300000,
      totalPaid: 600000,
      balanceDue: 700000,
    });
  });
});
