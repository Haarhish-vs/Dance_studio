import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Flower2,
  Heart,
  Music2,
  Scissors,
  Shield,
  Shirt,
  Sparkles,
  UserRound,
  WandSparkles,
  type LucideIcon,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import AdjustedImage from "@/components/shared/AdjustedImage";
import { HOMEPAGE_QUICK_LINKS } from "@/features/home/data";
import type {
  HomepageData,
  HomepageLeader,
  HomepageService,
} from "@/features/home/services/homepage";

const quickLinkIcons: Record<(typeof HOMEPAGE_QUICK_LINKS)[number]["icon"], LucideIcon> =
  {
    dance: Flower2,
    music: Music2,
    shield: Shield,
    needle: Scissors,
    heart: Heart,
    costume: WandSparkles,
    lotus: Sparkles,
  };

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

function LeadershipPortrait({
  leader,
  side,
}: {
  leader: HomepageLeader;
  side: "left" | "right";
}) {
  return (
    <div className={`leadership-portrait leadership-portrait--${side}`}>
      <div className="leadership-portrait__image">
        {leader.image_url ? (
          <AdjustedImage
            adjustments={leader.image_adjustments}
            alt={leader.full_name || leader.designation}
            src={leader.image_url}
          />
        ) : (
          <div className="leadership-portrait__placeholder">
            <UserRound aria-hidden="true" size={72} strokeWidth={1} />
            <span>Portrait coming soon</span>
          </div>
        )}
      </div>
      <div className="leadership-portrait__caption">
        {leader.full_name && <span>{leader.full_name}</span>}
        <strong>{leader.designation}</strong>
      </div>
    </div>
  );
}

function ServiceCard({ service }: { service: HomepageService }) {
  const Icon = serviceIcons[service.slug] ?? Sparkles;
  const href = serviceLinks[service.slug] ?? "/services";

  return (
    <Link className="service-card" href={href}>
      <div className="service-card__image">
        {service.cover_image_url ? (
          <AdjustedImage
            adjustments={service.image_adjustments}
            alt={service.name}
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
            <div aria-hidden="true" className="home-hero__glow" />
            {data.hero.image_url && (
              <AdjustedImage
                adjustments={data.hero.image_adjustments}
                alt=""
                aria-hidden="true"
                className="home-hero__banner-image"
                src={data.hero.image_url}
              />
            )}
            <div className="home-hero__main">
              <LeadershipPortrait
                leader={data.leaders[0]}
                side="left"
              />
              <div className="home-hero__center">
                <Image
                  alt="Sri Abinayas Dance Studio"
                  className="home-hero__logo"
                  height={224}
                  priority
                  src="/images/brand/Dance_logo.jpg"
                  width={224}
                />
                <p className="home-hero__eyebrow">{data.hero.subtitle}</p>
                <h1 id="home-title">{data.hero.title}</h1>
                <p className="home-hero__description">{data.hero.description}</p>
                <div className="home-hero__actions">
                  <Link className="button-gold" href={data.hero.button_link}>
                    {data.hero.button_text} <ArrowRight size={16} />
                  </Link>
                  <Link className="button-outline" href="/videos">
                    <span className="button-outline__play">
                      <span aria-hidden="true">▶</span>
                    </span>
                    Watch Our Work
                  </Link>
                </div>
              </div>
              <LeadershipPortrait
                leader={data.leaders[1]}
                side="right"
              />
            </div>
            <nav aria-label="Explore our programs" className="home-quick-links">
              {HOMEPAGE_QUICK_LINKS.map((item) => {
                const Icon = quickLinkIcons[item.icon];

                return (
                  <Link href={item.href} key={item.label}>
                    <Icon aria-hidden="true" size={24} strokeWidth={1.5} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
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
          <img
            alt=""
            aria-hidden="true"
            className="home-achievements__art"
            loading="lazy"
            src="/achievementbanner/achievementbanner.png"
          />
        </Link>

        {data.about && (
          <section aria-labelledby="about-title" className="home-about" id="about">
            <div className="home-about__image">
              {data.about.image_url ? (
                <AdjustedImage
                  adjustments={data.about.image_adjustments}
                  alt={data.about.title}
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
