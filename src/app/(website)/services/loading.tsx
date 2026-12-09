export default function ServicesLoading() {
  return (
    <main aria-label="Loading services" className="services-loading">
      <div className="services-loading__hero" />
      <div className="services-loading__heading" />
      <div className="services-loading__grid">
        {Array.from({ length: 6 }, (_, index) => (
          <div className="services-loading__card" key={index} />
        ))}
      </div>
    </main>
  );
}
