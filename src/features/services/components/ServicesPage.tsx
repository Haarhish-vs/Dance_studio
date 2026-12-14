import Link from "next/link";
import {
  ArrowUpRight,
  ArrowRight,
  Flower2,
  Heart,
  Music2,
  Shield,
  Shirt,
  Sparkles,
  WandSparkles,
} from "lucide-react";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import AdjustedImage from "@/components/shared/AdjustedImage";
import {
  HOME_SERVICE_CATEGORY_SLUG,
  serviceCategoryHref,
  serviceHref,
  type ServiceCategory,
  type ServiceItem,
} from "@/features/services/data";
import type { ServicesPageData } from "@/features/services/data";
import { createWhatsAppUrl } from "@/lib/whatsapp/message";

const serviceIcons = {
  "dance-classes": Flower2,
  "music-classes": Music2,
  "other-activities": Shield,
  "wedding-planner": Heart,
  "fancy-dress-rental": WandSparkles,
  "bharatham-costumes": Shirt,
} as const;

function getServiceImage(service: ServiceItem) {
  return (
    service.images.find((image) => image.is_primary)?.image_url ??
    service.cover_image_url ??
    service.images[0]?.image_url ??
    null
  );
}

function ServiceCard({ service }: { service: ServiceItem }) {
  const Icon =
    serviceIcons[service.slug as keyof typeof serviceIcons] ?? Sparkles;
  const image = getServiceImage(service);
  const imageAlt =
    service.images.find((item) => item.is_primary)?.alt_text ||
    (service.cover_image_url ? service.cover_image_alt : null) ||
    service.images[0]?.alt_text ||
    service.name;

  return (
    <Link
      className="services-card"
      href={serviceHref(service.slug)}
      aria-label={`${service.name}: explore details`}
    >
      <div className="services-card__image">
        {image ? (
          <AdjustedImage
            adjustments={
              service.images.find((item) => item.is_primary)?.image_adjustments ??
              service.image_adjustments
            }
            alt={imageAlt}
            loading="lazy"
            src={image}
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
        <h3>{service.name}</h3>
        {(service.description || service.short_description) && (
          <p>{service.description || service.short_description}</p>
        )}
        <span aria-hidden="true" className="button-gold services-card__button">
          Explore More <ArrowRight size={15} />
        </span>
      </div>
    </Link>
  );
}

function CategoryCard({ category }: { category: ServiceCategory }) {
  const name = category.name.toLowerCase();
  const Icon = name.includes("dance")
    ? Flower2
    : name.includes("music")
      ? Music2
      : name.includes("activity")
        ? Shield
        : Sparkles;
  const tagline = (category.description ?? "")
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean)[0];

  return (
    <Link
      aria-label={`${category.name}: explore classes`}
      className="services-card"
      href={serviceCategoryHref(category.slug)}
    >
      <div className="services-card__image">
        {category.image_url ? (
          <AdjustedImage
            adjustments={category.image_adjustments}
            alt={category.name}
            loading="lazy"
            src={category.image_url}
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
        <h3>{category.name}</h3>
        {tagline && <p>{tagline}</p>}
        <span aria-hidden="true" className="button-gold services-card__button">
          Explore More <ArrowUpRight size={15} />
        </span>
      </div>
    </Link>
  );
}

function enquiryHref() {
  return (
    createWhatsAppUrl(
      process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
      "Hello Sri Abinayas, I would like to enquire about your services.",
    ) ?? "/contact"
  );
}

export default function ServicesPage({ data }: { data: ServicesPageData }) {
  const homeCategory = data.categories.find(
    (category) => category.slug === HOME_SERVICE_CATEGORY_SLUG,
  );
  const classCategories = data.categories.filter(
    (category) => category.slug !== HOME_SERVICE_CATEGORY_SLUG,
  );
  const categoryCopy = (homeCategory?.description ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const legacyServices = data.services.filter(
    (service) =>
      service.category_id === homeCategory?.id &&
      !["dance-classes", "music-classes", "other-activities"].includes(
        service.slug,
      ),
  );
  const hasServices = classCategories.length > 0 || legacyServices.length > 0;

  return (
    <>
      <Navbar activePage="services" />
      <main className="services-page">
        <header className="services-hero">
          {homeCategory?.image_url && (
            <AdjustedImage
              adjustments={homeCategory.image_adjustments}
              alt=""
              aria-hidden="true"
              className="services-hero__background"
              src={homeCategory.image_url}
            />
          )}
          <span aria-hidden="true" className="services-hero__dancer">
            <Flower2 size={92} strokeWidth={0.8} />
          </span>
          <div className="services-hero__content">
            <span aria-hidden="true" className="services-ornament">
              <Sparkles size={24} />
            </span>
            <h1>Our Services</h1>
            {categoryCopy[0] && <p>{categoryCopy[0]}</p>}
            <span aria-hidden="true" className="services-ornament">
              <Flower2 size={24} />
            </span>
          </div>
          <span
            aria-hidden="true"
            className="services-hero__dancer services-hero__dancer--right"
          >
            <Flower2 size={92} strokeWidth={0.8} />
          </span>
        </header>

        <section aria-labelledby="services-title" className="services-overview">
          <div className="services-section-heading">
            <span aria-hidden="true" />
            <h2 id="services-title">
              {homeCategory ? "Explore Our Diverse Services" : "Our Services"}
            </h2>
            <span aria-hidden="true" />
          </div>
          {categoryCopy[1] && (
            <p className="services-overview__description">{categoryCopy[1]}</p>
          )}

          {hasServices ? (
            <div className="services-categories">
              <div className="services-grid">
                {classCategories.map((category) => (
                  <CategoryCard category={category} key={category.id} />
                ))}
                {legacyServices.map((service) => (
                  <ServiceCard key={service.id} service={service} />
                ))}
              </div>
            </div>
          ) : (
            <div className="services-empty-state" role="status">
              <Sparkles aria-hidden="true" size={32} />
              <p>Services will appear here once they are published.</p>
            </div>
          )}
        </section>

        <section className="services-enquiry">
          <div aria-hidden="true" className="services-enquiry__ornament">
            <Flower2 size={54} strokeWidth={0.8} />
          </div>
          <div className="services-enquiry__copy">
            <h2>Have a Requirement or Want to Join a Class?</h2>
            <p>Get in touch with us for class enrolment, bookings and custom arrangements.</p>
            <a className="button-gold" href={enquiryHref()}>
              Enquire Now <ArrowRight aria-hidden="true" size={16} />
            </a>
          </div>
          <div
            aria-hidden="true"
            className="services-enquiry__ornament services-enquiry__ornament--right"
          >
            <Music2 size={54} strokeWidth={0.8} />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
