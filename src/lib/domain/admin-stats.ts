import type {
  AdminOverviewStats,
  EventPlateCount,
  ExpenseRecord,
  GuestRecord,
  WeddingEvent,
} from '@/types/wedding';

export function computeAdminOverviewStats(
  guests: GuestRecord[],
  events: WeddingEvent[]
): AdminOverviewStats {
  let totalInvitedPax = 0;
  let totalConfirmedPax = 0;
  let pendingRsvpsCount = 0;
  let confirmedGuestsCount = 0;
  let declinedGuestsCount = 0;
  let pickupRequestsCount = 0;

  for (const guest of guests) {
    totalInvitedPax += Number(guest.max_pax) || 0;

    if (guest.rsvp_status === 'Confirmed') {
      confirmedGuestsCount += 1;
      totalConfirmedPax += Number(guest.confirmed_pax) || 0;
    } else if (guest.rsvp_status === 'Declined') {
      declinedGuestsCount += 1;
    } else {
      pendingRsvpsCount += 1;
    }

    if (
      guest.arrival_details?.pickup_needed === true &&
      guest.rsvp_status !== 'Declined'
    ) {
      pickupRequestsCount += 1;
    }
  }

  const sortedEvents = events.slice().sort((a, b) => {
    if (a.sort_order !== b.sort_order) {
      return a.sort_order - b.sort_order;
    }
    return a.date.localeCompare(b.date);
  });

  const eventPlateCounts: EventPlateCount[] = sortedEvents.map((event) => {
    let confirmedPax = 0;
    for (const guest of guests) {
      if (
        guest.rsvp_status === 'Confirmed' &&
        Array.isArray(guest.allowed_events) &&
        guest.allowed_events.includes(event.id) &&
        guest.event_rsvps?.[event.id] === true
      ) {
        confirmedPax += Number(guest.confirmed_pax) || 0;
      }
    }
    return {
      eventId: event.id,
      eventName: event.name,
      date: event.date,
      confirmedPax,
    };
  });

  return {
    totalInvitedPax,
    totalConfirmedPax,
    pendingRsvpsCount,
    confirmedGuestsCount,
    declinedGuestsCount,
    pickupRequestsCount,
    eventPlateCounts,
  };
}

export function computeShagunTotals(guests: GuestRecord[]): {
  totalShagun: number;
  contributorsCount: number;
} {
  let totalShagun = 0;
  let contributorsCount = 0;

  for (const guest of guests) {
    const amount = Number(guest.shagun_amount) || 0;
    if (amount > 0) {
      totalShagun += amount;
      contributorsCount += 1;
    }
  }

  return {
    totalShagun,
    contributorsCount,
  };
}

export function computeBudgetSummary(expenses: ExpenseRecord[]): {
  totalBudget: number;
  totalPaid: number;
  balanceDue: number;
} {
  let totalBudget = 0;
  let totalPaid = 0;

  for (const expense of expenses) {
    totalBudget += Number(expense.total_amount) || 0;
    totalPaid += Number(expense.paid_amount) || 0;
  }

  return {
    totalBudget,
    totalPaid,
    balanceDue: totalBudget - totalPaid,
  };
}
