'use client';

import { useState } from 'react';
import Image from 'next/image';

import { isImgBBDirectImageUrl } from '@/constants/images';

import { PackageImagePlaceholder } from './PackageCard';
import type { PackageGalleryImage } from './package-detail.types';

interface PackageGalleryProps {
  images: PackageGalleryImage[];
  name: string;
}

function isRenderable(image: PackageGalleryImage | undefined): image is PackageGalleryImage & { url: string } {
  return Boolean(image?.url && isImgBBDirectImageUrl(image.url));
}

export function PackageGallery({ images, name }: PackageGalleryProps) {
  const gallery: PackageGalleryImage[] =
    images.length > 0 ? images : [{ url: null, alt: null }];
  const [selected, setSelected] = useState(0);
  const activeIndex = Math.min(selected, gallery.length - 1);
  const current = gallery[activeIndex];
  const showThumbs = gallery.length > 1;

  return (
    <div className="min-w-0">
      <div className="group relative isolate aspect-[4/3] w-full max-w-full overflow-hidden rounded-3xl border border-[#E8D8C6] bg-[#F3E9DC] shadow-sm sm:aspect-[16/11]">
        {isRenderable(current) ? (
          <Image
            src={current.url}
            alt={current.alt || `${name} catering presentation`}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <PackageImagePlaceholder label={name} />
        )}

        {current?.alt ? (
          <p className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#493B38]/70 to-transparent px-4 pb-3 pt-10 text-xs font-medium text-[#FFFFFF] opacity-0 transition-opacity duration-300 group-hover:opacity-100 sm:text-sm">
            {current.alt}
          </p>
        ) : null}
      </div>

      {showThumbs ? (
        <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-5">
          {gallery.map((image, index) => {
            const isActive = index === activeIndex;

            return (
              <button
                key={`${image.url ?? 'placeholder'}-${index}`}
                type="button"
                onClick={() => setSelected(index)}
                aria-label={`View image ${index + 1} of ${gallery.length}`}
                aria-pressed={isActive}
                className={`relative aspect-square w-full max-w-full overflow-hidden rounded-xl border bg-[#F3E9DC] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3E9DC] ${
                  isActive
                    ? 'border-[#A65D6A] ring-2 ring-[#D9B9B0]'
                    : 'border-[#E8D8C6] hover:border-[#D9B9B0] hover:opacity-90'
                }`}
              >
                {isRenderable(image) ? (
                  <Image
                    src={image.url}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 25vw, 120px"
                    className="object-cover"
                  />
                ) : (
                  <span className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#F3E9DC] to-[#E8D8C6] text-[10px] font-medium text-[#493B38]/60">
                    {index + 1}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
