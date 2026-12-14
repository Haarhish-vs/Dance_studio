import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Flower2,
  Heart,
  Music2,
  Shield,
  Shirt,
  Sparkles,
  WandSparkles,
  type LucideIcon,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import AdjustedImage from "@/components/shared/AdjustedImage";
import { HOMEPAGE_QUICK_LINKS } from "@/features/home/data";
import type {
  HomepageData,
  HomepageService,
} from "@/features/home/services/homepage";

const serviceIcons: Record<string, LucideIcon> = {
  "dance-classes": Flower2,
  "music-classes": Music2,
  "other-activities": Shield,
  "wedding-planner": Heart,
  "fancy-dress-rental": WandSparkles,
  "bharatham-costumes": Shirt,
};

const serviceLinks: Record<string, string> = {
  "dance-classes": "/services",
  "music-classes": "/services",
  "other-activities": "/services",
  "wedding-planner": "/wedding-planner",
  "fancy-dress-rental": "/fancy-dress",
  "bharatham-costumes": "/bharatham-costumes",
};

function ServiceCard({ service }: { service: HomepageService }) {
  const Icon = serviceIcons[service.slug] ?? Sparkles;
  const href = serviceLinks[service.slug] ?? "/services";

  return (
    <Link className="service-card" href={href}>
      <div className="service-card__image">
        {service.cover_image_url ? (
          <AdjustedImage
            adjustments={service.image_adjustments}
            alt={service.cover_image_alt || service.name}
            loading="lazy"
            src={service.cover_image_url}
          />
        ) : (
          <div className="service-card__placeholder">
            <Icon aria-hidden="true" size={42} strokeWidth={1.2} />
            <span>Photo coming soon</span>
          </div>
        )}
      </div>
      <div className="service-card__body">
        <h3>{service.name}</h3>
        <p>{service.short_description}</p>
        <span aria-hidden="true" className="service-card__arrow">
          <ArrowRight size={15} />
        </span>
      </div>
    </Link>
  );
}

export default function HomePage({ data }: { data: HomepageData }) {
  return (
    <>
      <Navbar />
      <main>
        {data.hero.is_active && (
          <section aria-labelledby="home-title" className="home-hero" id="home">
            <h1 className="sr-only" id="home-title">
              {data.hero.title}
            </h1>
            <div className="home-hero__artwork">
              <Image
                alt="Sri Abinayas dance studio: where art meets tradition and excellence, featuring the studio directors and programs."
                className="home-hero__image"
                height={480}
                priority
                sizes="100vw"
                src="/images/homepage/sri-abinayas-home-hero.png"
                width={832}
              />
              <Link
                aria-label={data.hero.button_text || "Explore Our Services"}
                className="home-hero__hotspot home-hero__hotspot--services"
                href={data.hero.button_link}
              />
              <Link
                aria-label="Watch Our Work"
                className="home-hero__hotspot home-hero__hotspot--videos"
                href="/videos"
              />
              <nav
                aria-label="Explore our programs"
                className="home-hero__program-hotspots"
              >
                {HOMEPAGE_QUICK_LINKS.map((item) => (
                  <Link
                    aria-label={item.label}
                    href={item.href}
                    key={item.label}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>
          </section>
        )}

        <section
          aria-labelledby="services-title"
          className="home-services"
          id="core-services"
        >
          <div className="home-section-heading">
            <span aria-hidden="true" />
            <h2 id="services-title">Our Core Services</h2>
            <span aria-hidden="true" />
            <p>Explore our diverse range of art, cultural and event services</p>
          </div>
          <div className="home-service-grid">
            {data.services.map((service) => (
              <ServiceCard key={service.slug} service={service} />
            ))}
          </div>
        </section>

        <Link
          aria-label="View all achievements"
          className="home-achievements"
          href="/achievements"
        >
          <Image
            alt=""
            aria-hidden="true"
            className="home-achievements__art"
            height={724}
            loading="lazy"
            sizes="100vw"
            src="/achievementbanner/achievementbanner.png"
            width={2172}
          />
        </Link>

        {data.about && (
          <section aria-labelledby="about-title" className="home-about" id="about">
            <div className="home-about__image">
              {data.about.image_url ? (
                <AdjustedImage
                  adjustments={data.about.image_adjustments}
                  alt={data.about.image_alt_text || data.about.title}
                  loading="lazy"
                  src={data.about.image_url}
                />
              ) : (
                <div className="home-about__placeholder">
                  <div className="home-about__art-mark">
                    <Flower2 aria-hidden="true" size={92} strokeWidth={0.8} />
                    <Sparkles
                      aria-hidden="true"
                      className="home-about__sparkle"
                      size={30}
                    />
                  </div>
                  <span>Sri Abinayas · Since 1989</span>
                </div>
              )}
            </div>
            <div className="home-about__copy">
              {data.about.subtitle && (
                <p className="home-about__eyebrow">{data.about.subtitle}</p>
              )}
              <h2 id="about-title">{data.about.title}</h2>
              <p>{data.about.description}</p>
              <Link className="button-gold" href="/about">
                Know More About Us <ArrowRight size={16} />
              </Link>
            </div>
          </section>
        )}

        <div aria-hidden="true" className="home-bottom-rule">
          <Award size={20} />
          <span>Art · Culture · Education · Celebration</span>
          <Award size={20} />
        </div>
      </main>
    </>
  );
}
