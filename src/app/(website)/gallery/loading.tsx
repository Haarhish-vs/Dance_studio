export default function GalleryLoading() {
  return (
    <main aria-busy="true" className="media-page">
      <div className="media-loading">
        <span className="media-loading__spinner" />
        <p>Loading gallery collections…</p>
      </div>
    </main>
  );
}
