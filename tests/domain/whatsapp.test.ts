import { describe, expect, it } from 'vitest';
import {
  buildWhatsAppInviteMessage,
  buildWhatsAppShareUrl,
  normalizePhoneForWhatsApp,
} from '@/lib/domain/whatsapp';
import type { WeddingEvent } from '@/types/wedding';

const ALL_EVENTS: WeddingEvent[] = [
  {
    id: 'haldi',
    name: 'Haldi Ceremony',
    date: '2027-01-30',
    time: '10:00 AM',
    venue_name: 'Courtyard',
    google_maps_url: '',
    dress_code: 'Yellow',
    description: '',
    sort_order: 1,
  },
  {
    id: 'wedding',
    name: 'Shaadi / Wedding',
    date: '2027-01-31',
    time: '11:00 AM',
    venue_name: 'Royal Pavilion',
    google_maps_url: '',
    dress_code: 'Traditional',
    description: '',
    sort_order: 3,
  },
  {
    id: 'reception',
    name: 'Grand Reception',
    date: '2027-01-31',
    time: '07:30 PM',
    venue_name: 'Crystal Ballroom',
    google_maps_url: '',
    dress_code: 'Formal',
    description: '',
    sort_order: 4,
  },
];

describe('normalizePhoneForWhatsApp', () => {
  it('strips non-digits from phone numbers', () => {
    expect(normalizePhoneForWhatsApp('+91 98765-43210')).toBe('919876543210');
    expect(normalizePhoneForWhatsApp('')).toBe('');
  });
});

describe('buildWhatsAppInviteMessage & buildWhatsAppShareUrl', () => {
  it('includes Hindi and English invitation text with invite link and omits function list', () => {
    const guest = {
      guest_name: 'Vikram Verma',
      phone: '+91 99001 12233',
      invite_code: 'Verma Colleagues',
      allowed_events: ['wedding'],
    };

    const message = buildWhatsAppInviteMessage(
      guest,
      ALL_EVENTS,
      'https://wedding.example.com/',
      'Aarav & Ananya'
    );

    expect(message).toContain('Vikram Verma');
    expect(message).toContain('नमस्ते Vikram Verma जी');
    expect(message).toContain('शुभ विवाह समारोह');
    expect(message).toContain('Aarav & Ananya');
    expect(message).not.toContain('Shaadi / Wedding');
    expect(message).not.toContain('Grand Reception');
    expect(message).not.toContain('Haldi Ceremony');
    expect(message).toContain('https://wedding.example.com/invite/verma-colleagues');

    const url = buildWhatsAppShareUrl(
      guest,
      ALL_EVENTS,
      'https://wedding.example.com',
      'Aarav & Ananya'
    );
    expect(url.startsWith('https://wa.me/919900112233?text=')).toBe(true);
    const decodedText = decodeURIComponent(url.split('?text=')[1]);
    expect(decodedText).toContain('Vikram Verma');
    expect(decodedText).toContain('नमस्ते Vikram Verma जी');
    expect(decodedText).not.toContain('Shaadi / Wedding');
    expect(decodedText).not.toContain('Grand Reception');
  });

  it('omits phone segment when phone has no digits', () => {
    const url = buildWhatsAppShareUrl(
      {
        guest_name: 'Rohan Kapoor',
        phone: '',
        invite_code: 'kapoor-friends',
        allowed_events: ['wedding', 'reception'],
      },
      ALL_EVENTS,
      'https://wedding.example.com'
    );
    expect(url.startsWith('https://wa.me/?text=')).toBe(true);
    const decodedText = decodeURIComponent(url.split('?text=')[1]);
    expect(decodedText).toContain('Rohan Kapoor');
    expect(decodedText).not.toContain('Grand Reception');
  });
});
