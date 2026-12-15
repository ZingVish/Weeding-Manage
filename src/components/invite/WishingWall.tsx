'use client';

import { useState } from 'react';
import { HeartHandshake, Loader2, MessageSquareHeart, Send } from 'lucide-react';
import type { PublicWish } from '@/types/wedding';

interface WishingWallProps {
  inviteCode: string;
  defaultGuestName: string;
  initialWishes: PublicWish[];
}

function formatWishDate(dateStr: string): string {
  const dt = new Date(dateStr);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function WishingWall({
  inviteCode,
  defaultGuestName,
  initialWishes,
}: WishingWallProps) {
  const [guestName, setGuestName] = useState(defaultGuestName);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedNote, setSubmittedNote] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmittedNote(false);

    const cleanName = guestName.trim();
    const cleanMessage = message.trim();

    if (!cleanName) {
      setErrorMsg('Please enter your name.');
      return;
    }
    if (cleanMessage.length < 1 || cleanMessage.length > 500) {
      setErrorMsg('Please write a blessing between 1 and 500 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(
        `/api/invite/${encodeURIComponent(inviteCode)}/wishes`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            guest_name: cleanName,
            message: cleanMessage,
          }),
        }
      );

      const data = (await response.json()) as {
        error?: string;
        pendingModeration?: boolean;
      };

      if (!response.ok) {
        setErrorMsg(data.error || 'Unable to submit your blessing.');
        return;
      }

      setMessage('');
      setSubmittedNote(true);
    } catch {
      setErrorMsg('Network error while sending your blessing.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="wishing-wall-heading"
      className="royal-card rounded-2xl p-5 sm:p-7"
    >
      <div className="border-b border-[#D4AF37]/30 pb-4">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#B8860B]">
          <HeartHandshake className="h-4 w-4" />
          <span>Blessings &amp; Wishes</span>
        </div>
        <h2
          id="wishing-wall-heading"
          className="mt-1 font-display text-2xl font-bold text-[#4A0810]"
        >
          Digital Wishing Wall
        </h2>
        <p className="mt-1 text-sm text-[#2B1810]/75">
          Leave a heartfelt blessing for the couple. Messages are reviewed by
          the hosts before appearing on the wall.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="wish-guest-name"
            className="block text-sm font-semibold text-[#4A0810]"
          >
            Your Name
          </label>
          <input
            id="wish-guest-name"
            type="text"
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            maxLength={100}
            required
            className="mt-1.5 w-full rounded-xl border border-[#D4AF37]/50 bg-[#FDF8F0] px-4 py-2.5 text-sm text-[#2B1810] focus:border-[#6B0F1A] focus:outline-none"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="wish-message"
              className="block text-sm font-semibold text-[#4A0810]"
            >
              Your Blessing or Note
            </label>
            <span className="text-xs text-[#2B1810]/60">
              {message.length}/500
            </span>
          </div>
          <textarea
            id="wish-message"
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={500}
            placeholder="Wishing you a lifetime of love, laughter, and togetherness..."
            required
            className="mt-1.5 w-full rounded-xl border border-[#D4AF37]/50 bg-[#FDF8F0] px-4 py-3 text-sm text-[#2B1810] placeholder:text-[#2B1810]/45 focus:border-[#6B0F1A] focus:outline-none"
          />
        </div>

        {errorMsg ? (
          <p
            role="alert"
            className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm text-rose-900"
          >
            {errorMsg}
          </p>
        ) : null}

        {submittedNote ? (
          <div
            role="status"
            className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-950"
          >
            Thank you! Your blessing has been submitted and is awaiting host
            moderation before appearing on the wall.
          </div>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6B0F1A] px-5 py-2.5 text-sm font-semibold text-[#FDF8F0] transition hover:bg-[#4A0810] disabled:opacity-70"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Sending...
            </>
          ) : (
            <>
              <Send className="h-4 w-4 text-[#D4AF37]" />
              Post Blessing
            </>
          )}
        </button>
      </form>

      <div className="mt-7 space-y-3">
        <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#6B0F1A]">
          <MessageSquareHeart className="h-4 w-4 text-[#B8860B]" />
          Blessings from Loved Ones ({initialWishes.length})
        </h3>

        {initialWishes.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#D4AF37]/45 bg-[#FDF8F0]/60 px-4 py-5 text-center text-sm text-[#2B1810]/70">
            Be the first to share a blessing for the couple.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {initialWishes.map((wish) => (
              <blockquote
                key={wish.id}
                className="flex flex-col justify-between rounded-xl border border-[#D4AF37]/35 bg-[#FDF8F0] p-4"
              >
                <p className="text-sm leading-relaxed text-[#2B1810]">
                  &ldquo;{wish.message}&rdquo;
                </p>
                <footer className="mt-3 flex items-center justify-between gap-2 border-t border-[#D4AF37]/20 pt-2 text-xs">
                  <span className="font-semibold text-[#6B0F1A]">
                    &mdash; {wish.guest_name}
                  </span>
                  {wish.created_at ? (
                    <span className="text-[#2B1810]/55">
                      {formatWishDate(wish.created_at)}
                    </span>
                  ) : null}
                </footer>
              </blockquote>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
