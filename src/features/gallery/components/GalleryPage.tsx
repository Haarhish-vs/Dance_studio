"use client";

import { Images, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import AdjustedImage from "@/components/shared/AdjustedImage";
import type {
  GalleryCategory,
  GalleryItem,
  GalleryPageData,
} from "@/features/gallery/data";

function GalleryPhotoCard({
  category,
  item,
  onOpen,
}: {
  category: GalleryCategory;
  item: GalleryItem;
  onOpen: () => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const alt = item.alt_text || item.title || category.name;

  return (
    <button
      aria-label={`View ${item.title || category.name} photograph`}
      className="media-gallery-card"
      onClick={onOpen}
      type="button"
    >
      {imageFailed ? (
        <span aria-hidden="true" className="media-gallery-card__placeholder">
          <Images size={34} strokeWidth={1.4} />
        </span>
      ) : (
        <AdjustedImage
          adjustments={item.image_adjustments}
          alt={alt}
          className="media-gallery-card__image"
          loading="lazy"
          onError={() => setImageFailed(true)}
          src={item.image_url}
        />
      )}
      <span className="media-gallery-card__caption">
        <span className="media-gallery-card__category">{category.name}</span>
        {item.title && <strong>{item.title}</strong>}
        {item.description && <span>{item.description}</span>}
      </span>
    </button>
  );
}

export default function GalleryPage({
  data,
}: {
  data: GalleryPageData;
}) {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const visibleCategories = useMemo(
    () =>
      selectedCategory === "all"
        ? data.categories
        : data.categories.filter(
            (category) => category.id === selectedCategory,
          ),
    [data.categories, selectedCategory],
  );
  const visibleItems = useMemo(
    () =>
      visibleCategories.flatMap((category) =>
        data.items
          .filter((item) => item.category_id === category.id)
          .map((item) => ({ category, item })),
      ),
    [data.items, visibleCategories],
  );
  const activePhoto =
    activeIndex === null ? null : (visibleItems[activeIndex] ?? null);

  useEffect(() => {
    if (activeIndex === null) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setActiveIndex(null);
      if (event.key === "ArrowRight") {
        setActiveIndex((index) =>
          index === null ? null : (index + 1) % visibleItems.length,
        );
      }
      if (event.key === "ArrowLeft") {
        setActiveIndex((index) =>
          index === null
            ? null
            : (index - 1 + visibleItems.length) % visibleItems.length,
        );
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeIndex, visibleItems.length]);

  useEffect(() => {
    setActiveIndex(null);
  }, [selectedCategory]);

  return (
    <>
      <Navbar activePage="gallery" />
      <main className="media-page">
        <section className="media-hero">
          <p className="media-eyebrow">Sri Abinayas · Photo Gallery</p>
          <h1>Moments in motion</h1>
          <p>
            A collection of photographs from our dance and cultural
            communities.
          </p>
          <a className="media-button" href="#gallery-collections">
            Explore the gallery
          </a>
        </section>

        <section
          aria-labelledby="gallery-heading"
          className="media-content"
          id="gallery-collections"
        >
          <div className="media-section-heading">
            <p className="media-eyebrow">Every frame tells a story</p>
            <h2 id="gallery-heading">Gallery collections</h2>
          </div>
          <div aria-label="Filter gallery by category" className="media-filters">
            <button
              aria-pressed={selectedCategory === "all"}
              className={
                selectedCategory === "all"
                  ? "media-filter media-filter--active"
                  : "media-filter"
              }
              onClick={() => setSelectedCategory("all")}
              type="button"
            >
              All photographs
            </button>
            {data.categories.map((category) => (
              <button
                aria-pressed={selectedCategory === category.id}
                className={
                  selectedCategory === category.id
                    ? "media-filter media-filter--active"
                    : "media-filter"
                }
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                type="button"
              >
                {category.name}
              </button>
            ))}
          </div>

          {visibleCategories.length > 0 ? (
            <div className="media-category-list">
              {visibleCategories.map((category) => {
                const items = data.items.filter(
                  (item) => item.category_id === category.id,
                );
                const startIndex = visibleItems.findIndex(
                  (entry) => entry.category.id === category.id,
                );

                return (
                  <section
                    aria-labelledby={`gallery-category-${category.id}`}
                    className="media-category-section"
                    key={category.id}
                  >
                    <div className="media-category-heading">
                      <div>
                        <p className="media-eyebrow">Collection</p>
                        <h3 id={`gallery-category-${category.id}`}>
                          {category.name}
                        </h3>
                        {category.description && <p>{category.description}</p>}
                      </div>
                      <span className="media-count">
                        {items.length} {items.length === 1 ? "photo" : "photos"}
                      </span>
                    </div>
                    {items.length > 0 ? (
                      <div className="media-gallery-grid">
                        {items.map((item, index) => (
                          <GalleryPhotoCard
                            category={category}
                            item={item}
                            key={item.id}
                            onOpen={() => setActiveIndex(startIndex + index)}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="media-empty">
                        <Images aria-hidden="true" size={25} />
                        <p>
                          Photographs for this collection will appear here when
                          published.
                        </p>
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          ) : (
            <div className="media-empty">
              <Images aria-hidden="true" size={25} />
              <p>Gallery collections are being prepared.</p>
            </div>
          )}
        </section>
      </main>
      <Footer />
      {activePhoto && (
        <div
          aria-label="Photograph viewer"
          aria-modal="true"
          className="media-lightbox"
          onClick={() => setActiveIndex(null)}
          role="dialog"
        >
          <button
            aria-label="Close photograph viewer"
            className="media-lightbox__close"
            onClick={() => setActiveIndex(null)}
            type="button"
          >
            <X aria-hidden="true" size={22} />
          </button>
          <button
            aria-label="Previous photograph"
            className="media-lightbox__arrow media-lightbox__arrow--previous"
            onClick={(event) => {
              event.stopPropagation();
              setActiveIndex((index) =>
                index === null
                  ? null
                  : (index - 1 + visibleItems.length) % visibleItems.length,
              );
            }}
            type="button"
          >
            Previous
          </button>
          <figure
            className="media-lightbox__figure"
            onClick={(event) => event.stopPropagation()}
          >
            <AdjustedImage
              adjustments={activePhoto.item.image_adjustments}
              alt={
                activePhoto.item.alt_text ||
                activePhoto.item.title ||
                activePhoto.category.name
              }
              src={activePhoto.item.image_url}
            />
            <figcaption>
              <strong>
                {activePhoto.item.title || activePhoto.category.name}
              </strong>
              {activePhoto.item.description && (
                <span>{activePhoto.item.description}</span>
              )}
            </figcaption>
          </figure>
          <button
            aria-label="Next photograph"
            className="media-lightbox__arrow media-lightbox__arrow--next"
            onClick={(event) => {
              event.stopPropagation();
              setActiveIndex((index) =>
                index === null ? null : (index + 1) % visibleItems.length,
              );
            }}
            type="button"
          >
            Next
          </button>
        </div>
      )}
    </>
  );
}
