'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { Check, Copy, IndianRupee, QrCode, Smartphone } from 'lucide-react';
import QRCode from 'qrcode';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { HeritageSectionHeader } from './InvitePageChrome';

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
  const { isHi } = useLanguage();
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
        dark: '#0E221C',
        light: '#FDFBF4',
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
      // Ignore if clipboard unavailable
    }
  }

  return (
    <div aria-labelledby="shagun-qr-heading" className="space-y-8">
      <div id="shagun-qr-heading">
        <HeritageSectionHeader
          eyebrowEn="Digital Lifafa · Shagun"
          eyebrowHi="डिजिटल लिफाफा · शगुन"
          titleEn="Your presence is our present"
          titleHi="आशीर्वाद एवं शगुन"
          subtitleEn={
            shagunNote?.trim() ||
            `Your presence and blessings are the greatest gift for ${coupleNames}. If you wish to send a digital Shagun, scan the UPI QR below.`
          }
          subtitleHi={
            shagunNote?.trim() ||
            `${coupleNames} के लिए आपकी उपस्थिति और आशीर्वाद ही सबसे बड़ा उपहार है। यदि आप डिजिटल शगुन भेजना चाहते हैं, तो नीचे दिया गया QR स्कैन करें।`
          }
        />
      </div>

      <div className="heritage-frame p-6 sm:p-9">
        <div className="flex flex-col items-center gap-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full min-w-0 flex-1 space-y-5 text-center sm:text-left">
            <div className="space-y-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#927741]">
                {isHi
                  ? 'वैकल्पिक राशि चुनें (QR लाइव अपडेट होगा)'
                  : 'Optional Amount (updates QR live)'}
              </p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedAmount('')}
                  className={`border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                    selectedAmount === ''
                      ? 'border-[#183D32] bg-[#183D32] text-[#FDFBF4]'
                      : 'border-[#E3DAC2] bg-[#FDFBF4] text-[#3D3A34] hover:border-[#927741]'
                  }`}
                >
                  {isHi ? 'कोई भी' : 'Any'}
                </button>
                {PRESET_AMOUNTS.map((amt) => {
                  const isSelected = selectedAmount === String(amt);
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setSelectedAmount(String(amt))}
                      className={`border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                        isSelected
                          ? 'border-[#183D32] bg-[#183D32] text-[#FDFBF4]'
                          : 'border-[#E3DAC2] bg-[#FDFBF4] text-[#3D3A34] hover:border-[#927741]'
                      }`}
                    >
                      ₹{amt.toLocaleString('en-IN')}
                    </button>
                  );
                })}
                <div className="relative">
                  <IndianRupee className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-[#927741]" />
                  <input
                    type="number"
                    min={1}
                    inputMode="numeric"
                    value={selectedAmount}
                    onChange={(e) => setSelectedAmount(e.target.value)}
                    placeholder="Custom"
                    aria-label="Custom Shagun amount in INR"
                    className="w-24 border border-[#E3DAC2] bg-white pl-6 pr-2 py-1.5 text-xs text-[#3D3A34]"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-1">
              <a
                href={upiUri}
                className="inline-flex items-center justify-center gap-2 border border-[#183D32] bg-[#183D32] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#FDFBF4] transition hover:bg-[#0E221C]"
              >
                <Smartphone className="h-3.5 w-3.5 text-[#D4BA7A]" />
                {isHi ? 'UPI ऐप से भेजें' : 'Pay via UPI App'}
              </a>

              <button
                type="button"
                onClick={handleCopyUpi}
                className="inline-flex items-center justify-center gap-1.5 border border-[#D4BA7A] bg-[#FDFBF4] px-3.5 py-2.5 text-xs font-medium text-[#183D32] transition hover:border-[#927741] cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-700" />
                    <span className="text-emerald-800">
                      {isHi ? 'कॉपी हो गया' : 'UPI ID Copied'}
                    </span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[#927741]" />
                    <span className="font-mono break-all">{cleanUpi}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-center border border-[#E3DAC2] bg-[#FDFBF4] p-4">
            {qrDataUrl ? (
              <Image
                src={qrDataUrl}
                alt={`UPI QR code to send Shagun to ${displayPayee}`}
                width={164}
                height={164}
                unoptimized
              />
            ) : (
              <div className="flex h-[164px] w-[164px] items-center justify-center border border-dashed border-[#D4BA7A] text-[#927741]/50">
                <QrCode className="h-9 w-9" />
              </div>
            )}
            <span className="mt-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#183D32]">
              {isHi
                ? 'GPay / PhonePe / Paytm'
                : 'Scan with GPay / PhonePe / Paytm'}
            </span>
            <span className="mt-0.5 text-[11px] text-[#6E6A61]">
              {displayPayee}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
