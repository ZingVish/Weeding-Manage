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
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { HeritageSectionHeader } from './InvitePageChrome';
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
  const { isHi } = useLanguage();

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
    <div aria-labelledby="rsvp-heading" className="space-y-8">
      <div id="rsvp-heading">
        <HeritageSectionHeader
          eyebrowEn="Kindly Respond"
          eyebrowHi="कृपया उत्तर दें"
          titleEn="With love & blessings"
          titleHi="आपकी उपस्थिति की प्रतीक्षा"
          subtitleEn="Confirm your presence for each celebration and share your travel details if arriving from outstation."
          subtitleHi="प्रत्येक समारोह के लिए अपनी उपस्थिति की पुष्टि करें और यदि बाहर से आ रहे हैं तो यात्रा विवरण साझा करें।"
        />
      </div>

      <div className="heritage-frame p-6 sm:p-9">
        {justSaved && savedGuest ? (
          <div
            role="status"
            className="mb-6 flex items-start gap-3 border border-emerald-300 bg-emerald-50/70 px-4 py-3.5 text-sm text-emerald-950"
          >
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            <div>
              <p className="font-semibold">
                {isHi
                  ? `RSVP सेव हो गया! धन्यवाद, ${savedGuest.guest_name} जी।`
                  : `RSVP Saved! Thank you, ${savedGuest.guest_name}.`}
              </p>
              <p className="mt-0.5 text-emerald-900/90">
                {savedGuest.rsvp_status === 'Confirmed'
                  ? isHi
                    ? `हम ${savedGuest.confirmed_pax} मेहमानों के स्वागत के लिए उत्सुक हैं। आप नीचे कभी भी अपना उत्तर अपडेट कर सकते हैं।`
                    : `We look forward to welcoming ${savedGuest.confirmed_pax} ${
                        savedGuest.confirmed_pax === 1 ? 'guest' : 'guests'
                      }. You may update your response anytime below.`
                  : isHi
                    ? 'आपका उत्तर दर्ज कर लिया गया है। आप नीचे कभी भी इसे बदल सकते हैं।'
                    : 'Your response has been recorded as declined. You may update it anytime below.'}
              </p>
            </div>
          </div>
        ) : savedGuest ? (
          <div className="mb-6 border border-[#E3DAC2] bg-[#FDFBF4] px-4 py-3 text-xs sm:text-sm text-[#3D3A34]">
            {isHi ? 'वर्तमान RSVP: ' : 'Current RSVP: '}
            <strong className="font-semibold text-[#183D32]">
              {isHi
                ? savedGuest.rsvp_status === 'Confirmed'
                  ? 'पुष्ट'
                  : savedGuest.rsvp_status === 'Declined'
                    ? 'अस्वीकृत'
                    : 'प्रतीक्षित'
                : savedGuest.rsvp_status}
            </strong>
            {savedGuest.rsvp_status === 'Confirmed'
              ? isHi
                ? ` (${savedGuest.confirmed_pax} मेहमान)`
                : ` (${savedGuest.confirmed_pax} ${
                    savedGuest.confirmed_pax === 1 ? 'guest' : 'guests'
                  })`
              : ''}
            .{' '}
            {isHi
              ? 'आप नीचे अपना उत्तर अपडेट कर सकते हैं।'
              : 'You can update your preferences below.'}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-[#927741]">
              {isHi ? 'क्या आप समारोह में शामिल होंगे?' : 'Will you be joining us?'}
            </span>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setDecision('Confirmed')}
                className={`flex items-center justify-center gap-2 border px-4 py-3 text-xs font-semibold uppercase tracking-[0.14em] transition cursor-pointer ${
                  decision === 'Confirmed'
                    ? 'border-[#183D32] bg-[#183D32] text-[#FDFBF4]'
                    : 'border-[#E3DAC2] bg-[#FDFBF4] text-[#3D3A34] hover:border-[#927741]'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                {isHi ? 'जी हाँ, सहर्ष आएंगे' : 'Joyfully Accepts'}
              </button>

              <button
                type="button"
                onClick={() => setDecision('Declined')}
                className={`flex items-center justify-center gap-2 border px-4 py-3 text-xs font-semibold uppercase tracking-[0.14em] transition cursor-pointer ${
                  decision === 'Declined'
                    ? 'border-[#3D3A34] bg-[#3D3A34] text-[#FDFBF4]'
                    : 'border-[#E3DAC2] bg-[#FDFBF4] text-[#3D3A34] hover:border-[#927741]'
                }`}
              >
                <XCircle className="h-4 w-4" />
                {isHi ? 'क्षमा करें, उपस्थित नहीं हो पाएंगे' : 'Regretfully Declines'}
              </button>
            </div>
          </div>

          {decision === 'Confirmed' ? (
            <>
              <div>
                <label
                  htmlFor="confirmed-pax-select"
                  className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#927741]"
                >
                  <Users className="h-3.5 w-3.5" />
                  {isHi
                    ? `आने वाले मेहमानों की संख्या (अधिकतम ${guest.max_pax})`
                    : `Number of Guests Attending (Max ${guest.max_pax})`}
                </label>
                <select
                  id="confirmed-pax-select"
                  value={confirmedPax}
                  onChange={(e) => setConfirmedPax(Number(e.target.value))}
                  className="mt-2 w-full border border-[#E3DAC2] bg-[#FDFBF4] px-4 py-3 text-sm font-medium text-[#3D3A34]"
                >
                  {paxOptions.map((count) => (
                    <option key={count} value={count}>
                      {isHi
                        ? `${count} मेहमान`
                        : `${count} ${count === 1 ? 'Guest' : 'Guests'}`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-[#927741]">
                  {isHi
                    ? 'जिन समारोहों में आप शामिल होंगे, उन्हें चुनें'
                    : 'Select Celebrations You Will Attend'}
                </span>
                <div className="mt-3 space-y-2.5">
                  {events.map((event) => {
                    const attending = Boolean(eventRsvps[event.id]);
                    return (
                      <div
                        key={event.id}
                        className="flex items-center justify-between gap-3 border border-[#E6DEC8] bg-[#FDFBF4]/70 px-4 py-3"
                      >
                        <div className="min-w-0">
                          <p className="font-display text-lg font-medium text-[#183D32]">
                            {event.name}
                          </p>
                          <p className="text-xs text-[#6E6A61]">
                            {event.date} &bull; {event.time}
                          </p>
                        </div>

                        <div className="inline-flex shrink-0 border border-[#E3DAC2] bg-white p-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              setEventRsvps((prev) => ({
                                ...prev,
                                [event.id]: true,
                              }))
                            }
                            aria-pressed={attending}
                            className={`px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                              attending
                                ? 'bg-[#183D32] text-[#FDFBF4]'
                                : 'text-[#3D3A34] hover:bg-[#FDFBF4]'
                            }`}
                          >
                            {isHi ? 'हाँ' : 'Yes'}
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
                            className={`px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                              !attending
                                ? 'bg-[#3D3A34] text-white'
                                : 'text-[#3D3A34] hover:bg-[#FDFBF4]'
                            }`}
                          >
                            {isHi ? 'नहीं' : 'No'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="border border-[#E6DEC8] bg-[#FDFBF4]/80 p-4">
                <label className="flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={isOutstation}
                    onChange={(e) => setIsOutstation(e.target.checked)}
                    className="h-4 w-4 accent-[#183D32]"
                  />
                  <span className="inline-flex items-center gap-2 text-sm font-medium text-[#183D32]">
                    <PlaneLanding className="h-4 w-4 text-[#927741]" />
                    {isHi
                      ? 'मैं बाहर (अन्य शहर) से आ रहा/रही हूँ'
                      : 'I am travelling from outstation'}
                  </span>
                </label>

                {isOutstation ? (
                  <div className="mt-4 space-y-4 border-t border-[#E6DEC8] pt-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="travel-mode-select"
                          className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#927741]"
                        >
                          {isHi ? 'यात्रा का माध्यम' : 'Mode of Travel'}
                        </label>
                        <select
                          id="travel-mode-select"
                          value={travelMode || 'Flight'}
                          onChange={(e) =>
                            setTravelMode(e.target.value as TravelMode)
                          }
                          className="mt-1.5 w-full border border-[#E3DAC2] bg-white px-3.5 py-2.5 text-sm text-[#3D3A34]"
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
                          className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#927741]"
                        >
                          {isHi ? 'आगमन की तिथि और समय' : 'Arrival Date & Time'}
                        </label>
                        <input
                          id="arrival-datetime-input"
                          type="datetime-local"
                          value={arrivalDatetime}
                          onChange={(e) => setArrivalDatetime(e.target.value)}
                          className="mt-1.5 w-full border border-[#E3DAC2] bg-white px-3.5 py-2.5 text-sm text-[#3D3A34]"
                        />
                      </div>
                    </div>

                    <label className="flex cursor-pointer items-center gap-3 border border-[#E6DEC8] bg-white px-3 py-2.5">
                      <input
                        type="checkbox"
                        checked={pickupNeeded}
                        onChange={(e) => setPickupNeeded(e.target.checked)}
                        className="h-4 w-4 accent-[#183D32]"
                      />
                      <span className="text-sm font-medium text-[#3D3A34]">
                        {isHi
                          ? 'स्टेशन / एयरपोर्ट पिकअप चाहिए'
                          : 'Need station / airport pickup'}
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
              className="border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900"
            >
              {errorMsg}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 border border-[#183D32] bg-[#183D32] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#FDFBF4] transition hover:bg-[#0E221C] disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-[#D4BA7A]" />
                {isHi ? 'RSVP सेव हो रहा है...' : 'Saving Your RSVP...'}
              </>
            ) : decision === 'Confirmed' ? (
              isHi ? 'अपना RSVP कन्फर्म करें' : 'Confirm My RSVP'
            ) : isHi ? (
              'उत्तर सबमिट करें'
            ) : (
              'Submit Declined RSVP'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
