import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GuestRecord, WeddingEvent, WeddingSettings } from '@/types/wedding';

const mockRpc = vi.fn();

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    rpc: mockRpc,
  })),
}));

import { GET as getInvite } from '@/app/api/invite/[invite_code]/route';
import { GET as getEventIcs } from '@/app/api/invite/[invite_code]/ics/[event_id]/route';
import { POST as submitRsvp } from '@/app/api/invite/[invite_code]/rsvp/route';
import { POST as submitWish } from '@/app/api/invite/[invite_code]/wishes/route';

const ALL_EVENTS: WeddingEvent[] = [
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
  {
    id: 'reception',
    name: 'Grand Reception',
    date: '2027-01-31',
    time: '07:30 PM',
    venue_name: 'Crystal Ballroom',
    google_maps_url: 'https://maps.google.com/?q=Ballroom',
    dress_code: 'Formal Indian',
    description: 'Evening reception',
    sort_order: 4,
  },
];

const SETTINGS: WeddingSettings = {
  id: 1,
  couple_names: 'Aarav & Ananya',
  wedding_date: '2027-01-31',
  venue_city: 'Udaipur, Rajasthan',
  photo_upload_url: 'https://drive.google.com/drive/folders/sample',
  welcome_message: 'Welcome!',
};

function makeGuest(overrides: Partial<GuestRecord> = {}): GuestRecord {
  return {
    id: 'g-1',
    invite_code: 'verma-colleagues',
    guest_name: 'Vikram Verma',
    phone: '+919900112233',
    side: 'Groom',
    category: 'Colleagues',
    max_pax: 2,
    confirmed_pax: 0,
    allowed_events: ['wedding'],
    event_rsvps: {},
    rsvp_status: 'Pending',
    arrival_details: {},
    hotel_room: '',
    shagun_amount: 11000,
    shagun_note: 'Private shagun note',
    notes: 'Private admin note',
    ...overrides,
  };
}

describe('Invite Public API Routes', () => {
  beforeEach(() => {
    mockRpc.mockReset();
  });

  it('GET /api/invite/[invite_code] strips uninvited events, shagun_amount/shagun_note, and wish invite_code', async () => {
    mockRpc.mockResolvedValueOnce({
      data: {
        guest: makeGuest(),
        events: ALL_EVENTS, // simulate unfiltered payload to verify defense-in-depth
        settings: SETTINGS,
        wishes: [
          {
            id: 'w1',
            guest_name: 'Sharma Family',
            invite_code: 'sharma-family',
            message: 'Best wishes!',
            is_approved: true,
            created_at: '2026-12-01T00:00:00Z',
          },
        ],
      },
      error: null,
    });

    const response = await getInvite(new Request('http://localhost/api/invite/verma-colleagues'), {
      params: Promise.resolve({ invite_code: 'Verma Colleagues' }),
    });

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.events.map((e: WeddingEvent) => e.id)).toEqual(['wedding']);
    expect('shagun_amount' in body.guest).toBe(false);
    expect('shagun_note' in body.guest).toBe(false);
    expect('notes' in body.guest).toBe(false);
    expect('invite_code' in body.wishes[0]).toBe(false);
  });

  it('GET /api/invite/[invite_code]/ics/[event_id] returns 404 for uninvited event and 200 text/calendar for allowed event', async () => {
    // Uninvited reception
    mockRpc.mockResolvedValueOnce({
      data: {
        guest: makeGuest({ allowed_events: ['wedding'] }),
        events: ALL_EVENTS,
        settings: SETTINGS,
      },
      error: null,
    });

    const deniedRes = await getEventIcs(
      new NextRequest('http://localhost/api/invite/verma-colleagues/ics/reception'),
      {
        params: Promise.resolve({
          invite_code: 'verma-colleagues',
          event_id: 'reception',
        }),
      }
    );
    expect(deniedRes.status).toBe(404);

    // Allowed reception
    mockRpc.mockResolvedValueOnce({
      data: {
        guest: makeGuest({
          invite_code: 'sharma-family',
          allowed_events: ['wedding', 'reception'],
        }),
        events: ALL_EVENTS,
        settings: SETTINGS,
      },
      error: null,
    });

    const allowedRes = await getEventIcs(
      new NextRequest('http://localhost/api/invite/sharma-family/ics/reception'),
      {
        params: Promise.resolve({
          invite_code: 'sharma-family',
          event_id: 'reception',
        }),
      }
    );
    expect(allowedRes.status).toBe(200);
    expect(allowedRes.headers.get('content-type')).toContain('text/calendar');
    const icsText = await allowedRes.text();
    expect(icsText).toContain('BEGIN:VCALENDAR');
    expect(icsText).toContain('Grand Reception');
  });

  it('POST /api/invite/[invite_code]/rsvp returns 400 when confirmed_pax > max_pax or uninvited event is submitted', async () => {
    mockRpc.mockResolvedValue({
      data: {
        guest: makeGuest({ max_pax: 2, allowed_events: ['wedding'] }),
      },
      error: null,
    });

    const overPaxReq = new NextRequest(
      'http://localhost/api/invite/verma-colleagues/rsvp',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          rsvp_status: 'Confirmed',
          confirmed_pax: 5,
          event_rsvps: { wedding: true },
          arrival_details: {},
        }),
      }
    );
    const overPaxRes = await submitRsvp(overPaxReq, {
      params: Promise.resolve({ invite_code: 'verma-colleagues' }),
    });
    expect(overPaxRes.status).toBe(400);

    const uninvitedReq = new NextRequest(
      'http://localhost/api/invite/verma-colleagues/rsvp',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          rsvp_status: 'Confirmed',
          confirmed_pax: 2,
          event_rsvps: { wedding: true, reception: true },
          arrival_details: {},
        }),
      }
    );
    const uninvitedRes = await submitRsvp(uninvitedReq, {
      params: Promise.resolve({ invite_code: 'verma-colleagues' }),
    });
    expect(uninvitedRes.status).toBe(400);
    // Only get_invite_by_code should have been called, never submit_guest_rsvp
    expect(mockRpc).toHaveBeenCalledTimes(2);
    expect(mockRpc).not.toHaveBeenCalledWith('submit_guest_rsvp', expect.anything());
  });

  it('POST /api/invite/[invite_code]/wishes returns 201 with pendingModeration: true', async () => {
    mockRpc
      .mockResolvedValueOnce({
        data: { guest: makeGuest() },
        error: null,
      })
      .mockResolvedValueOnce({
        data: {
          id: 'w-new',
          guest_name: 'Vikram Verma',
          invite_code: 'verma-colleagues',
          message: 'Heartiest congratulations!',
          is_approved: false,
          created_at: '2026-12-15T10:00:00Z',
        },
        error: null,
      });

    const req = new NextRequest(
      'http://localhost/api/invite/verma-colleagues/wishes',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          guest_name: 'Vikram Verma',
          message: 'Heartiest congratulations!',
        }),
      }
    );

    const res = await submitWish(req, {
      params: Promise.resolve({ invite_code: 'verma-colleagues' }),
    });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.pendingModeration).toBe(true);
    expect(body.wish.is_approved).toBe(false);
    expect('invite_code' in body.wish).toBe(false);
  });
});
