"use client";

export default function VideosError({ reset }: { reset: () => void }) {
  return (
    <main className="media-page">
      <section className="media-error" role="alert">
        <p className="media-eyebrow">Videos &amp; performances</p>
        <h1>Videos unavailable</h1>
        <p>We couldn’t load the video collection right now. Please try again.</p>
        <button className="media-button" onClick={reset} type="button">
          Try again
        </button>
      </section>
    </main>
  );
}
