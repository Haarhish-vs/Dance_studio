"use client";

import { Play, Video as VideoIcon } from "lucide-react";
import { memo, useState } from "react";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import AdjustedImage from "@/components/shared/AdjustedImage";
import type { VideosPageData, Video } from "@/features/videos/data";

const VideoCard = memo(function VideoCard({ video }: { video: Video }) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <article className="media-video-card">
      <a
        aria-label={`Watch ${video.title} on YouTube`}
        className="media-video-card__link"
        href={video.youtube_url}
        rel="noopener noreferrer"
        target="_blank"
      >
        {video.thumbnail_url && !imageFailed ? (
          <AdjustedImage
            adjustments={video.image_adjustments}
            alt=""
            className="media-video-card__image"
            loading="lazy"
            onError={() => setImageFailed(true)}
            src={video.thumbnail_url}
          />
        ) : (
          <span aria-hidden="true" className="media-video-card__placeholder">
            <VideoIcon size={38} strokeWidth={1.3} />
          </span>
        )}
        <span aria-hidden="true" className="media-video-card__play">
          <Play fill="currentColor" size={22} />
        </span>
      </a>
      <div className="media-video-card__body">
        {video.category_name && (
          <p className="media-video-card__category">{video.category_name}</p>
        )}
        <h3>
          <a href={video.youtube_url} rel="noopener noreferrer" target="_blank">
            {video.title}
          </a>
        </h3>
        {video.description && <p>{video.description}</p>}
      </div>
    </article>
  );
});

export default function VideosPage({ data }: { data: VideosPageData }) {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const videos =
    selectedCategory === "all"
      ? data.videos
      : data.videos.filter((video) => video.category_id === selectedCategory);

  return (
    <>
      <Navbar activePage="videos" />
      <main className="media-page">
        <section className="media-hero media-hero--videos">
          <p className="media-eyebrow">Sri Abinayas · Videos &amp; performances</p>
          <h1>Stories told through movement</h1>
          <p>
            Discover performances and moments shared by our dance communities.
            Select a video to watch it on YouTube.
          </p>
          <a className="media-button" href="#video-collections">
            Browse videos
          </a>
        </section>

        <section
          aria-labelledby="videos-heading"
          className="media-content"
          id="video-collections"
        >
          <div className="media-section-heading">
            <p className="media-eyebrow">Performances &amp; highlights</p>
            <h2 id="videos-heading">Videos</h2>
          </div>
          <div aria-label="Filter videos by category" className="media-filters">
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
              All videos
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

          {videos.length > 0 ? (
            <div className="media-video-grid">
              {videos.map((video) => (
                <VideoCard key={video.id} video={video} />
              ))}
            </div>
          ) : (
            <div className="media-empty">
              <VideoIcon aria-hidden="true" size={26} />
              <p>
                {data.categories.length === 0
                  ? "Video collections are being prepared."
                  : "No videos have been published in this collection yet."}
              </p>
            </div>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}
