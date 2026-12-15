import type { GuestRecord, WeddingEvent } from '@/types/wedding';
import { filterEventsForGuest, normalizeInviteCode } from './invite';

export function normalizePhoneForWhatsApp(phone: string): string {
  if (typeof phone !== 'string') return '';
  return phone.replace(/\D/g, '');
}

export function buildWhatsAppInviteMessage(
  guest: Pick<GuestRecord, 'guest_name' | 'invite_code' | 'allowed_events'>,
  events: WeddingEvent[],
  baseUrl: string,
  coupleNames = 'Aarav & Ananya'
): string {
  const allowedEvents = filterEventsForGuest(events, guest.allowed_events);
  const eventNames =
    allowedEvents.length > 0
      ? allowedEvents.map((ev) => ev.name).join(', ')
      : 'our wedding celebrations';

  const cleanBase = (baseUrl || 'http://localhost:3000').replace(/\/+$/, '');
  const code = normalizeInviteCode(guest.invite_code);
  const inviteUrl = `${cleanBase}/invite/${encodeURIComponent(code)}`;

  return [
    `Namaste ${guest.guest_name},`,
    '',
    `With immense joy, we cordially invite you to the wedding celebrations of ${coupleNames}!`,
    `You are warmly invited to: ${eventNames}.`,
    '',
    `View your personalized invitation & RSVP here:`,
    inviteUrl,
  ].join('\n');
}

export function buildWhatsAppShareUrl(
  guest: Pick<
    GuestRecord,
    'guest_name' | 'phone' | 'invite_code' | 'allowed_events'
  >,
  events: WeddingEvent[],
  baseUrl: string,
  coupleNames = 'Aarav & Ananya'
): string {
  const digits = normalizePhoneForWhatsApp(guest.phone);
  const message = buildWhatsAppInviteMessage(guest, events, baseUrl, coupleNames);
  const encodedText = encodeURIComponent(message);

  if (digits) {
    return `https://wa.me/${digits}?text=${encodedText}`;
  }
  return `https://wa.me/?text=${encodedText}`;
}
