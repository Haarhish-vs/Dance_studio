import Link from "next/link";
import {
  ArrowRight,
  Award,
  BarChart3,
  CircleCheck,
  Flower2,
  GraduationCap,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import AdjustedImage from "@/components/shared/AdjustedImage";
import {
  serviceCategoryHref,
  serviceLearningItems,
  type ServiceItem,
} from "@/features/services/data";
import ServiceImageGallery from "@/features/services/components/ServiceImageGallery";
import { createWhatsAppUrl } from "@/lib/whatsapp/message";

const highlightIcons = [Users, BarChart3, GraduationCap, Trophy];

function whatsappHref(serviceName: string) {
  const message = `Hello Sri Abinayas, I would like to enquire about ${serviceName} classes.`;
  return (
    createWhatsAppUrl(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER, message) ??
    "/contact"
  );
}

function DetailList({
  title,
  items,
  kind,
}: {
  title: string;
  items: string[];
  kind: "learn" | "benefit";
}) {
  return (
    <section className={`class-detail-list class-detail-list--${kind}`}>
      <h2>
        {kind === "learn" ? (
          <GraduationCap aria-hidden="true" size={22} />
        ) : (
          <Flower2 aria-hidden="true" size={22} />
        )}
        {title}
      </h2>
      {items.length ? (
        <ul>
          {items.map((item) => (
            <li key={item}>
              <CircleCheck aria-hidden="true" size={16} />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="class-detail-list__empty">
          This information will be added by Sri Abinayas.
        </p>
      )}
    </section>
  );
}

export default function ServiceDetailPage({
  service,
}: {
  service: ServiceItem;
}) {
  const image =
    service.cover_image_url ??
    service.images.find((item) => item.is_primary)?.image_url ??
    service.images[0]?.image_url ??
    null;
  const imageAlt = service.cover_image_url
    ? service.cover_image_alt || service.name
    : service.images.find((item) => item.is_primary)?.alt_text ||
      service.images[0]?.alt_text ||
      service.name;
  const learningPoints = serviceLearningItems(service.learning_details);

  return (
    <>
      <Navbar activePage="services" />
      <main className="service-detail class-detail">
        <header className="service-detail__hero class-detail__hero">
          <nav aria-label="Breadcrumb" className="class-detail__breadcrumbs">
            <Link href="/services">Services</Link>
            <span aria-hidden="true">›</span>
            {service.category_slug ? (
              <Link href={serviceCategoryHref(service.category_slug)}>
                {service.category_name}
              </Link>
            ) : (
              <span>{service.category_name}</span>
            )}
            <span aria-hidden="true">›</span>
            <span aria-current="page">{service.name}</span>
          </nav>

          <div className="service-detail__hero-grid">
            <div className="service-detail__copy class-detail__copy">
              <p className="service-detail__eyebrow">{service.category_name}</p>
              <h1>{service.name} Classes</h1>
              {service.short_description && (
                <p className="service-detail__summary">
                  {service.short_description}
                </p>
              )}
              {service.hero_description && (
                <p className="class-detail__intro">
                  {service.hero_description}
                </p>
              )}
              {service.feature_highlights.length > 0 && (
                <ul className="class-detail__highlights">
                  {service.feature_highlights.map((highlight, index) => {
                    const Icon =
                      highlightIcons[index % highlightIcons.length];
                    return (
                      <li key={`${index}:${highlight}`}>
                        <Icon aria-hidden="true" size={19} />
                        <span>{highlight}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <div className="service-detail__image class-detail__hero-image">
              {image ? (
                <AdjustedImage
                  adjustments={
                    service.images.find((item) => item.is_primary)?.image_adjustments ??
                    service.image_adjustments
                  }
                  alt={imageAlt}
                  priority
                  sizes="(max-width: 640px) 100vw, 50vw"
                  src={image}
                />
              ) : (
                <div className="service-detail__placeholder">
                  <Flower2 aria-hidden="true" size={86} strokeWidth={0.9} />
                  <span>{service.name}</span>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="class-detail__body">
          <section aria-labelledby="class-about-title" className="class-detail__about">
            <div className="class-detail__about-image">
              {service.about_image_url ? (
                <AdjustedImage
                  adjustments={service.about_image_adjustments}
                  alt={service.about_image_alt || `${service.name} class`}
                  src={service.about_image_url}
                />
              ) : (
                <div className="class-detail__about-placeholder">
                  <Flower2 aria-hidden="true" size={76} strokeWidth={0.8} />
                </div>
              )}
            </div>
            <div>
              <h2 id="class-about-title">About the Class</h2>
              {service.description ? (
                service.description
                  .split(/\r?\n/)
                  .map((paragraph) => paragraph.trim())
                  .filter(Boolean)
                  .map((paragraph, index) => (
                    <p key={`${index}:${paragraph}`}>{paragraph}</p>
                  ))
              ) : (
                <p className="class-detail__empty">
                  Class details will be added by Sri Abinayas.
                </p>
              )}
            </div>
          </section>

          <div className="class-detail__lists">
            <DetailList
              items={learningPoints}
              kind="learn"
              title="What You Will Learn"
            />
            <DetailList
              items={service.benefits}
              kind="benefit"
              title="Benefits"
            />
          </div>

          <section aria-labelledby="class-gallery-title" className="class-detail__gallery">
            <h2 id="class-gallery-title">
              <span aria-hidden="true" />
              Class Gallery
              <span aria-hidden="true" />
            </h2>
            {service.images.length ? (
              <ServiceImageGallery
                images={service.images}
                serviceName={service.name}
              />
            ) : (
              <p className="class-detail__empty">
                Class images will appear here when they are added.
              </p>
            )}
          </section>

          <section aria-labelledby="class-achievements-title" className="class-detail__achievements">
            <h2 id="class-achievements-title">
              <Award aria-hidden="true" size={23} />
              Achievements in {service.name}
            </h2>
            {service.achievements.length ? (
              <div className="class-detail__achievement-grid">
                {service.achievements.map((achievement) => (
                  <article key={achievement.id}>
                    {achievement.cover_image_url ? (
                      <AdjustedImage
                        adjustments={achievement.image_adjustments}
                        alt={achievement.title}
                        loading="lazy"
                        src={achievement.cover_image_url}
                      />
                    ) : (
                      <Trophy aria-hidden="true" size={34} />
                    )}
                    <div>
                      <h3>{achievement.title}</h3>
                      {(achievement.awarding_body || achievement.year) && (
                        <p className="class-detail__achievement-meta">
                          {[achievement.awarding_body, achievement.year]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      )}
                      {achievement.description && (
                        <p>{achievement.description}</p>
                      )}
                      {achievement.images.length > 0 && (
                        <div className="class-detail__achievement-images">
                          {achievement.images.map((item) => (
                            <AdjustedImage
                              adjustments={item.image_adjustments}
                              alt={item.alt_text || achievement.title}
                              key={item.id}
                              loading="lazy"
                              src={item.image_url}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="class-detail__empty">
                Achievements will appear here when published.
              </p>
            )}
          </section>
        </div>

        <section className="class-detail__enquiry">
          <div aria-hidden="true" className="class-detail__enquiry-ornament">
            <Flower2 size={54} strokeWidth={0.8} />
          </div>
          <div>
            <h2>Enquire About {service.name} Classes</h2>
            <p>Join Sri Abinayas and begin your class journey today!</p>
            <a className="button-gold" href={whatsappHref(service.name)}>
              <Sparkles aria-hidden="true" size={17} />
              Enquire Now on WhatsApp
              <ArrowRight aria-hidden="true" size={17} />
            </a>
          </div>
          <div
            aria-hidden="true"
            className="class-detail__enquiry-ornament class-detail__enquiry-ornament--right"
          >
            <Flower2 size={54} strokeWidth={0.8} />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
