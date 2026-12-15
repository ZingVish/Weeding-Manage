import type {
  ArrivalDetails,
  GuestRecord,
  PublicGuestInvite,
  RsvpStatus,
  RsvpSubmissionInput,
  TravelMode,
  WeddingEvent,
} from '@/types/wedding';

const VALID_RSVP_STATUSES: ReadonlySet<RsvpStatus> = new Set([
  'Pending',
  'Confirmed',
  'Declined',
]);

const VALID_TRAVEL_MODES: ReadonlySet<TravelMode> = new Set([
  'Flight',
  'Train',
  'Car',
  'Bus',
  'Other',
  '',
]);

export function normalizeInviteCode(code: string): string {
  if (typeof code !== 'string') return '';
  return code.trim().toLowerCase().replace(/\s+/g, '-');
}

export function sanitizeHttpUrl(url: string | null | undefined): string | null {
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

export function filterEventsForGuest(
  events: WeddingEvent[],
  allowedEventIds: string[]
): WeddingEvent[] {
  const allowed = new Set(Array.isArray(allowedEventIds) ? allowedEventIds : []);
  return events
    .filter((event) => allowed.has(event.id))
    .slice()
    .sort((a, b) => {
      if (a.sort_order !== b.sort_order) {
        return a.sort_order - b.sort_order;
      }
      return a.date.localeCompare(b.date);
    });
}

export function sanitizeGuestForPublic(guest: GuestRecord): PublicGuestInvite {
  const {
    shagun_amount: _shagunAmount,
    shagun_note: _shagunNote,
    notes: _notes,
    ...publicFields
  } = guest;
  void _shagunAmount;
  void _shagunNote;
  void _notes;
  return publicFields;
}

export function validateRsvpSubmission(
  guest: Pick<GuestRecord, 'max_pax' | 'allowed_events'>,
  input: RsvpSubmissionInput
): { valid: true; sanitized: RsvpSubmissionInput } | { valid: false; error: string } {
  if (!guest || !Number.isInteger(guest.max_pax) || guest.max_pax < 1) {
    return { valid: false, error: 'Guest invitation max_pax is invalid.' };
  }

  if (!input || typeof input !== 'object') {
    return { valid: false, error: 'Invalid RSVP payload.' };
  }

  if (!VALID_RSVP_STATUSES.has(input.rsvp_status)) {
    return { valid: false, error: 'Invalid RSVP status.' };
  }

  if (
    typeof input.confirmed_pax !== 'number' ||
    !Number.isInteger(input.confirmed_pax) ||
    input.confirmed_pax < 0 ||
    input.confirmed_pax > guest.max_pax
  ) {
    return {
      valid: false,
      error: `Guest count must be an integer between 0 and ${guest.max_pax}.`,
    };
  }

  if (
    !input.event_rsvps ||
    typeof input.event_rsvps !== 'object' ||
    Array.isArray(input.event_rsvps)
  ) {
    return { valid: false, error: 'Event RSVP map is required.' };
  }

  const allowedSet = new Set(
    Array.isArray(guest.allowed_events) ? guest.allowed_events : []
  );

  for (const key of Object.keys(input.event_rsvps)) {
    if (!allowedSet.has(key)) {
      return {
        valid: false,
        error: `Event "${key}" is not included in your invitation.`,
      };
    }
  }

  const sanitizedEventRsvps: Record<string, boolean> = {};
  for (const eventId of allowedSet) {
    const rawVal = Object.prototype.hasOwnProperty.call(
      input.event_rsvps,
      eventId
    )
      ? input.event_rsvps[eventId]
      : false;
    sanitizedEventRsvps[eventId] = rawVal === true;
  }

  let sanitizedPax = input.confirmed_pax;

  if (input.rsvp_status === 'Confirmed') {
    if (sanitizedPax < 1) {
      return {
        valid: false,
        error: 'Please select at least 1 attending guest to confirm RSVP.',
      };
    }
    const hasAtLeastOneEvent = Object.values(sanitizedEventRsvps).some(Boolean);
    if (!hasAtLeastOneEvent) {
      return {
        valid: false,
        error: 'Please select at least one event you will attend.',
      };
    }
  } else if (input.rsvp_status === 'Declined') {
    sanitizedPax = 0;
    for (const eventId of allowedSet) {
      sanitizedEventRsvps[eventId] = false;
    }
  }

  const rawArrival =
    input.arrival_details &&
    typeof input.arrival_details === 'object' &&
    !Array.isArray(input.arrival_details)
      ? input.arrival_details
      : {};

  const isOutstation = rawArrival.is_outstation === true;
  const rawMode =
    typeof rawArrival.travel_mode === 'string'
      ? (rawArrival.travel_mode.trim() as TravelMode)
      : '';
  const travelMode: TravelMode = VALID_TRAVEL_MODES.has(rawMode) ? rawMode : '';
  const arrivalDatetime =
    isOutstation && typeof rawArrival.arrival_datetime === 'string'
      ? rawArrival.arrival_datetime.trim()
      : '';
  const pickupNeeded =
    input.rsvp_status !== 'Declined' &&
    isOutstation &&
    rawArrival.pickup_needed === true;

  const sanitizedArrival: ArrivalDetails = {
    is_outstation: isOutstation,
    travel_mode: isOutstation ? travelMode : '',
    arrival_datetime: arrivalDatetime,
    pickup_needed: pickupNeeded,
  };

  return {
    valid: true,
    sanitized: {
      rsvp_status: input.rsvp_status,
      confirmed_pax: sanitizedPax,
      event_rsvps: sanitizedEventRsvps,
      arrival_details: sanitizedArrival,
    },
  };
}
