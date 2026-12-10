"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef } from "react";
import type { ServiceImage } from "@/features/services/data";
import AdjustedImage from "@/components/shared/AdjustedImage";

export default function ServiceImageGallery({
  images,
  serviceName,
}: {
  images: ServiceImage[];
  serviceName: string;
}) {
  const track = useRef<HTMLDivElement>(null);

  function scroll(direction: -1 | 1) {
    track.current?.scrollBy({
      left: direction * track.current.clientWidth * 0.8,
      behavior: "smooth",
    });
  }

  return (
    <div className="class-gallery">
      <button
        aria-label="Previous class images"
        className="class-gallery__control"
        onClick={() => scroll(-1)}
        type="button"
      >
        <ChevronLeft aria-hidden="true" size={20} />
      </button>
      <div className="class-gallery__track" ref={track}>
        {images.map((image) => (
          <AdjustedImage
            adjustments={image.image_adjustments}
            alt={image.alt_text || serviceName}
            key={image.id}
            loading="lazy"
            src={image.image_url}
          />
        ))}
      </div>
      <button
        aria-label="Next class images"
        className="class-gallery__control"
        onClick={() => scroll(1)}
        type="button"
      >
        <ChevronRight aria-hidden="true" size={20} />
      </button>
    </div>
  );
}
