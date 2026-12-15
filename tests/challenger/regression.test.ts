import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi, beforeEach } from 'vitest';

const { mockRequireAdminUser } = vi.hoisted(() => ({
  mockRequireAdminUser: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
  requireAdminUser: mockRequireAdminUser,
}));

import { POST as importGuests } from '@/app/api/admin/guests/import/route';
import { exportGuestsToCsv, parseGuestsCsv } from '@/lib/domain/csv';
import { generateEventIcs } from '@/lib/domain/ics';
import { validateRsvpSubmission } from '@/lib/domain/invite';
import type { GuestRecord, WeddingEvent } from '@/types/wedding';

describe('Challenger Regression Suite', () => {
  beforeEach(() => {
    mockRequireAdminUser.mockReset();
  });

  it('neutralizes spreadsheet formula injection prefixes in exported CSV cells', () => {
    const maliciousGuest: GuestRecord = {
      id: 'g-1',
      invite_code: 'malicious-guest',
      guest_name: "=CMD|'/C calc'!A0",
      phone: '+919876543210',
      side: 'Groom',
      category: 'Family',
      max_pax: 2,
      confirmed_pax: 0,
      allowed_events: ['wedding'],
      event_rsvps: {},
      rsvp_status: 'Pending',
      arrival_details: {},
      hotel_room: '@SUM(A1:A2)',
      shagun_amount: 0,
      shagun_note: '-1+1',
      notes: '\t=1+1',
    };

    const csv = exportGuestsToCsv([maliciousGuest]);
    const dataLine = csv.split(/\r?\n/)[1];

    expect(dataLine).not.toMatch(/(?:^|,)"?=CMD/);
    expect(dataLine).not.toMatch(/(?:^|,)"?@SUM/);
    expect(dataLine).not.toMatch(/(?:^|,)"?-1\+1/);
    expect(dataLine).not.toMatch(/(?:^|,)"?\t=1\+1/);
  });

  it('reports an error for unclosed quotes in CSV input instead of swallowing subsequent rows', () => {
    const malformedCsv = [
      'invite_code,guest_name,side,category,max_pax',
      'sharma-family,"Sharma Family,Groom,Family,4',
      'kapoor-friends,Kapoor Friends,Bride,Friends,2',
    ].join('\n');

    const parsed = parseGuestsCsv(malformedCsv);

    expect(parsed.errors.length).toBeGreaterThan(0);
    expect(parsed.guests.length).toBeLessThan(2);
  });

  it('deduplicates or rejects duplicate invite_code rows before Supabase upsert in POST /api/admin/guests/import', async () => {
    const upsertCalls: Array<Array<{ invite_code: string }>> = [];

    mockRequireAdminUser.mockResolvedValueOnce({
      ok: true,
      user: { id: 'admin-1', email: 'admin@example.com' },
      supabase: {
        from: () => ({
          upsert: (rows: Array<{ invite_code: string }>) => {
            upsertCalls.push(rows);
            const codes = rows.map((r) => r.invite_code);
            const hasDuplicates = new Set(codes).size !== codes.length;
            return {
              select: async () =>
                hasDuplicates
                  ? {
                      data: null,
                      error: {
                        code: '21000',
                        message:
                          'ON CONFLICT DO UPDATE command cannot affect row a second time',
                      },
                    }
                  : { data: rows, error: null },
            };
          },
        }),
      },
    });

    const csvWithDuplicateCode = [
      'invite_code,guest_name,side,category,max_pax',
      'Sharma Family,Rajesh Sharma,Groom,Family,4',
      'sharma-family,Rajesh & Sunita Sharma,Groom,Family,4',
    ].join('\n');

    const res = await importGuests(
      new Request('http://localhost/api/admin/guests/import', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ csvText: csvWithDuplicateCode }),
      })
    );

    expect(res.status).toBeLessThan(500);
    if (upsertCalls.length > 0) {
      const sentCodes = upsertCalls[0].map((r) => r.invite_code);
      expect(new Set(sentCodes).size).toBe(sentCodes.length);
    }
  });

  it('does not coerce string "false" to true in validateRsvpSubmission', () => {
    const result = validateRsvpSubmission(
      { max_pax: 3, allowed_events: ['haldi', 'sangeet'] },
      {
        rsvp_status: 'Confirmed',
        confirmed_pax: 2,
        event_rsvps: {
          haldi: 'false' as unknown as boolean,
          sangeet: true,
        },
        arrival_details: {
          is_outstation: 'false' as unknown as boolean,
          pickup_needed: 'false' as unknown as boolean,
        },
      }
    );

    if (result.valid) {
      expect(result.sanitized.event_rsvps.haldi).toBe(false);
      expect(result.sanitized.arrival_details.is_outstation).toBe(false);
      expect(result.sanitized.arrival_details.pickup_needed).toBe(false);
    }
  });

  it('uses own-property lookup for event_rsvps keys like "constructor"', () => {
    const result = validateRsvpSubmission(
      { max_pax: 2, allowed_events: ['constructor', 'haldi'] },
      {
        rsvp_status: 'Confirmed',
        confirmed_pax: 1,
        event_rsvps: { haldi: true },
        arrival_details: {},
      }
    );

    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.sanitized.event_rsvps.constructor).toBe(false);
    }
  });

  it('rejects RSVP validation when guest.max_pax is NaN or invalid', () => {
    const result = validateRsvpSubmission(
      { max_pax: Number.NaN, allowed_events: ['haldi'] },
      {
        rsvp_status: 'Confirmed',
        confirmed_pax: 99,
        event_rsvps: { haldi: true },
        arrival_details: {},
      }
    );

    expect(result.valid).toBe(false);
  });

  it('does not silently roll invalid calendar dates like 2027-02-30 into March in generateEventIcs', () => {
    const invalidDateEvent: WeddingEvent = {
      id: 'haldi',
      name: 'Haldi Ceremony',
      date: '2027-02-30',
      time: '10:00 AM',
      venue_name: 'Courtyard Lawns',
      google_maps_url: '',
      dress_code: '',
      description: '',
      sort_order: 1,
    };

    const ics = generateEventIcs(invalidDateEvent, 'Aarav & Ananya');
    // Fallback date 2027-01-31 should be used rather than rolling Feb 30 -> Mar 2 while UID says 20270230
    expect(ics).not.toContain('DTSTART:20270302');
  });

  it('escapes standalone carriage return characters in ICS text properties', () => {
    const crEvent: WeddingEvent = {
      id: 'sangeet',
      name: 'Sangeet',
      date: '2027-01-30',
      time: '07:30 PM',
      venue_name: 'Darbar\rHall',
      google_maps_url: '',
      dress_code: '',
      description: 'Line1\rLine2',
      sort_order: 2,
    };

    const ics = generateEventIcs(crEvent, 'Aarav & Ananya');
    const lines = ics.split('\r\n');
    const locationLine = lines.find((l) => l.startsWith('LOCATION:')) ?? '';
    const descLine = lines.find((l) => l.startsWith('DESCRIPTION:')) ?? '';

    expect(locationLine).not.toContain('\r');
    expect(descLine).not.toContain('\r');
  });

  it('strips tabs/newlines in SQL submit_guest_wish and validates jsonb boolean types in submit_guest_rsvp', () => {
    const sqlPath = path.join(
      process.cwd(),
      'supabase',
      'migrations',
      '20261215000001_initial_schema.sql'
    );
    const sql = fs.readFileSync(sqlPath, 'utf8');

    const wishFn = sql.slice(
      sql.indexOf('CREATE OR REPLACE FUNCTION submit_guest_wish')
    );
    // Plain PostgreSQL trim(x) only strips ASCII spaces, leaving \n/\t/\r intact
    expect(wishFn).not.toMatch(/v_clean_message\s*:=\s*trim\(coalesce\(p_message/i);

    const rsvpFn = sql.slice(
      sql.indexOf('CREATE OR REPLACE FUNCTION submit_guest_rsvp'),
      sql.indexOf('CREATE OR REPLACE FUNCTION submit_guest_wish')
    );
    expect(rsvpFn).toMatch(/jsonb_typeof\(p_event_rsvps\s*->/i);
  });
});
