'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Camera, ExternalLink, QrCode } from 'lucide-react';
import QRCode from 'qrcode';
import { sanitizeHttpUrl } from '@/lib/domain/invite';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface PhotoUploadSectionProps {
  photoUploadUrl: string;
  coupleNames: string;
}

export default function PhotoUploadSection({
  photoUploadUrl,
  coupleNames,
}: PhotoUploadSectionProps) {
  const { isHi } = useLanguage();
  const safeUrl = sanitizeHttpUrl(photoUploadUrl);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    if (!safeUrl) {
      setQrDataUrl('');
      return;
    }

    QRCode.toDataURL(safeUrl, {
      width: 170,
      margin: 2,
      color: {
        dark: '#0E221C',
        light: '#FDFBF4',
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

  if (!safeUrl) {
    return null;
  }

  return (
    <div
      aria-labelledby="photo-upload-heading"
      className="heritage-frame p-6 sm:p-9"
    >
      <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-3 text-center sm:text-left">
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#927741]">
            {isHi ? 'यादगार पल' : 'Candid Moments'}
          </p>

          <h3
            id="photo-upload-heading"
            className="font-display text-2xl sm:text-3xl font-medium text-[#183D32]"
          >
            {isHi ? 'शादी की तस्वीरें साझा करें' : 'Share Your Wedding Photos'}
          </h3>

          <p className="max-w-md text-sm leading-relaxed text-[#6E6A61]">
            {isHi ? (
              <>
                <span className="font-semibold text-[#183D32]">{coupleNames}</span>{' '}
                के शुभ समारोह की यादगार तस्वीरें और वीडियो हमारे साझा एल्बम में बिना लॉगिन के अपलोड करें।
              </>
            ) : (
              <>
                Capture the smiles and candid moments of{' '}
                <span className="font-semibold text-[#183D32]">{coupleNames}</span>
                &apos;s celebration. Upload directly to our shared album — no
                login required.
              </>
            )}
          </p>

          <div className="pt-1">
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 border border-[#183D32] bg-[#183D32] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#FDFBF4] transition hover:bg-[#0E221C]"
            >
              <Camera className="h-3.5 w-3.5 text-[#D4BA7A]" />
              {isHi
                ? 'फोटो और वीडियो अपलोड करें'
                : 'Upload Photos & Videos'}
              <ExternalLink className="h-3 w-3 opacity-80" />
            </a>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-center border border-[#E3DAC2] bg-[#FDFBF4] p-3.5">
          {qrDataUrl ? (
            <Image
              src={qrDataUrl}
              alt={`QR code to upload photos for ${coupleNames}`}
              width={148}
              height={148}
              unoptimized
            />
          ) : (
            <div className="flex h-[148px] w-[148px] items-center justify-center border border-dashed border-[#D4BA7A] text-[#927741]/50">
              <QrCode className="h-9 w-9" />
            </div>
          )}
          <span className="mt-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#183D32]">
            {isHi ? 'अपलोड करने के लिए स्कैन करें' : 'Scan to Upload'}
          </span>
        </div>
      </div>
    </div>
  );
}
