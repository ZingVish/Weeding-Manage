'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { sanitizeHttpUrl } from '@/lib/domain/invite';
import type { GalleryPhoto, StoryMilestone } from '@/types/wedding';
import { HeritageSectionHeader } from './InvitePageChrome';

interface StoryAndGalleryProps {
  story?: StoryMilestone[];
  photos?: GalleryPhoto[];
}

export default function StoryAndGallery({
  story,
  photos,
}: StoryAndGalleryProps) {
  const [lightbox, setLightbox] = useState<GalleryPhoto | null>(null);

  const milestones = Array.isArray(story)
    ? story.filter((item) => item?.title?.trim())
    : [];
  const validPhotos: GalleryPhoto[] = Array.isArray(photos)
    ? photos
        .map((p) => ({
          url: sanitizeHttpUrl(p?.url || '') || '',
          caption: (p?.caption || '').trim(),
        }))
        .filter((p) => Boolean(p.url))
    : [];

  if (milestones.length === 0 && validPhotos.length === 0) {
    return null;
  }

  return (
    <div className="space-y-16">
      {milestones.length > 0 && (
        <div className="space-y-8">
          <HeritageSectionHeader
            eyebrowEn="A Union Of Two Hearts"
            eyebrowHi="हमारी कहानी"
            titleEn="Our Story"
            titleHi="हमारी प्रेम कहानी"
          />

          <div className="heritage-frame p-6 sm:p-10">
            <ol className="relative border-l border-[#D4BA7A]/60 ml-3 space-y-6 pl-6">
              {milestones.map((item, idx) => (
                <li key={`${item.title}-${idx}`} className="relative">
                  <span className="absolute -left-[29px] top-1.5 h-2.5 w-2.5 rotate-45 bg-[#927741]" />
                  {item.year ? (
                    <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#927741]">
                      {item.year}
                    </span>
                  ) : null}
                  <h3 className="mt-1 font-display text-xl font-medium text-[#183D32]">
                    {item.title}
                  </h3>
                  {item.description ? (
                    <p className="mt-1 text-sm leading-relaxed text-[#6E6A61]">
                      {item.description}
                    </p>
                  ) : null}
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {validPhotos.length > 0 && (
        <div className="space-y-8">
          <HeritageSectionHeader
            eyebrowEn="Pre-Wedding Moments"
            eyebrowHi="यादगार पल"
            titleEn="Photo Gallery"
            titleHi="फोटो गैलरी"
          />

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
            {validPhotos.map((photo, idx) => (
              <button
                key={`${photo.url}-${idx}`}
                type="button"
                onClick={() => setLightbox(photo)}
                className="group relative aspect-square overflow-hidden border border-[#E3DAC2] bg-white p-1.5 cursor-pointer"
              >
                <div className="relative h-full w-full overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.url}
                    alt={photo.caption || `Wedding gallery photo ${idx + 1}`}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  {photo.caption ? (
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B221B]/80 via-[#0B221B]/35 to-transparent px-2.5 py-2 text-left text-[11px] text-[#FDFBF4] line-clamp-1">
                      {photo.caption}
                    </span>
                  ) : null}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B221B]/90 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl w-full overflow-hidden border border-[#D4BA7A]/45 bg-[#0B221B]"
          >
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label="Close photo preview"
              className="absolute right-3 top-3 z-10 border border-[#D4BA7A]/40 bg-[#0B221B]/80 p-2 text-[#EFE4BE] hover:bg-[#183D32] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightbox.url}
              alt={lightbox.caption || 'Wedding gallery preview'}
              className="max-h-[75vh] w-full object-contain bg-black"
            />
            {lightbox.caption ? (
              <p className="px-4 py-3 text-center text-xs uppercase tracking-[0.16em] text-[#EFE4BE]">
                {lightbox.caption}
              </p>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
