import type { WeddingEvent } from '@/types/wedding';
import { sanitizeHttpUrl } from './invite';

const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
const EVENT_DURATION_MS = 3 * 60 * 60 * 1000;

function parseEventDate(dateStr: string): { year: number; month: number; day: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dateStr || '').trim());
  if (!match) {
    return { year: 2027, month: 1, day: 31 };
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return { year: 2027, month: 1, day: 31 };
  }
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return { year: 2027, month: 1, day: 31 };
  }
  return { year, month, day };
}

function parseEventTime(timeStr: string): { hour: number; minute: number } {
  const trimmed = (timeStr || '').trim();

  const match12h = /^(\d{1,2}):(\d{2})\s*(am|pm)$/i.exec(trimmed);
  if (match12h) {
    let hour = Number(match12h[1]);
    const minute = Number(match12h[2]);
    const meridiem = match12h[3].toLowerCase();
    if (hour >= 1 && hour <= 12 && minute >= 0 && minute <= 59) {
      if (meridiem === 'pm' && hour < 12) hour += 12;
      if (meridiem === 'am' && hour === 12) hour = 0;
      return { hour, minute };
    }
  }

  const match24h = /^(\d{1,2}):(\d{2})$/.exec(trimmed);
  if (match24h) {
    const hour = Number(match24h[1]);
    const minute = Number(match24h[2]);
    if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
      return { hour, minute };
    }
  }

  return { hour: 9, minute: 0 };
}

function formatUtcIcsDate(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${d.getUTCFullYear()}` +
    `${pad(d.getUTCMonth() + 1)}` +
    `${pad(d.getUTCDate())}T` +
    `${pad(d.getUTCHours())}` +
    `${pad(d.getUTCMinutes())}` +
    `${pad(d.getUTCSeconds())}Z`
  );
}

function escapeIcsText(value: string): string {
  return (value || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

export function generateEventIcs(event: WeddingEvent, coupleNames?: string): string {
  const { year, month, day } = parseEventDate(event.date);
  const { hour, minute } = parseEventTime(event.time);

  const istAsUtcMs = Date.UTC(year, month - 1, day, hour, minute, 0);
  const startUtcMs = istAsUtcMs - IST_OFFSET_MS;
  const endUtcMs = startUtcMs + EVENT_DURATION_MS;

  const dtStart = formatUtcIcsDate(startUtcMs);
  const dtEnd = formatUtcIcsDate(endUtcMs);

  const safeCouple = (coupleNames || '').trim();
  const summaryText = safeCouple
    ? `${event.name} - ${safeCouple}`
    : event.name;

  const descParts: string[] = [];
  if (event.description?.trim()) {
    descParts.push(event.description.trim());
  }
  if (event.dress_code?.trim()) {
    descParts.push(`Dress Code: ${event.dress_code.trim()}`);
  }
  const safeMapsUrl = sanitizeHttpUrl(event.google_maps_url);
  if (safeMapsUrl) {
    descParts.push(`Location Map: ${safeMapsUrl}`);
  }

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Royal Indian Wedding RSVP//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.id}-${year}${String(month).padStart(2, '0')}${String(day).padStart(2, '0')}@wedding-rsvp.local`,
    `DTSTAMP:${dtStart}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcsText(summaryText)}`,
    `LOCATION:${escapeIcsText(event.venue_name || '')}`,
    `DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return `${lines.join('\r\n')}\r\n`;
}
