'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Loader2,
  PlaneLanding,
  Users,
  XCircle,
} from 'lucide-react';
import type {
  PublicGuestInvite,
  RsvpStatus,
  TravelMode,
  WeddingEvent,
} from '@/types/wedding';

interface RsvpFormProps {
  guest: PublicGuestInvite;
  events: WeddingEvent[];
}

const TRAVEL_MODES: Array<Exclude<TravelMode, ''>> = [
  'Flight',
  'Train',
  'Car',
  'Bus',
  'Other',
];

function buildInitialEventMap(
  events: WeddingEvent[],
  existing: Record<string, boolean> | undefined,
  currentStatus: RsvpStatus
): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  for (const event of events) {
    if (existing && typeof existing[event.id] === 'boolean') {
      map[event.id] = existing[event.id];
    } else {
      map[event.id] = currentStatus !== 'Declined';
    }
  }
  return map;
}

export default function RsvpForm({ guest, events }: RsvpFormProps) {
  const router = useRouter();

  const initialDecision: 'Confirmed' | 'Declined' =
    guest.rsvp_status === 'Declined' ? 'Declined' : 'Confirmed';

  const [decision, setDecision] = useState<'Confirmed' | 'Declined'>(
    initialDecision
  );
  const [confirmedPax, setConfirmedPax] = useState<number>(() => {
    if (guest.rsvp_status === 'Declined') return 1;
    if (guest.confirmed_pax >= 1 && guest.confirmed_pax <= guest.max_pax) {
      return guest.confirmed_pax;
    }
    return guest.max_pax >= 1 ? 1 : 0;
  });
  const [eventRsvps, setEventRsvps] = useState<Record<string, boolean>>(() =>
    buildInitialEventMap(events, guest.event_rsvps, guest.rsvp_status)
  );
  const [isOutstation, setIsOutstation] = useState<boolean>(
    Boolean(guest.arrival_details?.is_outstation)
  );
  const [travelMode, setTravelMode] = useState<TravelMode>(
    guest.arrival_details?.travel_mode || 'Flight'
  );
  const [arrivalDatetime, setArrivalDatetime] = useState<string>(
    guest.arrival_details?.arrival_datetime || ''
  );
  const [pickupNeeded, setPickupNeeded] = useState<boolean>(
    Boolean(guest.arrival_details?.pickup_needed)
  );

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedGuest, setSavedGuest] = useState<PublicGuestInvite | null>(
    guest.rsvp_status !== 'Pending' ? guest : null
  );
  const [justSaved, setJustSaved] = useState(false);

  const paxOptions = Array.from(
    { length: Math.max(1, guest.max_pax) },
    (_, index) => index + 1
  );

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    setJustSaved(false);

    if (decision === 'Confirmed') {
      if (confirmedPax < 1 || confirmedPax > guest.max_pax) {
        setErrorMsg(
          `Please select between 1 and ${guest.max_pax} attending guests.`
        );
        return;
      }
      const hasAnyEvent = events.some((ev) => Boolean(eventRsvps[ev.id]));
      if (!hasAnyEvent) {
        setErrorMsg('Please select at least one event you plan to attend.');
        return;
      }
    }

    const filteredRsvps: Record<string, boolean> = {};
    for (const ev of events) {
      filteredRsvps[ev.id] =
        decision === 'Declined' ? false : Boolean(eventRsvps[ev.id]);
    }

    const payload = {
      rsvp_status: decision,
      confirmed_pax: decision === 'Declined' ? 0 : confirmedPax,
      event_rsvps: filteredRsvps,
      arrival_details: {
        is_outstation: decision === 'Declined' ? false : isOutstation,
        travel_mode:
          decision === 'Declined' || !isOutstation ? '' : travelMode,
        arrival_datetime:
          decision === 'Declined' || !isOutstation ? '' : arrivalDatetime,
        pickup_needed:
          decision === 'Declined' || !isOutstation ? false : pickupNeeded,
      },
    };

    setSubmitting(true);
    try {
      const response = await fetch(
        `/api/invite/${encodeURIComponent(guest.invite_code)}/rsvp`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );

      const data = (await response.json()) as {
        guest?: PublicGuestInvite;
        error?: string;
      };

      if (!response.ok || !data.guest) {
        setErrorMsg(data.error || 'Unable to save your RSVP. Please retry.');
        return;
      }

      setSavedGuest(data.guest);
      setJustSaved(true);
      router.refresh();
    } catch {
      setErrorMsg('Network error while saving RSVP. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="rsvp-heading"
      className="royal-card rounded-2xl p-5 sm:p-7"
    >
      <div className="border-b border-[#D4AF37]/30 pb-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B8860B]">
          Kindly Respond
        </p>
        <h2
          id="rsvp-heading"
          className="mt-1 font-display text-2xl font-bold text-[#4A0810]"
        >
          Smart RSVP
        </h2>
        <p className="mt-1 text-sm text-[#2B1810]/75">
          Confirm your presence for each celebration and share your travel
          details if arriving from outstation.
        </p>
      </div>

      {justSaved && savedGuest ? (
        <div
          role="status"
          className="mt-5 flex items-start gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3.5 text-sm text-emerald-950"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
          <div>
            <p className="font-semibold">
              RSVP Saved! Thank you, {savedGuest.guest_name}.
            </p>
            <p className="mt-0.5 text-emerald-900/90">
              {savedGuest.rsvp_status === 'Confirmed'
                ? `We look forward to welcoming ${savedGuest.confirmed_pax} ${
                    savedGuest.confirmed_pax === 1 ? 'guest' : 'guests'
                  }. You may update your response anytime below.`
                : 'Your response has been recorded as declined. You may update it anytime below.'}
            </p>
          </div>
        </div>
      ) : savedGuest ? (
        <div className="mt-5 rounded-xl border border-[#D4AF37]/40 bg-[#FDF8F0] px-4 py-3 text-sm text-[#4A0810]">
          Current RSVP:{' '}
          <strong className="font-semibold">{savedGuest.rsvp_status}</strong>
          {savedGuest.rsvp_status === 'Confirmed'
            ? ` (${savedGuest.confirmed_pax} ${
                savedGuest.confirmed_pax === 1 ? 'guest' : 'guests'
              })`
            : ''}
          . You can update your preferences below.
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        <div>
          <span className="block text-sm font-semibold text-[#4A0810]">
            Will you be joining us?
          </span>
          <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setDecision('Confirmed')}
              className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                decision === 'Confirmed'
                  ? 'border-[#6B0F1A] bg-[#6B0F1A] text-[#FDF8F0] shadow-sm'
                  : 'border-[#D4AF37]/45 bg-[#FDF8F0] text-[#4A0810] hover:bg-[#F5EBD6]'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              Joyfully Accepts
            </button>

            <button
              type="button"
              onClick={() => setDecision('Declined')}
              className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                decision === 'Declined'
                  ? 'border-[#4A0810] bg-[#4A0810] text-[#FDF8F0] shadow-sm'
                  : 'border-[#D4AF37]/45 bg-[#FDF8F0] text-[#4A0810] hover:bg-[#F5EBD6]'
              }`}
            >
              <XCircle className="h-4 w-4" />
              Regretfully Declines
            </button>
          </div>
        </div>

        {decision === 'Confirmed' ? (
          <>
            <div>
              <label
                htmlFor="confirmed-pax-select"
                className="flex items-center gap-2 text-sm font-semibold text-[#4A0810]"
              >
                <Users className="h-4 w-4 text-[#B8860B]" />
                Number of Guests Attending (Max {guest.max_pax})
              </label>
              <select
                id="confirmed-pax-select"
                value={confirmedPax}
                onChange={(e) => setConfirmedPax(Number(e.target.value))}
                className="mt-2 w-full rounded-xl border border-[#D4AF37]/50 bg-[#FDF8F0] px-4 py-3 text-sm font-medium text-[#2B1810] focus:border-[#6B0F1A] focus:outline-none focus:ring-2 focus:ring-[#6B0F1A]/20"
              >
                {paxOptions.map((count) => (
                  <option key={count} value={count}>
                    {count} {count === 1 ? 'Guest' : 'Guests'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-sm font-semibold text-[#4A0810]">
                Select Celebrations You Will Attend
              </span>
              <div className="mt-2.5 space-y-2.5">
                {events.map((event) => {
                  const attending = Boolean(eventRsvps[event.id]);
                  return (
                    <div
                      key={event.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#D4AF37]/35 bg-[#FDF8F0]/70 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#4A0810]">
                          {event.name}
                        </p>
                        <p className="text-xs text-[#2B1810]/70">
                          {event.date} &bull; {event.time}
                        </p>
                      </div>

                      <div className="inline-flex shrink-0 rounded-lg border border-[#D4AF37]/45 bg-white p-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            setEventRsvps((prev) => ({
                              ...prev,
                              [event.id]: true,
                            }))
                          }
                          aria-pressed={attending}
                          className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                            attending
                              ? 'bg-[#6B0F1A] text-[#FDF8F0]'
                              : 'text-[#4A0810] hover:bg-[#FDF8F0]'
                          }`}
                        >
                          Yes
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setEventRsvps((prev) => ({
                              ...prev,
                              [event.id]: false,
                            }))
                          }
                          aria-pressed={!attending}
                          className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                            !attending
                              ? 'bg-[#2B1810] text-white'
                              : 'text-[#4A0810] hover:bg-[#FDF8F0]'
                          }`}
                        >
                          No
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-[#D4AF37]/40 bg-[#FDF8F0]/80 p-4">
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={isOutstation}
                  onChange={(e) => setIsOutstation(e.target.checked)}
                  className="h-4 w-4 rounded border-[#6B0F1A] text-[#6B0F1A] focus:ring-[#6B0F1A]"
                />
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#4A0810]">
                  <PlaneLanding className="h-4 w-4 text-[#B8860B]" />I am
                  travelling from outstation
                </span>
              </label>

              {isOutstation ? (
                <div className="mt-4 space-y-4 border-t border-[#D4AF37]/30 pt-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="travel-mode-select"
                        className="block text-xs font-semibold uppercase tracking-wide text-[#6B0F1A]"
                      >
                        Mode of Travel
                      </label>
                      <select
                        id="travel-mode-select"
                        value={travelMode || 'Flight'}
                        onChange={(e) =>
                          setTravelMode(e.target.value as TravelMode)
                        }
                        className="mt-1.5 w-full rounded-xl border border-[#D4AF37]/50 bg-white px-3.5 py-2.5 text-sm text-[#2B1810] focus:border-[#6B0F1A] focus:outline-none"
                      >
                        {TRAVEL_MODES.map((mode) => (
                          <option key={mode} value={mode}>
                            {mode}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="arrival-datetime-input"
                        className="block text-xs font-semibold uppercase tracking-wide text-[#6B0F1A]"
                      >
                        Arrival Date &amp; Time
                      </label>
                      <input
                        id="arrival-datetime-input"
                        type="datetime-local"
                        value={arrivalDatetime}
                        onChange={(e) => setArrivalDatetime(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#D4AF37]/50 bg-white px-3.5 py-2.5 text-sm text-[#2B1810] focus:border-[#6B0F1A] focus:outline-none"
                      />
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-center gap-3 rounded-lg bg-white/80 px-3 py-2.5 border border-[#D4AF37]/30">
                    <input
                      type="checkbox"
                      checked={pickupNeeded}
                      onChange={(e) => setPickupNeeded(e.target.checked)}
                      className="h-4 w-4 rounded border-[#6B0F1A] text-[#6B0F1A] focus:ring-[#6B0F1A]"
                    />
                    <span className="text-sm font-medium text-[#2B1810]">
                      Need station / airport pickup
                    </span>
                  </label>
                </div>
              ) : null}
            </div>
          </>
        ) : null}

        {errorMsg ? (
          <div
            role="alert"
            className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900"
          >
            {errorMsg}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6B0F1A] to-[#800020] px-6 py-3.5 text-base font-semibold text-[#FDF8F0] shadow-md transition hover:from-[#4A0810] hover:to-[#6B0F1A] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving Your RSVP...
            </>
          ) : decision === 'Confirmed' ? (
            'Confirm My RSVP'
          ) : (
            'Submit Declined RSVP'
          )}
        </button>
      </form>
    </section>
  );
}
