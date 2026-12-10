"use client";

import { ChevronLeft, ChevronRight, Image as ImageIcon } from "lucide-react";
import { useState } from "react";
import type { CostumeImage } from "@/features/costumes/data";
import AdjustedImage from "@/components/shared/AdjustedImage";
import type { ImageAdjustment } from "@/lib/images/adjustment-types";

type GalleryImage = Pick<
  CostumeImage,
  "id" | "image_url" | "alt_text" | "image_adjustments"
>;

export default function CostumeGallery({
  images,
  fallbackImage,
  fallbackAdjustments,
  costumeName,
}: {
  images: GalleryImage[];
  fallbackImage: string | null;
  fallbackAdjustments: ImageAdjustment | null;
  costumeName: string;
}) {
  const allImages = [
    ...(fallbackImage && !images.some((image) => image.image_url === fallbackImage)
      ? [{
          id: "cover",
          image_url: fallbackImage,
          alt_text: costumeName,
          image_adjustments: fallbackAdjustments,
        }]
      : []),
    ...images,
  ];
  const [activeIndex, setActiveIndex] = useState(0);
  const currentImage = allImages[activeIndex];

  if (!currentImage) {
    return (
      <div className="costume-gallery__placeholder">
        <ImageIcon aria-hidden="true" size={58} strokeWidth={1} />
        <span>Costume photographs will be added soon</span>
      </div>
    );
  }

  function move(direction: -1 | 1) {
    setActiveIndex((current) =>
      (current + direction + allImages.length) % allImages.length,
    );
  }

  return (
    <div className="costume-gallery">
      <div className="costume-gallery__main">
        {allImages.length > 1 && (
          <button
            aria-label="Previous costume photograph"
            className="costume-gallery__arrow costume-gallery__arrow--left"
            onClick={() => move(-1)}
            type="button"
          >
            <ChevronLeft aria-hidden="true" size={20} />
          </button>
        )}
        <AdjustedImage
          adjustments={currentImage.image_adjustments}
          alt={currentImage.alt_text || costumeName}
          src={currentImage.image_url}
        />
        {allImages.length > 1 && (
          <button
            aria-label="Next costume photograph"
            className="costume-gallery__arrow costume-gallery__arrow--right"
            onClick={() => move(1)}
            type="button"
          >
            <ChevronRight aria-hidden="true" size={20} />
          </button>
        )}
      </div>
      {allImages.length > 1 && (
        <div aria-label="Costume photographs" className="costume-gallery__thumbs">
          {allImages.map((image, index) => (
            <button
              aria-current={index === activeIndex}
              aria-label={`Show photograph ${index + 1}`}
              className={
                index === activeIndex
                  ? "costume-gallery__thumb costume-gallery__thumb--active"
                  : "costume-gallery__thumb"
              }
              key={image.id}
              onClick={() => setActiveIndex(index)}
              type="button"
            >
              <AdjustedImage
                adjustments={image.image_adjustments}
                alt=""
                src={image.image_url}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
