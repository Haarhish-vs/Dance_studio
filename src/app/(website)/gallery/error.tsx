"use client";

export default function GalleryError({ reset }: { reset: () => void }) {
  return (
    <main className="media-page">
      <section className="media-error" role="alert">
        <p className="media-eyebrow">Photo gallery</p>
        <h1>Gallery unavailable</h1>
        <p>We couldn’t load the gallery right now. Please try again.</p>
        <button className="media-button" onClick={reset} type="button">
          Try again
        </button>
      </section>
    </main>
  );
}
