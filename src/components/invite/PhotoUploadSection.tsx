'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Camera, ExternalLink, QrCode } from 'lucide-react';
import QRCode from 'qrcode';
import { sanitizeHttpUrl } from '@/lib/domain/invite';

interface PhotoUploadSectionProps {
  photoUploadUrl: string;
  coupleNames: string;
}

export default function PhotoUploadSection({
  photoUploadUrl,
  coupleNames,
}: PhotoUploadSectionProps) {
  const safeUrl = sanitizeHttpUrl(photoUploadUrl);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    if (!safeUrl) {
      setQrDataUrl('');
      return;
    }

    QRCode.toDataURL(safeUrl, {
      width: 180,
      margin: 2,
      color: {
        dark: '#4A0810',
        light: '#FDF8F0',
      },
    })
      .then((dataUrl) => {
        if (active) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [safeUrl]);

  return (
    <section
      aria-labelledby="photo-upload-heading"
      className="royal-card rounded-2xl p-5 sm:p-7"
    >
      <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-3 text-center sm:text-left">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/45 bg-[#FDF8F0] px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#800020]">
            <Camera className="h-3.5 w-3.5 text-[#B8860B]" />
            <span>Candid Moments</span>
          </div>

          <h2
            id="photo-upload-heading"
            className="font-display text-2xl font-bold text-[#4A0810]"
          >
            Share Your Wedding Photos
          </h2>

          <p className="max-w-md text-sm leading-relaxed text-[#2B1810]/80">
            Capture the smiles, dance moves, and candid moments of{' '}
            <span className="font-semibold text-[#4A0810]">{coupleNames}</span>
            &apos;s celebration. Upload directly to our shared album — no login
            required.
          </p>

          {safeUrl ? (
            <div className="pt-1">
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6B0F1A] px-5 py-3 text-sm font-semibold text-[#FDF8F0] shadow-sm transition hover:bg-[#4A0810]"
              >
                <Camera className="h-4 w-4 text-[#D4AF37]" />
                Upload Candid Photos &amp; Videos
                <ExternalLink className="h-3.5 w-3.5 opacity-80" />
              </a>
            </div>
          ) : (
            <p className="rounded-xl border border-[#D4AF37]/35 bg-[#FDF8F0] px-4 py-2.5 text-sm text-[#6B0F1A]">
              Shared photo album link will be updated soon by the hosts.
            </p>
          )}
        </div>

        {safeUrl ? (
          <div className="flex shrink-0 flex-col items-center rounded-2xl border border-[#D4AF37]/45 bg-[#FDF8F0] p-3.5">
            {qrDataUrl ? (
              <Image
                src={qrDataUrl}
                alt={`QR code to upload photos for ${coupleNames}`}
                width={152}
                height={152}
                unoptimized
                className="rounded-lg"
              />
            ) : (
              <div className="flex h-[152px] w-[152px] items-center justify-center rounded-lg border border-dashed border-[#D4AF37]/60 text-[#6B0F1A]/60">
                <QrCode className="h-10 w-10" />
              </div>
            )}
            <span className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-[#6B0F1A]">
              Scan to Upload
            </span>
          </div>
        ) : null}
      </div>
    </section>
  );
}
