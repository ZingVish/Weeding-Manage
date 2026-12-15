'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import {
  Check,
  Copy,
  Gift,
  IndianRupee,
  QrCode,
  Smartphone,
} from 'lucide-react';
import QRCode from 'qrcode';

interface ShagunQrSectionProps {
  upiId?: string;
  payeeName?: string;
  coupleNames: string;
  guestName: string;
  shagunNote?: string;
}

const PRESET_AMOUNTS = [501, 1100, 2100, 5100];

export default function ShagunQrSection({
  upiId,
  payeeName,
  coupleNames,
  guestName,
  shagunNote,
}: ShagunQrSectionProps) {
  const cleanUpi = (upiId || '').trim();
  const [selectedAmount, setSelectedAmount] = useState<string>('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const displayPayee = (payeeName || '').trim() || coupleNames;

  const upiUri = useMemo(() => {
    if (!cleanUpi) return '';
    const params = new URLSearchParams({
      pa: cleanUpi,
      pn: displayPayee,
      cu: 'INR',
      tn: `Wedding Shagun from ${guestName}`.slice(0, 60),
    });
    const numericAmount = Number(selectedAmount);
    if (Number.isFinite(numericAmount) && numericAmount > 0) {
      params.set('am', String(Math.round(numericAmount)));
    }
    return `upi://pay?${params.toString()}`;
  }, [cleanUpi, displayPayee, guestName, selectedAmount]);

  useEffect(() => {
    let active = true;
    if (!upiUri) {
      setQrDataUrl('');
      return;
    }

    QRCode.toDataURL(upiUri, {
      width: 210,
      margin: 2,
      color: {
        dark: '#3D070E',
        light: '#FAF5EC',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [upiUri]);

  if (!cleanUpi) {
    return null;
  }

  async function handleCopyUpi() {
    try {
      await navigator.clipboard.writeText(cleanUpi);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard unavailable
    }
  }

  return (
    <section
      aria-labelledby="shagun-qr-heading"
      className="royal-card royal-card-hover relative w-full overflow-hidden rounded-2xl sm:rounded-3xl p-4 sm:p-7"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1 royal-gold-shimmer" />

      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full min-w-0 space-y-3.5 text-center sm:text-left flex-1">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#C9A227]/45 bg-[#FAF5EC] px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#800020]">
            <Gift className="h-3.5 w-3.5 text-[#9E7B16]" />
            <span>Digital Lifafa · Shagun</span>
          </div>

          <h2
            id="shagun-qr-heading"
            className="font-display text-2xl sm:text-3xl font-semibold text-[#3D070E]"
          >
            Send Blessings &amp; Shagun
          </h2>

          <p className="max-w-md text-sm leading-relaxed text-[#23140E]/75">
            {shagunNote?.trim() ||
              `Your presence and blessings are the greatest gift for ${coupleNames}. If you wish to send a digital Shagun (Lifafa), scan the UPI QR code or tap below.`}
          </p>

          {/* Optional Quick Shagun Amount Selector */}
          <div className="space-y-2 pt-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5A0B15]/80">
              Optional Amount (updates QR live)
            </p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedAmount('')}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold border transition cursor-pointer ${
                  selectedAmount === ''
                    ? 'bg-[#5A0B15] text-[#FAF5EC] border-[#5A0B15]'
                    : 'bg-[#FAF5EC] text-[#5A0B15] border-[#C9A227]/40 hover:border-[#C9A227]'
                }`}
              >
                Any
              </button>
              {PRESET_AMOUNTS.map((amt) => {
                const isSelected = selectedAmount === String(amt);
                return (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setSelectedAmount(String(amt))}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold border transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#5A0B15] text-[#FAF5EC] border-[#5A0B15]'
                        : 'bg-[#FAF5EC] text-[#5A0B15] border-[#C9A227]/40 hover:border-[#C9A227]'
                    }`}
                  >
                    ₹{amt.toLocaleString('en-IN')}
                  </button>
                );
              })}
              <div className="relative">
                <IndianRupee className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-[#9E7B16]" />
                <input
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={selectedAmount}
                  onChange={(e) => setSelectedAmount(e.target.value)}
                  placeholder="Custom"
                  aria-label="Custom Shagun amount in INR"
                  className="w-24 rounded-full border border-[#C9A227]/45 bg-white pl-6 pr-2.5 py-1.5 text-xs font-medium text-[#23140E]"
                />
              </div>
            </div>
          </div>

          {/* UPI ID + Action Buttons */}
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-1.5">
            <a
              href={upiUri}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5A0B15] to-[#7D1220] px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#FAF5EC] shadow-md shadow-[#6B0F1A]/20 transition hover:brightness-110"
            >
              <Smartphone className="h-4 w-4 text-[#E6C667]" />
              Pay via UPI App
            </a>

            <button
              type="button"
              onClick={handleCopyUpi}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#C9A227]/50 bg-[#FAF5EC] px-3.5 py-2.5 text-xs font-semibold text-[#5A0B15] transition hover:bg-[#F1E6D2] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                  <span className="text-emerald-800">UPI ID Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#9E7B16]" />
                  <span className="font-mono break-all">{cleanUpi}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Dynamic UPI QR Box */}
        <div className="flex shrink-0 flex-col items-center rounded-2xl border border-[#C9A227]/45 bg-[#FAF5EC] p-4 shadow-inner">
          {qrDataUrl ? (
            <Image
              src={qrDataUrl}
              alt={`UPI QR code to send Shagun to ${displayPayee}`}
              width={168}
              height={168}
              unoptimized
              className="rounded-xl"
            />
          ) : (
            <div className="flex h-[168px] w-[168px] items-center justify-center rounded-xl border border-dashed border-[#C9A227]/60 text-[#6B0F1A]/50">
              <QrCode className="h-10 w-10" />
            </div>
          )}
          <span className="mt-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5A0B15]">
            Scan with GPay / PhonePe / Paytm
          </span>
          <span className="mt-0.5 text-[11px] text-[#23140E]/60">
            {displayPayee}
          </span>
        </div>
      </div>
    </section>
  );
}
