'use client';

import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import type {
  PublicGuestInvite,
  WeddingEvent,
  WeddingSettings,
} from '@/types/wedding';

interface DownloadInviteCardProps {
  guest: PublicGuestInvite;
  events: WeddingEvent[];
  settings: WeddingSettings;
}

function formatDateReadable(dateStr: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dateStr || '').trim());
  if (!m) return dateStr;
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return dt.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export default function DownloadInviteCard({
  guest,
  events,
  settings,
}: DownloadInviteCardProps) {
  const { isHi } = useLanguage();
  const [generating, setGenerating] = useState(false);

  async function handleDownloadPng() {
    setGenerating(true);
    try {
      const width = 1080;
      const baseHeight = 1220;
      const extraPerEvent = 110;
      const height = Math.max(1380, baseHeight + events.length * extraPerEvent);

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Deep emerald velvet background
      const bg = ctx.createRadialGradient(
        width / 2,
        280,
        40,
        width / 2,
        height / 2,
        height * 0.85
      );
      bg.addColorStop(0, '#1B4538');
      bg.addColorStop(0.55, '#112E24');
      bg.addColorStop(1, '#0A1E18');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Thin antique champagne gold perimeter borders
      ctx.strokeStyle = '#D4BA7A';
      ctx.lineWidth = 3;
      ctx.strokeRect(42, 42, width - 84, height - 84);
      ctx.strokeStyle = 'rgba(212, 186, 122, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(58, 58, width - 116, height - 116);

      ctx.textAlign = 'center';

      ctx.fillStyle = '#CBB57C';
      ctx.font = '600 22px sans-serif';
      ctx.fillText('✦   SHUBH VIVAH  ·  शुभ विवाह   ✦', width / 2, 155);

      ctx.fillStyle = 'rgba(230, 226, 213, 0.8)';
      ctx.font = '400 20px sans-serif';
      ctx.fillText('TOGETHER WITH THEIR FAMILIES', width / 2, 218);

      // Couple Names
      ctx.fillStyle = '#EFE4BE';
      ctx.font = 'italic 76px Georgia, serif';
      ctx.fillText(settings.couple_names, width / 2, 325, width - 160);

      // Hairline divider
      ctx.strokeStyle = 'rgba(212, 186, 122, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(width / 2 - 160, 375);
      ctx.lineTo(width / 2 + 160, 375);
      ctx.stroke();

      // Date & City
      ctx.fillStyle = '#E6E2D5';
      ctx.font = '500 26px sans-serif';
      const dateLine = [
        formatDateReadable(settings.wedding_date),
        settings.venue_city,
      ]
        .filter(Boolean)
        .join('  ·  ');
      ctx.fillText(dateLine.toUpperCase(), width / 2, 435, width - 160);

      // Personalized Guest Box
      ctx.fillStyle = 'rgba(11, 34, 27, 0.55)';
      ctx.fillRect(140, 490, width - 280, 175);
      ctx.strokeStyle = 'rgba(212, 186, 122, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(140, 490, width - 280, 175);

      ctx.fillStyle = '#CBB57C';
      ctx.font = '600 18px sans-serif';
      ctx.fillText('CORDIALLY INVITING', width / 2, 542);

      ctx.fillStyle = '#FDFBF4';
      ctx.font = '500 44px Georgia, serif';
      ctx.fillText(guest.guest_name, width / 2, 605, width - 320);

      ctx.fillStyle = 'rgba(230, 226, 213, 0.8)';
      ctx.font = '400 20px sans-serif';
      ctx.fillText(
        `Invited Party: Up to ${guest.max_pax} ${guest.max_pax === 1 ? 'Guest' : 'Guests'}`,
        width / 2,
        645
      );

      // Allowed Ceremonies List
      let y = 740;
      ctx.fillStyle = '#D4BA7A';
      ctx.font = '600 22px sans-serif';
      ctx.fillText('THE CELEBRATIONS', width / 2, y);
      y += 45;

      if (events.length === 0) {
        ctx.fillStyle = '#E6E2D5';
        ctx.font = '400 24px sans-serif';
        ctx.fillText('Celebration schedule coming soon', width / 2, y + 30);
      } else {
        for (const ev of events) {
          ctx.fillStyle = 'rgba(11, 34, 27, 0.45)';
          ctx.fillRect(140, y, width - 280, 92);
          ctx.strokeStyle = 'rgba(212, 186, 122, 0.35)';
          ctx.lineWidth = 1.25;
          ctx.strokeRect(140, y, width - 280, 92);

          ctx.fillStyle = '#EFE4BE';
          ctx.font = '500 28px Georgia, serif';
          ctx.fillText(ev.name, width / 2, y + 38, width - 320);

          ctx.fillStyle = '#E6E2D5';
          ctx.font = '400 19px sans-serif';
          ctx.fillText(
            `${formatDateReadable(ev.date)}  ·  ${ev.time}  ·  ${ev.venue_name}`,
            width / 2,
            y + 72,
            width - 320
          );
          y += 110;
        }
      }

      ctx.fillStyle = 'rgba(203, 181, 124, 0.8)';
      ctx.font = 'italic 22px Georgia, serif';
      ctx.fillText(
        'With love & blessings — we look forward to celebrating with you',
        width / 2,
        height - 105
      );

      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `wedding-invite-${guest.invite_code}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col sm:flex-row items-center justify-between gap-4 border-t border-[#D4BA7A]/35 pt-8 text-center sm:text-left">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#927741]">
          {isHi ? 'व्यक्तिगत निमंत्रण कार्ड' : 'Personal Keepsake'}
        </p>
        <p className="mt-1 text-sm text-[#3D3A34]">
          {isHi
            ? 'अपने नाम और समारोहों के साथ सुंदर निमंत्रण कार्ड (PNG) सेव करें।'
            : 'Save a personalized emerald & gold invitation card with your ceremonies.'}
        </p>
      </div>

      <button
        type="button"
        onClick={handleDownloadPng}
        disabled={generating}
        className="inline-flex w-full sm:w-auto shrink-0 items-center justify-center gap-2 border border-[#183D32] bg-[#183D32] px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FDFBF4] transition hover:bg-[#0E221C] disabled:opacity-65 cursor-pointer"
      >
        {generating ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D4BA7A]" />
            <span>{isHi ? 'कार्ड बन रहा है...' : 'Generating...'}</span>
          </>
        ) : (
          <>
            <Download className="h-3.5 w-3.5 text-[#D4BA7A]" />
            <span>{isHi ? 'कार्ड डाउनलोड करें' : 'Download Card (PNG)'}</span>
          </>
        )}
      </button>
    </div>
  );
}
