import type { GuestRecord, WeddingEvent } from '@/types/wedding';
import { normalizeInviteCode } from './invite';

export function normalizePhoneForWhatsApp(phone: string): string {
  if (typeof phone !== 'string') return '';
  return phone.replace(/\D/g, '');
}

export function buildWhatsAppInviteMessage(
  guest: Pick<GuestRecord, 'guest_name' | 'invite_code' | 'allowed_events'>,
  _events: WeddingEvent[],
  baseUrl: string,
  coupleNames = 'Our Wedding'
): string {
  void _events;
  const cleanBase = (baseUrl || 'http://localhost:3000').replace(/\/+$/, '');
  const code = normalizeInviteCode(guest.invite_code);
  const inviteUrl = `${cleanBase}/invite/${encodeURIComponent(code)}`;

  return [
    `नमस्ते ${guest.guest_name} जी, 🙏`,
    '',
    `हमें अत्यंत हर्ष के साथ आपको ${coupleNames} के शुभ विवाह समारोह में सपरिवार आमंत्रित करते हुए अपार प्रसन्नता हो रही है।`,
    '',
    `Namaste ${guest.guest_name},`,
    `With immense joy, we cordially invite you to the wedding celebrations of ${coupleNames}!`,
    '',
    `अपना निमंत्रण पत्र देखने और RSVP करने के लिए नीचे दिए गए लिंक पर क्लिक करें:`,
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
  coupleNames = 'Our Wedding'
): string {
  const digits = normalizePhoneForWhatsApp(guest.phone);
  const message = buildWhatsAppInviteMessage(guest, events, baseUrl, coupleNames);
  const encodedText = encodeURIComponent(message);

  if (digits) {
    return `https://wa.me/${digits}?text=${encodedText}`;
  }
  return `https://wa.me/?text=${encodedText}`;
}

export function buildWhatsAppReminderMessage(
  guest: Pick<GuestRecord, 'guest_name' | 'invite_code'>,
  baseUrl: string,
  coupleNames = 'Our Wedding'
): string {
  const cleanBase = (baseUrl || 'http://localhost:3000').replace(/\/+$/, '');
  const code = normalizeInviteCode(guest.invite_code);
  const inviteUrl = `${cleanBase}/invite/${encodeURIComponent(code)}`;

  return [
    `नमस्ते ${guest.guest_name} जी, 🙏`,
    '',
    `${coupleNames} के शुभ विवाह समारोह के लिए एक स्नेहभरा स्मरण — कृपया अपनी उपस्थिति (RSVP) की पुष्टि करने के लिए नीचे दिए गए लिंक पर क्लिक करें ताकि हम आपके स्वागत की उत्तम व्यवस्था कर सकें।`,
    '',
    `Namaste ${guest.guest_name},`,
    `A gentle reminder to kindly confirm your RSVP for ${coupleNames}'s wedding celebrations so we can make the best hospitality arrangements for you:`,
    inviteUrl,
  ].join('\n');
}

export function buildWhatsAppReminderUrl(
  guest: Pick<GuestRecord, 'guest_name' | 'phone' | 'invite_code'>,
  baseUrl: string,
  coupleNames = 'Our Wedding'
): string {
  const digits = normalizePhoneForWhatsApp(guest.phone);
  const message = buildWhatsAppReminderMessage(guest, baseUrl, coupleNames);
  const encodedText = encodeURIComponent(message);

  if (digits) {
    return `https://wa.me/${digits}?text=${encodedText}`;
  }
  return `https://wa.me/?text=${encodedText}`;
}
