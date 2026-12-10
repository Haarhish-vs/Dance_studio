export default function VideosLoading() {
  return (
    <main aria-busy="true" className="media-page">
      <div className="media-loading">
        <span className="media-loading__spinner" />
        <p>Loading videos…</p>
      </div>
    </main>
  );
}
