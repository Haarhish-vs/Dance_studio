export default function PageLoadingSkeleton() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading page"
      className="services-loading"
    >
      <div className="services-loading__hero" />
      <div className="services-loading__heading" />
      <div aria-hidden="true" className="services-loading__grid">
        {Array.from({ length: 6 }, (_, index) => (
          <div className="services-loading__card" key={index} />
        ))}
      </div>
    </main>
  );
}
