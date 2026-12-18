'use client';

import { useState } from 'react';
import { Loader2, Send } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import type { PublicWish } from '@/types/wedding';
import { HeritageSectionHeader } from './InvitePageChrome';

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
  const { isHi } = useLanguage();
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
    <div aria-labelledby="wishing-wall-heading" className="space-y-8">
      <div id="wishing-wall-heading">
        <HeritageSectionHeader
          eyebrowEn="Blessings & Wishes"
          eyebrowHi="शुभकामनाएँ एवं आशीर्वाद"
          titleEn="Digital Wishing Wall"
          titleHi="शुभकामना दीवार"
          subtitleEn="Leave a heartfelt blessing for the couple. Messages appear after host review."
          subtitleHi="नवदंपति के लिए अपनी हार्दिक शुभकामनाएँ लिखें। होस्ट द्वारा समीक्षा के बाद आपका संदेश यहाँ दिखाई देगा।"
        />
      </div>

      <div className="heritage-frame p-6 sm:p-9">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="wish-guest-name"
              className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#927741]"
            >
              {isHi ? 'आपका नाम' : 'Your Name'}
            </label>
            <input
              id="wish-guest-name"
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              maxLength={100}
              required
              className="mt-1.5 w-full border border-[#E3DAC2] bg-[#FDFBF4] px-4 py-2.5 text-sm text-[#3D3A34]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="wish-message"
                className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#927741]"
              >
                {isHi ? 'आपका आशीर्वाद या संदेश' : 'Your Blessing or Note'}
              </label>
              <span className="text-xs text-[#6E6A61]">
                {message.length}/500
              </span>
            </div>
            <textarea
              id="wish-message"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={500}
              placeholder={
                isHi
                  ? 'आप दोनों का जीवन प्रेम, खुशियाँ और समृद्धि से भरा रहे...'
                  : 'Wishing you a lifetime of love, laughter, and togetherness...'
              }
              required
              className="mt-1.5 w-full border border-[#E3DAC2] bg-[#FDFBF4] px-4 py-3 text-sm text-[#3D3A34] placeholder:text-[#6E6A61]/60"
            />
          </div>

          {errorMsg ? (
            <p
              role="alert"
              className="border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm text-rose-900"
            >
              {errorMsg}
            </p>
          ) : null}

          {submittedNote ? (
            <div
              role="status"
              className="border border-emerald-300 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-950"
            >
              {isHi
                ? 'धन्यवाद! आपकी शुभकामना प्राप्त हो गई है और शीघ्र ही दीवार पर प्रदर्शित होगी।'
                : 'Thank you! Your blessing has been submitted and is awaiting host moderation before appearing on the wall.'}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 border border-[#183D32] bg-[#183D32] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FDFBF4] transition hover:bg-[#0E221C] disabled:opacity-70 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D4BA7A]" />
                {isHi ? 'भेजा जा रहा है...' : 'Sending...'}
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5 text-[#D4BA7A]" />
                {isHi ? 'शुभकामना भेजें' : 'Post Blessing'}
              </>
            )}
          </button>
        </form>

        <div className="mt-8 border-t border-[#E6DEC8] pt-6 space-y-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#927741]">
            {isHi
              ? `प्रियजनों की शुभकामनाएँ (${initialWishes.length})`
              : `Blessings from Loved Ones (${initialWishes.length})`}
          </p>

          {initialWishes.length === 0 ? (
            <p className="border border-dashed border-[#E3DAC2] bg-[#FDFBF4]/70 px-4 py-6 text-center text-sm text-[#6E6A61]">
              {isHi
                ? 'नवदंपति के लिए पहली शुभकामना लिखें।'
                : 'Be the first to share a blessing for the couple.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {initialWishes.map((wish) => (
                <blockquote
                  key={wish.id}
                  className="flex flex-col justify-between border border-[#E6DEC8] bg-[#FDFBF4] p-4"
                >
                  <p className="text-sm leading-relaxed text-[#3D3A34]">
                    &ldquo;{wish.message}&rdquo;
                  </p>
                  <footer className="mt-3 flex items-center justify-between gap-2 border-t border-[#EFE8D6] pt-2 text-xs">
                    <span className="font-semibold text-[#183D32]">
                      &mdash; {wish.guest_name}
                    </span>
                    {wish.created_at ? (
                      <span className="text-[#6E6A61]">
                        {formatWishDate(wish.created_at)}
                      </span>
                    ) : null}
                  </footer>
                </blockquote>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
