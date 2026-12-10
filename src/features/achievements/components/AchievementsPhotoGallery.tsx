"use client";

import { useEffect, useState } from "react";
import { X, ChevronLeft, ChevronRight, Images } from "lucide-react";
import type {
  AchievementCategory,
  AchievementGalleryPhoto,
} from "@/features/achievements/data";
import AdjustedImage from "@/components/shared/AdjustedImage";

export default function AchievementsPhotoGallery({
  categories,
  photos,
}: {
  categories: AchievementCategory[];
  photos: AchievementGalleryPhoto[];
}) {
  const [categoryId, setCategoryId] = useState("all");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const visiblePhotos =
    categoryId === "all"
      ? photos
      : categoryId === "uncategorized"
        ? photos.filter((photo) => !photo.category_id)
        : photos.filter((photo) => photo.category_id === categoryId);
  const activePhoto =
    activeIndex === null ? null : visiblePhotos[activeIndex] ?? null;

  useEffect(() => {
    if (activeIndex === null) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveIndex(null);
      if (event.key === "ArrowLeft") {
        setActiveIndex((index) =>
          index === null
            ? null
            : (index - 1 + visiblePhotos.length) % visiblePhotos.length,
        );
      }
      if (event.key === "ArrowRight") {
        setActiveIndex((index) =>
          index === null ? null : (index + 1) % visiblePhotos.length,
        );
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [activeIndex, visiblePhotos.length]);

  return (
    <section
      aria-labelledby="achievement-gallery-title"
      className="achievement-gallery"
      id="photo-gallery"
    >
      <div className="achievement-section-heading">
        <p className="achievement-eyebrow">Moments to remember</p>
        <h2 id="achievement-gallery-title">Achievement Photo Gallery</h2>
        <p>Photographs shared by Sri Abinayas, with details managed by the team.</p>
      </div>

      <div aria-label="Filter photos by category" className="achievement-filters">
        <button
          aria-pressed={categoryId === "all"}
          className={categoryId === "all" ? "is-active" : ""}
          onClick={() => {
            setCategoryId("all");
            setActiveIndex(null);
          }}
          type="button"
        >
          All photographs
        </button>
        {categories.map((category) => (
          <button
            aria-pressed={categoryId === category.id}
            className={categoryId === category.id ? "is-active" : ""}
            key={category.id}
            onClick={() => {
              setCategoryId(category.id);
              setActiveIndex(null);
            }}
            type="button"
          >
            {category.name}
          </button>
        ))}
        {photos.some((photo) => !photo.category_id) && (
          <button
            aria-pressed={categoryId === "uncategorized"}
            className={categoryId === "uncategorized" ? "is-active" : ""}
            onClick={() => {
              setCategoryId("uncategorized");
              setActiveIndex(null);
            }}
            type="button"
          >
            Uncategorized
          </button>
        )}
      </div>

      {visiblePhotos.length ? (
        <div className="achievement-gallery-grid">
          {visiblePhotos.map((photo, index) => (
            <button
              aria-label={`View ${photo.alt_text}`}
              className="achievement-gallery-photo"
              key={photo.id}
              onClick={() => setActiveIndex(index)}
              type="button"
            >
              <AdjustedImage
                adjustments={photo.image_adjustments}
                alt={photo.alt_text}
                loading="lazy"
                src={photo.image_url}
              />
              <span className="achievement-gallery-photo__caption">
                {photo.caption || photo.achievement_title}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="achievement-gallery-empty">
          <Images aria-hidden="true" size={34} strokeWidth={1.3} />
          <p>
            {photos.length
              ? "There are no photographs in this category yet."
              : "Photographs will appear here when the admin adds them."}
          </p>
        </div>
      )}

      {activePhoto && (
        <div
          aria-label="Achievement photograph viewer"
          aria-modal="true"
          className="achievement-lightbox"
          onClick={() => setActiveIndex(null)}
          role="dialog"
        >
          <button
            aria-label="Close photograph viewer"
            className="achievement-lightbox__close"
            onClick={() => setActiveIndex(null)}
            type="button"
          >
            <X aria-hidden="true" size={24} />
          </button>
          <button
            aria-label="Previous photograph"
            className="achievement-lightbox__arrow achievement-lightbox__arrow--left"
            onClick={(event) => {
              event.stopPropagation();
              setActiveIndex(
                (activeIndex! - 1 + visiblePhotos.length) % visiblePhotos.length,
              );
            }}
            type="button"
          >
            <ChevronLeft aria-hidden="true" size={28} />
          </button>
          <figure
            className="achievement-lightbox__figure"
            onClick={(event) => event.stopPropagation()}
          >
            <AdjustedImage
              adjustments={activePhoto.image_adjustments}
              src={activePhoto.image_url}
              alt={activePhoto.alt_text}
            />
            <figcaption>
              <strong>{activePhoto.achievement_title}</strong>
              {activePhoto.caption && <span>{activePhoto.caption}</span>}
            </figcaption>
          </figure>
          <button
            aria-label="Next photograph"
            className="achievement-lightbox__arrow achievement-lightbox__arrow--right"
            onClick={(event) => {
              event.stopPropagation();
              setActiveIndex((activeIndex! + 1) % visiblePhotos.length);
            }}
            type="button"
          >
            <ChevronRight aria-hidden="true" size={28} />
          </button>
        </div>
      )}
    </section>
  );
}
