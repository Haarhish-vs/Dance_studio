import Link from "next/link";
import { ArrowLeft, ArrowRight, Flower2, Music2, Sparkles } from "lucide-react";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import AdjustedImage from "@/components/shared/AdjustedImage";
import { serviceHref, type ServiceCategory, type ServiceItem } from "@/features/services/data";

function ServiceCard({ service }: { service: ServiceItem }) {
  const primaryImage = service.images.find((item) => item.is_primary);
  const image = service.cover_image_url
    ? null
    : primaryImage ?? service.images[0];
  const imageUrl = primaryImage?.image_url ?? service.cover_image_url ?? service.images[0]?.image_url;
  const imageAdjustments = primaryImage?.image_adjustments ??
    (service.cover_image_url ? service.image_adjustments : null) ??
    service.images[0]?.image_adjustments ??
    null;
  const imageAlt =
    primaryImage?.alt_text ||
    (service.cover_image_url ? service.cover_image_alt : null) ||
    service.images[0]?.alt_text ||
    service.name;
  const Icon = service.slug.includes("music") || service.slug.includes("guitar")
    ? Music2
    : service.slug.includes("dance") || service.slug.includes("bharatham")
      ? Flower2
      : Sparkles;

  return (
    <Link
      aria-label={`${service.name}: open details`}
      className="services-card"
      href={serviceHref(service.slug)}
    >
      <div className="services-card__image">
        {imageUrl ? (
          <AdjustedImage
            adjustments={imageAdjustments ?? image?.image_adjustments}
            alt={imageAlt}
            loading="lazy"
            src={imageUrl}
          />
        ) : (
          <div className="services-card__placeholder">
            <Icon aria-hidden="true" size={58} strokeWidth={1} />
          </div>
        )}
      </div>
      <div className="services-card__content">
        <span aria-hidden="true" className="services-card__icon">
          <Icon size={28} strokeWidth={1.4} />
        </span>
        <h2>{service.name}</h2>
        {service.short_description && <p>{service.short_description}</p>}
        <span aria-hidden="true" className="button-gold services-card__button">
          Explore More <ArrowRight size={15} />
        </span>
      </div>
    </Link>
  );
}

export default function ServiceCategoryPage({
  category,
  services,
}: {
  category: ServiceCategory;
  services: ServiceItem[];
}) {
  const copy = (category.description ?? "")
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);

  return (
    <>
      <Navbar activePage="services" />
      <main className="services-page">
        <header className="services-hero service-category-hero">
          {category.image_url && (
            <AdjustedImage
              adjustments={category.image_adjustments}
              alt=""
              aria-hidden="true"
              className="services-hero__background"
              src={category.image_url}
            />
          )}
          <div className="services-hero__content">
            <Link className="service-detail__back" href="/services">
              <ArrowLeft aria-hidden="true" size={15} /> All Services
            </Link>
            <span aria-hidden="true" className="services-ornament">
              <Flower2 size={24} />
            </span>
            <h1>{category.name}</h1>
            {copy[0] && <p>{copy[0]}</p>}
            <span aria-hidden="true" className="services-ornament">
              <Flower2 size={24} />
            </span>
          </div>
        </header>

        <section aria-labelledby="category-services-title" className="services-overview">
          <div className="services-section-heading">
            <span aria-hidden="true" />
            <h2 id="category-services-title">
              {copy[1] ?? `Explore ${category.name}`}
            </h2>
            <span aria-hidden="true" />
          </div>
          {services.length ? (
            <div className="services-grid">
              {services.map((service) => (
                <ServiceCard key={service.id} service={service} />
              ))}
            </div>
          ) : (
            <div className="services-empty-state" role="status">
              <Sparkles aria-hidden="true" size={32} />
              <p>There are no published services in this category yet.</p>
            </div>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}
