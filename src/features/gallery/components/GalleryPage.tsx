"use client";

import { Images, X } from "lucide-react";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import AdjustedImage from "@/components/shared/AdjustedImage";
import type {
  GalleryCategory,
  GalleryItem,
  GalleryPageData,
} from "@/features/gallery/data";

const GalleryPhotoCard = memo(function GalleryPhotoCard({
  category,
  index,
  item,
  onOpen,
}: {
  category: GalleryCategory;
  index: number;
  item: GalleryItem;
  onOpen: (index: number) => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const alt = item.alt_text || item.title || category.name;

  return (
    <button
      aria-label={`View ${item.title || category.name} photograph`}
      className="media-gallery-card"
      onClick={() => onOpen(index)}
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
});

export default function GalleryPage({
  data,
}: {
  data: GalleryPageData;
}) {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [pageData, setPageData] = useState(data);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<10 | 20 | 50>(20);
  const [search, setSearch] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const isInitialRequest = useRef(true);
  const pagination = pageData.pagination;
  const totalPages = Math.max(
    1,
    Math.ceil((pagination?.total_items ?? 0) / pageSize),
  );
  const firstPageNumber = Math.max(1, Math.min(page - 2, totalPages - 4));
  const visibleCategories = useMemo(
    () =>
      selectedCategory === "all"
        ? pageData.categories
        : pageData.categories.filter(
            (category) => category.id === selectedCategory,
          ),
    [pageData.categories, selectedCategory],
  );
  const itemsByCategory = useMemo(() => {
    const grouped = new Map<string, GalleryItem[]>();
    for (const item of pageData.items) {
      if (!item.category_id) continue;
      const current = grouped.get(item.category_id) ?? [];
      current.push(item);
      grouped.set(item.category_id, current);
    }
    return grouped;
  }, [pageData.items]);
  const visibleItems = useMemo(
    () =>
      visibleCategories.flatMap((category) =>
        (itemsByCategory.get(category.id) ?? [])
          .map((item) => ({ category, item })),
      ),
    [itemsByCategory, visibleCategories],
  );
  const displayCategories = useMemo(
    () =>
      selectedCategory === "all"
        ? visibleCategories.filter((category) =>
            itemsByCategory.has(category.id),
          )
        : visibleCategories,
    [itemsByCategory, selectedCategory, visibleCategories],
  );
  const openPhoto = useCallback((index: number) => {
    setActiveIndex(index);
  }, []);
  const activePhoto =
    activeIndex === null ? null : (visibleItems[activeIndex] ?? null);

  useEffect(() => {
    if (isInitialRequest.current) {
      isInitialRequest.current = false;
      return;
    }

    const controller = new AbortController();
    const query = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    if (selectedCategory !== "all") {
      query.set("categoryId", selectedCategory);
    }
    if (activeSearch) query.set("search", activeSearch);

    setLoading(true);
    setError("");
    fetch(`/api/gallery?${query.toString()}`, { signal: controller.signal })
      .then(async (response) => {
        const result: unknown = await response.json();
        if (!response.ok) {
          const message =
            typeof result === "object" &&
            result !== null &&
            "error" in result &&
            typeof result.error === "string"
              ? result.error
              : "Unable to load gallery photographs.";
          throw new Error(message);
        }
        setPageData(result as GalleryPageData);
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Unable to load gallery photographs.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [activeSearch, page, pageSize, selectedCategory]);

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
  }, [pageData.items, selectedCategory]);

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
              onClick={() => {
                setSelectedCategory("all");
                setPage(1);
              }}
              type="button"
            >
              All photographs
            </button>
            {pageData.categories.map((category) => (
              <button
                aria-pressed={selectedCategory === category.id}
                className={
                  selectedCategory === category.id
                    ? "media-filter media-filter--active"
                    : "media-filter"
                }
                key={category.id}
                onClick={() => {
                  setSelectedCategory(category.id);
                  setPage(1);
                }}
                type="button"
              >
                {category.name}
              </button>
            ))}
          </div>

          <form
            aria-label="Search gallery photographs"
            className="media-gallery-search"
            onSubmit={(event) => {
              event.preventDefault();
              setPage(1);
              setActiveSearch(search.trim());
            }}
          >
            <label>
              <span>Search photograph titles</span>
              <input
                maxLength={100}
                onChange={(event) => setSearch(event.currentTarget.value)}
                placeholder="Search titles"
                value={search}
              />
            </label>
            <button className="media-filter" type="submit">
              Search
            </button>
            <label>
              <span>Items per page</span>
              <select
                onChange={(event) => {
                  setPageSize(Number(event.currentTarget.value) as 10 | 20 | 50);
                  setPage(1);
                }}
                value={pageSize}
              >
                {[10, 20, 50].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
          </form>

          {error && (
            <p className="media-empty" role="alert">
              {error}
            </p>
          )}
          {loading && (
            <p className="media-empty" role="status">
              Loading photographs…
            </p>
          )}

          {displayCategories.length > 0 ? (
            <div className="media-category-list">
              {displayCategories.map((category) => {
                const items = itemsByCategory.get(category.id) ?? [];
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
                            index={startIndex + index}
                            item={item}
                            key={item.id}
                            onOpen={openPhoto}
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
              <p>
                {pageData.pagination?.total_items === 0
                  ? "No photographs match this category and search."
                  : "Gallery collections are being prepared."}
              </p>
            </div>
          )}
          {totalPages > 1 && (
            <nav aria-label="Gallery pages" className="media-pagination">
              <button
                className="media-filter"
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => current - 1)}
                type="button"
              >
                Previous
              </button>
              {Array.from(
                { length: Math.min(5, totalPages) },
                (_, index) => firstPageNumber + index,
              )
                .map((number) => (
                  <button
                    aria-current={page === number ? "page" : undefined}
                    className={
                      page === number
                        ? "media-filter media-filter--active"
                        : "media-filter"
                    }
                    disabled={loading}
                    key={number}
                    onClick={() => setPage(number)}
                    type="button"
                  >
                    {number}
                  </button>
                ))}
              <button
                className="media-filter"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((current) => current + 1)}
                type="button"
              >
                Next
              </button>
              <span aria-live="polite">
                Page {page} of {totalPages} · {pagination?.total_items ?? 0} photos
              </span>
            </nav>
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
