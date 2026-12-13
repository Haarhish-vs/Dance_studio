import {
  Award,
  CalendarDays,
  Gem,
  Handshake,
  Heart,
  Music2,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import AdjustedImage from "@/components/shared/AdjustedImage";
import type {
  WeddingHeroHighlight,
  WeddingPlannerData,
  WeddingWhyItem,
} from "@/features/wedding/data";
import { createWhatsAppUrl } from "@/lib/whatsapp/message";
import WeddingHighlightsCarousel, {
  WeddingImagePlaceholder,
} from "@/features/wedding/components/WeddingHighlightsCarousel";

const iconMap = {
  calendar: CalendarDays,
  people: Users,
  diamond: Gem,
  star: Star,
  heart: Heart,
  handshake: Handshake,
  award: Award,
} as const;

function HeroHighlight({ item }: { item: WeddingHeroHighlight }) {
  const Icon = iconMap[item.icon];
  return (
    <li className="wedding-hero__highlight">
      <Icon aria-hidden="true" size={25} strokeWidth={1.6} />
      <span>{item.label}</span>
    </li>
  );
}

function WhyItem({ item }: { item: WeddingWhyItem }) {
  const Icon = iconMap[item.icon];
  return (
    <li className="wedding-why__item">
      <Icon aria-hidden="true" size={25} strokeWidth={1.6} />
      <span>{item.title}</span>
      {item.description && <small>{item.description}</small>}
    </li>
  );
}

function whatsappHref() {
  const message =
    "Hello Sri Abinayas, I would like to enquire about wedding planning and event arrangements.";
  return (
    createWhatsAppUrl(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER, message) ??
    "/contact"
  );
}

export default function WeddingPlannerPage({
  data,
}: {
  data: WeddingPlannerData;
}) {
  const { content, services, highlights } = data;
  const visibility = content.section_visibility;

  return (
    <>
      <Navbar activePage="services" />
      <main className="wedding-page">
        {visibility.hero && (
          <section aria-labelledby="wedding-title" className="wedding-hero">
            <div className="wedding-hero__copy">
              <p className="wedding-eyebrow">Services&nbsp; › &nbsp;Wedding Planner</p>
              <h1 id="wedding-title">{content.hero_title}</h1>
              <p className="wedding-hero__subtitle">{content.hero_subtitle}</p>
              <p className="wedding-hero__description">
                {content.hero_description}
              </p>
              {content.hero_highlights.length > 0 && (
                <ul className="wedding-hero__highlights">
                  {content.hero_highlights.map((item, index) => (
                    <HeroHighlight item={item} key={`${item.label}-${index}`} />
                  ))}
                </ul>
              )}
            </div>
            <div className="wedding-hero__visual">
              {content.hero_image_url ? (
                <AdjustedImage
                  adjustments={content.hero_image_adjustments}
                  alt="Wedding stage arranged by Sri Abinayas"
                  priority
                  sizes="(max-width: 640px) 100vw, 50vw"
                  src={content.hero_image_url}
                />
              ) : (
                <WeddingImagePlaceholder name="Wedding celebration" />
              )}
            </div>
          </section>
        )}

        {visibility.services && (
          <section
            aria-labelledby="wedding-services-title"
            className="wedding-section wedding-section--ivory wedding-services"
          >
            <div className="wedding-section__heading">
              <span aria-hidden="true" />
              <div>
                <h2 id="wedding-services-title">{content.services_heading}</h2>
                <p>{content.services_description}</p>
              </div>
              <span aria-hidden="true" />
            </div>
            {services.length ? (
              <div className="wedding-service-grid">
                {services.map((service) => (
                  <article className="wedding-service-card" key={service.id}>
                    <div className="wedding-service-card__image">
                      {service.cover_image_url ? (
                        <AdjustedImage
                          adjustments={service.image_adjustments}
                          alt={service.name}
                          loading="lazy"
                          src={service.cover_image_url}
                        />
                      ) : (
                        <WeddingImagePlaceholder name={service.name} />
                      )}
                    </div>
                    <div className="wedding-service-card__caption">
                      <Music2 aria-hidden="true" size={18} />
                      <div>
                        <h3>{service.name}</h3>
                        {(service.short_description || service.description) && (
                          <p>{service.short_description || service.description}</p>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="wedding-empty">
                Wedding services will appear here when published.
              </p>
            )}
          </section>
        )}

        {visibility.highlights && (
          <section
            aria-labelledby="wedding-highlights-title"
            className="wedding-section wedding-section--ivory wedding-highlights"
          >
            <div className="wedding-section__heading">
              <span aria-hidden="true" />
              <h2 id="wedding-highlights-title">
                {content.highlights_heading}
              </h2>
              <span aria-hidden="true" />
            </div>
            <WeddingHighlightsCarousel highlights={highlights} />
          </section>
        )}

        {visibility.why_choose_us && (
          <section aria-labelledby="wedding-why-title" className="wedding-why">
            <div className="wedding-section__heading wedding-section__heading--dark">
              <span aria-hidden="true" />
              <h2 id="wedding-why-title">{content.why_heading}</h2>
              <span aria-hidden="true" />
            </div>
            {content.why_items.length ? (
              <ul className="wedding-why__list">
                {content.why_items.map((item, index) => (
                  <WhyItem item={item} key={`${item.title}-${index}`} />
                ))}
              </ul>
            ) : (
              <p className="wedding-empty wedding-empty--dark">
                Wedding planning highlights will appear here.
              </p>
            )}
          </section>
        )}

        {visibility.cta && (
          <section aria-labelledby="wedding-cta-title" className="wedding-cta">
            <div aria-hidden="true" className="wedding-cta__ornament">
              <Sparkles size={42} strokeWidth={1} />
            </div>
            <div className="wedding-cta__copy">
              <h2 id="wedding-cta-title">{content.cta_heading}</h2>
              <p>{content.cta_description}</p>
              <a className="wedding-cta__button" href={whatsappHref()}>
                <Heart aria-hidden="true" size={18} />
                {content.cta_button_text}
                <span aria-hidden="true">→</span>
              </a>
            </div>
            <div
              aria-hidden="true"
              className="wedding-cta__ornament wedding-cta__ornament--right"
            >
              <Sparkles size={42} strokeWidth={1} />
            </div>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
