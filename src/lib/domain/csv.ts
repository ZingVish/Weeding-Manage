import type {
  GuestCategory,
  GuestRecord,
  RsvpStatus,
  WeddingSide,
} from '@/types/wedding';
import { normalizeInviteCode } from './invite';

export const GUEST_CSV_HEADERS = [
  'invite_code',
  'guest_name',
  'phone',
  'side',
  'category',
  'max_pax',
  'confirmed_pax',
  'rsvp_status',
  'allowed_events',
  'hotel_room',
  'shagun_amount',
  'shagun_note',
  'notes',
] as const;

const SIDE_MAP: Record<string, WeddingSide> = {
  groom: 'Groom',
  bride: 'Bride',
};

const CATEGORY_MAP: Record<string, GuestCategory> = {
  family: 'Family',
  friends: 'Friends',
  colleagues: 'Colleagues',
  vip: 'VIP',
};

const RSVP_STATUS_MAP: Record<string, RsvpStatus> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  declined: 'Declined',
};

function parseCsvRows(csvText: string): { rows: string[][]; error?: string } {
  const cleaned = csvText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentField);
      currentField = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  if (inQuotes) {
    return { rows: [], error: 'Malformed CSV: unclosed quoted field.' };
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  return { rows: rows.filter((row) => row.some((cell) => cell.trim() !== '')) };
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  let safe = str;
  if (/^[=@\-\t\r+]/.test(safe) && !/^\+\d[\d\s\-()]{5,}$/.test(safe)) {
    safe = `'${safe}`;
  }
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function parseGuestsCsv(csvText: string): {
  guests: Array<Partial<GuestRecord>>;
  errors: string[];
} {
  if (typeof csvText !== 'string' || !csvText.trim()) {
    return { guests: [], errors: ['CSV input is empty.'] };
  }

  const { rows, error } = parseCsvRows(csvText);
  if (error) {
    return {
      guests: [],
      errors: [error],
    };
  }
  if (rows.length < 2) {
    return {
      guests: [],
      errors: ['CSV must include a header row and at least one guest row.'],
    };
  }

  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const colIndex = new Map<string, number>();
  headers.forEach((h, idx) => {
    if (h) colIndex.set(h, idx);
  });

  if (!colIndex.has('invite_code') || !colIndex.has('guest_name')) {
    return {
      guests: [],
      errors: ['CSV header must include "invite_code" and "guest_name".'],
    };
  }

  const getCell = (row: string[], colName: string): string => {
    const idx = colIndex.get(colName);
    if (idx === undefined || idx >= row.length) return '';
    return row[idx].trim();
  };

  const guests: Array<Partial<GuestRecord>> = [];
  const errors: string[] = [];

  for (let r = 1; r < rows.length; r += 1) {
    const row = rows[r];
    const rowNum = r + 1;

    const inviteCode = normalizeInviteCode(getCell(row, 'invite_code'));
    const guestName = getCell(row, 'guest_name');

    if (!inviteCode) {
      errors.push(`Row ${rowNum}: missing invite_code.`);
      continue;
    }
    if (!guestName) {
      errors.push(`Row ${rowNum}: missing guest_name.`);
      continue;
    }

    const rawSide = getCell(row, 'side') || 'Groom';
    const side = SIDE_MAP[rawSide.toLowerCase()];
    if (!side) {
      errors.push(
        `Row ${rowNum} (${inviteCode}): invalid side "${rawSide}". Expected Groom or Bride.`
      );
      continue;
    }

    const rawCategory = getCell(row, 'category') || 'Family';
    const category = CATEGORY_MAP[rawCategory.toLowerCase()];
    if (!category) {
      errors.push(
        `Row ${rowNum} (${inviteCode}): invalid category "${rawCategory}". Expected Family, Friends, Colleagues, or VIP.`
      );
      continue;
    }

    const rawMaxPax = getCell(row, 'max_pax');
    const maxPax = rawMaxPax === '' ? 1 : Number(rawMaxPax);
    if (!Number.isInteger(maxPax) || maxPax < 1) {
      errors.push(
        `Row ${rowNum} (${inviteCode}): max_pax must be an integer >= 1.`
      );
      continue;
    }

    const rawConfirmedPax = getCell(row, 'confirmed_pax');
    let confirmedPax = rawConfirmedPax === '' ? 0 : Number(rawConfirmedPax);
    if (!Number.isInteger(confirmedPax) || confirmedPax < 0 || confirmedPax > maxPax) {
      errors.push(
        `Row ${rowNum} (${inviteCode}): confirmed_pax must be an integer between 0 and ${maxPax}.`
      );
      continue;
    }

    const rawRsvp = getCell(row, 'rsvp_status') || 'Pending';
    const rsvpStatus = RSVP_STATUS_MAP[rawRsvp.toLowerCase()];
    if (!rsvpStatus) {
      errors.push(
        `Row ${rowNum} (${inviteCode}): invalid rsvp_status "${rawRsvp}".`
      );
      continue;
    }

    if (rsvpStatus === 'Declined') {
      confirmedPax = 0;
    }

    const rawEvents = getCell(row, 'allowed_events');
    const allowedEvents = rawEvents
      ? rawEvents
          .split(/[;|]/)
          .map((ev) => ev.trim().toLowerCase())
          .filter(Boolean)
      : [];

    const rawShagun = getCell(row, 'shagun_amount');
    const shagunAmount = rawShagun === '' ? 0 : Number(rawShagun);
    if (!Number.isFinite(shagunAmount) || shagunAmount < 0) {
      errors.push(
        `Row ${rowNum} (${inviteCode}): shagun_amount must be a non-negative number.`
      );
      continue;
    }

    guests.push({
      invite_code: inviteCode,
      guest_name: guestName,
      phone: getCell(row, 'phone'),
      side,
      category,
      max_pax: maxPax,
      confirmed_pax: confirmedPax,
      rsvp_status: rsvpStatus,
      allowed_events: Array.from(new Set(allowedEvents)),
      hotel_room: getCell(row, 'hotel_room'),
      shagun_amount: shagunAmount,
      shagun_note: getCell(row, 'shagun_note'),
      notes: getCell(row, 'notes'),
    });
  }

  return { guests, errors };
}

export function exportGuestsToCsv(guests: GuestRecord[]): string {
  const headerLine = GUEST_CSV_HEADERS.join(',');
  const lines = guests.map((guest) => {
    const values = [
      guest.invite_code,
      guest.guest_name,
      guest.phone || '',
      guest.side,
      guest.category,
      guest.max_pax,
      guest.confirmed_pax,
      guest.rsvp_status,
      (guest.allowed_events || []).join(';'),
      guest.hotel_room || '',
      guest.shagun_amount ?? 0,
      guest.shagun_note || '',
      guest.notes || '',
    ];
    return values.map(escapeCsvCell).join(',');
  });

  return [headerLine, ...lines].join('\r\n');
}
