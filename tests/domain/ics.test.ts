import { describe, expect, it } from 'vitest';
import { generateEventIcs } from '@/lib/domain/ics';
import type { WeddingEvent } from '@/types/wedding';

const BASE_EVENT: WeddingEvent = {
  id: 'reception',
  name: 'Grand Reception, Gala',
  date: '2027-01-31',
  time: '10:00 PM',
  venue_name: 'Crystal Ballroom; Taj Lake Palace',
  google_maps_url: 'https://maps.google.com/?q=Taj+Lake+Palace',
  dress_code: 'Formal Indian, Black Tie',
  description: 'Dinner & toast; celebrating the couple.',
  sort_order: 4,
};

describe('generateEventIcs', () => {
  it('emits valid VCALENDAR/VEVENT and converts IST to UTC with +3h midnight rollover', () => {
    // 2027-01-31 10:00 PM IST (UTC+05:30) = 2027-01-31 16:30:00 UTC
    // +3h duration = 2027-01-31 19:30:00 UTC; test 11:00 PM IST as well for UTC date rollover
    const ics10pm = generateEventIcs(BASE_EVENT, 'Aarav & Ananya');
    expect(ics10pm).toContain('BEGIN:VCALENDAR');
    expect(ics10pm).toContain('BEGIN:VEVENT');
    expect(ics10pm).toContain('END:VEVENT');
    expect(ics10pm).toContain('END:VCALENDAR');
    expect(ics10pm).toContain('DTSTART:20270131T163000Z');
    expect(ics10pm).toContain('DTEND:20270131T193000Z');

    // 2027-01-31 10:00 PM + 6h vs 2027-01-31 11:30 PM IST -> 18:00Z to 21:00Z;
    // 2027-02-01 rollover test: 2027-01-31 09:00 PM -> 15:30Z..18:30Z; 2027-01-31 23:00 -> 17:30Z..20:30Z
    // Wait: 2027-01-31 23:30 IST = 18:00Z, +3h = 21:00Z; 2027-02-01 02:30 IST = 2027-01-31 21:00Z;
    // For UTC date rollover on +3h: 2027-01-31 22:00 UTC (i.e. 2027-02-01 03:30 AM IST) -> 20270201T010000Z
    const rolloverEvent: WeddingEvent = {
      ...BASE_EVENT,
      id: 'afterparty',
      date: '2027-02-01',
      time: '03:30 AM',
    };
    const icsRollover = generateEventIcs(rolloverEvent);
    expect(icsRollover).toContain('DTSTART:20270131T220000Z');
    expect(icsRollover).toContain('DTEND:20270201T010000Z');
  });

  it('escapes commas and semicolons and includes dress code & sanitized Google Maps URL', () => {
    const ics = generateEventIcs(BASE_EVENT, 'Aarav & Ananya');
    expect(ics).toContain('SUMMARY:Grand Reception\\, Gala - Aarav & Ananya');
    expect(ics).toContain('LOCATION:Crystal Ballroom\\; Taj Lake Palace');
    expect(ics).toContain('Dress Code: Formal Indian\\, Black Tie');
    expect(ics).toContain('Dinner & toast\\; celebrating the couple.');
    expect(ics).toContain(
      'Location Map: https://maps.google.com/?q=Taj+Lake+Palace'
    );
  });

  it('falls back to 09:00 IST on unparseable time and drops unsafe URLs', () => {
    const fallbackEvent: WeddingEvent = {
      ...BASE_EVENT,
      id: 'haldi',
      date: '2027-01-30',
      time: 'Morningish',
      google_maps_url: 'javascript:alert(1)',
    };
    const ics = generateEventIcs(fallbackEvent);
    // 2027-01-30 09:00 IST = 2027-01-30 03:30:00Z; +3h = 06:30:00Z
    expect(ics).toContain('DTSTART:20270130T033000Z');
    expect(ics).toContain('DTEND:20270130T063000Z');
    expect(ics).not.toContain('javascript:');
  });
});
