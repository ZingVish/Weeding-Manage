import { describe, expect, it } from 'vitest';
import { exportGuestsToCsv, parseGuestsCsv } from '@/lib/domain/csv';
import type { GuestRecord } from '@/types/wedding';

describe('parseGuestsCsv & exportGuestsToCsv', () => {
  it('round-trips guests with quoted fields, commas, and ; delimited events', () => {
    const sampleGuests: GuestRecord[] = [
      {
        id: 'g-1',
        invite_code: 'sharma-family',
        guest_name: 'Rajesh & Sunita, Sharma',
        phone: '+919876543210',
        side: 'Groom',
        category: 'Family',
        max_pax: 4,
        confirmed_pax: 4,
        allowed_events: ['haldi', 'sangeet', 'wedding', 'reception'],
        event_rsvps: { haldi: true, sangeet: true, wedding: true, reception: true },
        rsvp_status: 'Confirmed',
        arrival_details: {},
        hotel_room: 'Taj Lake Palace - Room 204',
        shagun_amount: 11000,
        shagun_note: 'Silver coin, Rs. 11,000',
        notes: 'VIP "close" family, check-in early',
      },
    ];

    const csv = exportGuestsToCsv(sampleGuests);
    const { guests, errors } = parseGuestsCsv(csv);

    expect(errors).toEqual([]);
    expect(guests).toHaveLength(1);
    expect(guests[0]).toMatchObject({
      invite_code: 'sharma-family',
      guest_name: 'Rajesh & Sunita, Sharma',
      phone: '+919876543210',
      side: 'Groom',
      category: 'Family',
      max_pax: 4,
      confirmed_pax: 4,
      rsvp_status: 'Confirmed',
      allowed_events: ['haldi', 'sangeet', 'wedding', 'reception'],
      hotel_room: 'Taj Lake Palace - Room 204',
      shagun_amount: 11000,
      shagun_note: 'Silver coin, Rs. 11,000',
      notes: 'VIP "close" family, check-in early',
    });
  });

  it('supports pipe-delimited events and normalizes invite_code', () => {
    const csv = [
      'invite_code,guest_name,side,category,max_pax,allowed_events',
      '  Verma   Colleagues ,Vikram Verma,groom,colleagues,2,haldi|wedding|HALDI',
    ].join('\n');

    const { guests, errors } = parseGuestsCsv(csv);
    expect(errors).toEqual([]);
    expect(guests).toHaveLength(1);
    expect(guests[0].invite_code).toBe('verma-colleagues');
    expect(guests[0].side).toBe('Groom');
    expect(guests[0].category).toBe('Colleagues');
    expect(guests[0].allowed_events).toEqual(['haldi', 'wedding']);
  });

  it('reports validation errors for invalid side, category, and max_pax < 1', () => {
    const csv = [
      'invite_code,guest_name,side,category,max_pax',
      'bad-side,Guest A,Cousin,Family,2',
      'bad-cat,Guest B,Bride,Unknown,2',
      'bad-pax,Guest C,Groom,VIP,0',
      'good-one,Guest D,Bride,Friends,3',
    ].join('\n');

    const { guests, errors } = parseGuestsCsv(csv);
    expect(errors).toHaveLength(3);
    expect(errors[0]).toContain('invalid side');
    expect(errors[1]).toContain('invalid category');
    expect(errors[2]).toContain('max_pax');
    expect(guests).toHaveLength(1);
    expect(guests[0].invite_code).toBe('good-one');
  });
});
