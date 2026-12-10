"use client";

import { ArrowLeft, ArrowRight, Images } from "lucide-react";
import { useEffect, useState } from "react";
import type { WeddingHighlight } from "@/features/wedding/data";
import AdjustedImage from "@/components/shared/AdjustedImage";

export default function WeddingHighlightsCarousel({
  highlights,
}: {
  highlights: WeddingHighlight[];
}) {
  const [visibleCount, setVisibleCount] = useState(5);
  const [start, setStart] = useState(0);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 650px)");
    const updateVisibleCount = () => setVisibleCount(query.matches ? 2 : 5);
    updateVisibleCount();
    query.addEventListener("change", updateVisibleCount);
    return () => query.removeEventListener("change", updateVisibleCount);
  }, []);

  useEffect(() => {
    const itemCount = Math.min(visibleCount, highlights.length);
    const pageCount = Math.max(1, highlights.length - itemCount + 1);
    setStart((current) => current % pageCount);
  }, [highlights.length, visibleCount]);

  if (!highlights.length) {
    return (
      <div className="wedding-carousel wedding-carousel--placeholders">
        <button
          aria-label="Previous wedding highlights"
          className="wedding-carousel__arrow"
          disabled
          type="button"
        >
          <ArrowLeft aria-hidden="true" size={18} />
        </button>
        <div className="wedding-carousel__track">
          {["Wedding entrance", "Wedding couple", "Wedding stage", "Wedding feast", "Reception"].map(
            (label) => (
              <figure className="wedding-carousel__item" key={label}>
                <div className="wedding-placeholder">
                  <Images aria-hidden="true" size={28} />
                  <span>{label}</span>
                </div>
              </figure>
            ),
          )}
        </div>
        <button
          aria-label="Next wedding highlights"
          className="wedding-carousel__arrow"
          disabled
          type="button"
        >
          <ArrowRight aria-hidden="true" size={18} />
        </button>
        <p className="wedding-empty">
          Admin can add the wedding photographs shown in this carousel.
        </p>
      </div>
    );
  }

  const itemCount = Math.min(visibleCount, highlights.length);
  const visible = Array.from({ length: itemCount }, (_, index) => {
    return highlights[(start + index) % highlights.length];
  });
  const pageCount = Math.max(1, highlights.length - itemCount + 1);

  return (
    <div aria-label="Wedding highlights carousel" className="wedding-carousel">
      <button
        aria-label="Previous wedding highlights"
        className="wedding-carousel__arrow"
        disabled={highlights.length <= itemCount}
        onClick={() =>
          setStart((current) => (current - 1 + pageCount) % pageCount)
        }
        type="button"
      >
        <ArrowLeft aria-hidden="true" size={18} />
      </button>
      <div className="wedding-carousel__track">
        {visible.map((highlight) => (
          <figure className="wedding-carousel__item" key={highlight.id}>
            <AdjustedImage
              adjustments={highlight.image_adjustments}
              alt={highlight.alt_text || highlight.caption || "Wedding highlight"}
              loading="lazy"
              src={highlight.image_url}
            />
            {highlight.caption && (
              <figcaption>{highlight.caption}</figcaption>
            )}
          </figure>
        ))}
      </div>
      <button
        aria-label="Next wedding highlights"
        className="wedding-carousel__arrow"
        disabled={highlights.length <= itemCount}
        onClick={() => setStart((current) => (current + 1) % pageCount)}
        type="button"
      >
        <ArrowRight aria-hidden="true" size={18} />
      </button>
      <div aria-label="Carousel position" className="wedding-carousel__dots">
        {Array.from({ length: pageCount }, (_, index) => (
          <button
            aria-current={start === index ? "true" : undefined}
            aria-label={`Show wedding highlight group ${index + 1}`}
            className={start === index ? "is-active" : ""}
            key={index}
            onClick={() => setStart(index)}
            type="button"
          />
        ))}
      </div>
    </div>
  );
}

export function WeddingImagePlaceholder({ name }: { name: string }) {
  return (
    <div aria-label={`${name} placeholder image`} className="wedding-placeholder">
      <Images aria-hidden="true" size={34} strokeWidth={1.2} />
      <span>{name}</span>
    </div>
  );
}
