import { describe, expect, it } from 'vitest';
import {
  filterEventsForGuest,
  normalizeInviteCode,
  sanitizeGuestForPublic,
  sanitizeHttpUrl,
  validateRsvpSubmission,
} from '@/lib/domain/invite';
import type {
  GuestRecord,
  RsvpSubmissionInput,
  WeddingEvent,
} from '@/types/wedding';

const SAMPLE_EVENTS: WeddingEvent[] = [
  {
    id: 'reception',
    name: 'Grand Reception',
    date: '2027-01-31',
    time: '07:30 PM',
    venue_name: 'Crystal Ballroom',
    google_maps_url: 'https://maps.google.com/?q=Crystal+Ballroom',
    dress_code: 'Formal Indian',
    description: 'Evening reception',
    sort_order: 4,
  },
  {
    id: 'haldi',
    name: 'Haldi Ceremony',
    date: '2027-01-30',
    time: '10:00 AM',
    venue_name: 'Courtyard Lawns',
    google_maps_url: 'https://maps.google.com/?q=Courtyard',
    dress_code: 'Yellow & Floral',
    description: 'Morning haldi',
    sort_order: 1,
  },
  {
    id: 'wedding',
    name: 'Shaadi / Wedding',
    date: '2027-01-31',
    time: '11:00 AM',
    venue_name: 'Royal Pavilion',
    google_maps_url: 'https://maps.google.com/?q=Pavilion',
    dress_code: 'Traditional Ethnic',
    description: 'Sacred pheras',
    sort_order: 3,
  },
];

const SAMPLE_GUEST: GuestRecord = {
  id: 'guest-1',
  invite_code: 'singh-relatives',
  guest_name: 'Harpreet Singh & Family',
  phone: '+919765432109',
  side: 'Groom',
  category: 'Family',
  max_pax: 4,
  confirmed_pax: 2,
  allowed_events: ['haldi', 'wedding'],
  event_rsvps: { haldi: true, wedding: true },
  rsvp_status: 'Confirmed',
  arrival_details: {
    is_outstation: true,
    travel_mode: 'Flight',
    arrival_datetime: '2027-01-30T08:00',
    pickup_needed: true,
    cab_coordinator_notes: 'Driver Vikram assigned',
  },
  hotel_room: 'Heritage Palace - Room 12',
  shagun_amount: 5100,
  shagun_note: 'Rs. 5,100 lifafa',
  notes: 'Internal VIP coordination note',
};

describe('normalizeInviteCode', () => {
  it('trims, lowercases, and collapses whitespace to hyphens', () => {
    expect(normalizeInviteCode('  Sharma   Family  ')).toBe('sharma-family');
    expect(normalizeInviteCode('KAP00R\tFriends')).toBe('kap00r-friends');
    expect(normalizeInviteCode('')).toBe('');
  });
});

describe('sanitizeHttpUrl', () => {
  it('accepts http and https URLs and blocks dangerous protocols', () => {
    expect(sanitizeHttpUrl('https://maps.google.com/?q=Udaipur')).toBe(
      'https://maps.google.com/?q=Udaipur'
    );
    expect(sanitizeHttpUrl('http://example.com/invite')).toBe(
      'http://example.com/invite'
    );
    expect(sanitizeHttpUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeHttpUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(sanitizeHttpUrl('vbscript:msgbox(1)')).toBeNull();
    expect(sanitizeHttpUrl('not a url')).toBeNull();
    expect(sanitizeHttpUrl('')).toBeNull();
  });
});

describe('filterEventsForGuest', () => {
  it('excludes uninvited events such as Reception and sorts by sort_order', () => {
    const filtered = filterEventsForGuest(SAMPLE_EVENTS, ['wedding', 'haldi']);
    expect(filtered.map((e) => e.id)).toEqual(['haldi', 'wedding']);
    expect(filtered.some((e) => e.id === 'reception')).toBe(false);
  });
});

describe('sanitizeGuestForPublic', () => {
  it('strips shagun_amount, shagun_note, and internal notes', () => {
    const pub = sanitizeGuestForPublic(SAMPLE_GUEST);
    expect(pub.guest_name).toBe(SAMPLE_GUEST.guest_name);
    expect(pub.hotel_room).toBe(SAMPLE_GUEST.hotel_room);
    expect('shagun_amount' in pub).toBe(false);
    expect('shagun_note' in pub).toBe(false);
    expect('notes' in pub).toBe(false);
  });
});

describe('validateRsvpSubmission', () => {
  const guestScope = {
    max_pax: 3,
    allowed_events: ['haldi', 'wedding'],
  };

  it('accepts a valid Confirmed RSVP and strips cab_coordinator_notes', () => {
    const input: RsvpSubmissionInput = {
      rsvp_status: 'Confirmed',
      confirmed_pax: 3,
      event_rsvps: { haldi: true, wedding: false },
      arrival_details: {
        is_outstation: true,
        travel_mode: 'Train',
        arrival_datetime: '2027-01-30T07:00',
        pickup_needed: true,
        cab_coordinator_notes: 'Attempted overwrite',
      },
    };

    const result = validateRsvpSubmission(guestScope, input);
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.sanitized.confirmed_pax).toBe(3);
      expect(result.sanitized.event_rsvps).toEqual({
        haldi: true,
        wedding: false,
      });
      expect(result.sanitized.arrival_details.pickup_needed).toBe(true);
      expect('cab_coordinator_notes' in result.sanitized.arrival_details).toBe(
        false
      );
    }
  });

  it('rejects negative, fractional, or > max_pax headcounts', () => {
    for (const badPax of [-1, 1.5, 4]) {
      const result = validateRsvpSubmission(guestScope, {
        rsvp_status: 'Confirmed',
        confirmed_pax: badPax,
        event_rsvps: { haldi: true },
        arrival_details: {},
      });
      expect(result.valid).toBe(false);
    }
  });

  it('rejects Confirmed with 0 pax or 0 allowed events selected', () => {
    const zeroPax = validateRsvpSubmission(guestScope, {
      rsvp_status: 'Confirmed',
      confirmed_pax: 0,
      event_rsvps: { haldi: true },
      arrival_details: {},
    });
    expect(zeroPax.valid).toBe(false);

    const zeroEvents = validateRsvpSubmission(guestScope, {
      rsvp_status: 'Confirmed',
      confirmed_pax: 2,
      event_rsvps: { haldi: false, wedding: false },
      arrival_details: {},
    });
    expect(zeroEvents.valid).toBe(false);
  });

  it('rejects uninvited event keys in event_rsvps', () => {
    const result = validateRsvpSubmission(guestScope, {
      rsvp_status: 'Confirmed',
      confirmed_pax: 2,
      event_rsvps: { haldi: true, reception: true },
      arrival_details: {},
    });
    expect(result.valid).toBe(false);
  });

  it('forces Declined to 0 pax, false events, and pickup_needed: false', () => {
    const result = validateRsvpSubmission(guestScope, {
      rsvp_status: 'Declined',
      confirmed_pax: 2,
      event_rsvps: { haldi: true, wedding: true },
      arrival_details: {
        is_outstation: true,
        travel_mode: 'Flight',
        arrival_datetime: '2027-01-30T10:00',
        pickup_needed: true,
      },
    });
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.sanitized.confirmed_pax).toBe(0);
      expect(result.sanitized.event_rsvps).toEqual({
        haldi: false,
        wedding: false,
      });
      expect(result.sanitized.arrival_details.pickup_needed).toBe(false);
    }
  });

  it('forces pickup_needed: false when !is_outstation', () => {
    const result = validateRsvpSubmission(guestScope, {
      rsvp_status: 'Confirmed',
      confirmed_pax: 2,
      event_rsvps: { wedding: true },
      arrival_details: {
        is_outstation: false,
        travel_mode: 'Car',
        arrival_datetime: '2027-01-31T09:00',
        pickup_needed: true,
      },
    });
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.sanitized.arrival_details.pickup_needed).toBe(false);
      expect(result.sanitized.arrival_details.travel_mode).toBe('');
      expect(result.sanitized.arrival_details.arrival_datetime).toBe('');
    }
  });
});
