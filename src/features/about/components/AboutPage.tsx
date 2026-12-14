import Link from "next/link";
import {
  ArrowRight,
  Award,
  Eye,
  Flower2,
  ImagePlus,
  Sparkles,
  Target,
  UserRound,
} from "lucide-react";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import AdjustedImage from "@/components/shared/AdjustedImage";
import type {
  AboutLeader,
  AboutPageData,
  AboutSection,
} from "@/features/about/services/about";

function AboutHero({ section }: { section: AboutSection }) {
  return (
    <section className="about-hero">
      {section.image_url && (
        <AdjustedImage
          adjustments={section.image_adjustments}
          alt=""
          aria-hidden="true"
          className="about-hero__background"
          priority
          sizes="100vw"
          src={section.image_url}
        />
      )}
      <div aria-hidden="true" className="about-hero__dancer about-hero__dancer--left">
        <Flower2 size={92} strokeWidth={0.8} />
      </div>
      <div className="about-hero__content">
        <span aria-hidden="true" className="about-ornament">
          <Sparkles size={25} />
        </span>
        <h1>{section.title}</h1>
        {section.subtitle && <p>{section.subtitle}</p>}
        {section.description && (
          <p className="about-hero__description">{section.description}</p>
        )}
        <span aria-hidden="true" className="about-ornament">
          <Flower2 size={25} />
        </span>
      </div>
      <div aria-hidden="true" className="about-hero__dancer about-hero__dancer--right">
        <Flower2 size={92} strokeWidth={0.8} />
      </div>
    </section>
  );
}

function AboutIntro({ section }: { section: AboutSection }) {
  return (
    <section className="about-intro">
      <div className="about-intro__image">
        {section.image_url ? (
          <AdjustedImage
            adjustments={section.image_adjustments}
            alt={section.image_alt_text || section.title || "Sri Abinayas"}
            src={section.image_url}
          />
        ) : (
          <div className="about-image-placeholder">
            <div className="about-image-placeholder__mark">
              <Flower2 aria-hidden="true" size={78} strokeWidth={0.9} />
              <Sparkles
                aria-hidden="true"
                className="about-image-placeholder__sparkle"
                size={24}
              />
            </div>
            <span>Sri Abinayas · Since 1989</span>
          </div>
        )}
      </div>
      <div className="about-intro__copy">
        <span aria-hidden="true" className="about-section-mark">
          <Flower2 size={42} strokeWidth={1} />
        </span>
        <h2>{section.title}</h2>
        {section.subtitle && <p className="about-intro__eyebrow">{section.subtitle}</p>}
        <p>{section.description}</p>
      </div>
    </section>
  );
}

function AboutJourney({ section }: { section: AboutSection }) {
  const milestones = (section.description ?? "")
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);

  return (
    <section className="about-journey">
      {section.image_url && (
        <AdjustedImage
          adjustments={section.image_adjustments}
          alt=""
          aria-hidden="true"
          className="about-journey__background"
          loading="lazy"
          sizes="100vw"
          src={section.image_url}
        />
      )}
      <div className="about-section-title about-section-title--dark">
        <span aria-hidden="true" />
        <h2>{section.title}</h2>
        <span aria-hidden="true" />
      </div>
      <div className="about-journey__content">
        <div className="about-journey__side">
          <span className="about-journey__icon">
            <Award aria-hidden="true" size={40} strokeWidth={1.1} />
          </span>
          {milestones[0] && <p>{milestones[0]}</p>}
        </div>
        <div className="about-journey__year">
          <span>{section.subtitle}</span>
        </div>
        <div className="about-journey__side">
          <span className="about-journey__icon">
            <Flower2 aria-hidden="true" size={40} strokeWidth={1.1} />
          </span>
          {milestones[1] && <p>{milestones[1]}</p>}
        </div>
      </div>
    </section>
  );
}

function LeadershipCard({ leader }: { leader: AboutLeader }) {
  const biography = leader.biography?.trim();
  const experience = leader.experience?.trim();

  return (
    <article className="about-leader">
      <div className="about-leader__photo">
        {leader.image_url ? (
          <AdjustedImage
            adjustments={leader.image_adjustments}
            alt={leader.full_name || leader.designation}
            loading="lazy"
            src={leader.image_url}
          />
        ) : (
          <div className="about-leader__placeholder">
            <UserRound aria-hidden="true" size={72} strokeWidth={0.9} />
            <span>Portrait coming soon</span>
          </div>
        )}
      </div>
      <div className="about-leader__copy">
        <span className="about-leader__role">{leader.designation}</span>
        {leader.full_name && <h3>{leader.full_name}</h3>}
        {experience && <p className="about-leader__experience">{experience}</p>}
        {biography && <p>{biography}</p>}
        {!biography && !experience && (
          <span aria-hidden="true" className="about-leader__divider">
            <Flower2 size={24} strokeWidth={1} />
          </span>
        )}
      </div>
    </article>
  );
}

function AboutLeadership({
  section,
  leaders,
}: {
  section: AboutSection;
  leaders: AboutLeader[];
}) {
  return (
    <section className="about-leadership">
      <div className="about-section-title">
        <span aria-hidden="true" />
        <h2>{section.title}</h2>
        <span aria-hidden="true" />
      </div>
      {section.description && (
        <p className="about-leadership__intro">{section.description}</p>
      )}
      {leaders.length ? (
        <div className="about-leadership__grid">
          {leaders.map((leader) => (
            <LeadershipCard key={leader.id} leader={leader} />
          ))}
        </div>
      ) : (
        <p className="about-empty-state">Leadership profiles will appear here.</p>
      )}
    </section>
  );
}

function AboutValueCard({ section }: { section: AboutSection }) {
  const isVision = section.section_key === "about-vision";
  const Icon = isVision ? Eye : Target;

  return (
    <article className="about-value-card">
      {section.image_url ? (
        <AdjustedImage
          adjustments={section.image_adjustments}
          alt={section.title ?? ""}
          className="about-value-card__image"
          src={section.image_url}
        />
      ) : (
        <span className="about-value-card__icon">
          <Icon aria-hidden="true" size={58} strokeWidth={1.1} />
        </span>
      )}
      <div>
        <h2>{section.title}</h2>
        {section.subtitle && <p className="about-value-card__eyebrow">{section.subtitle}</p>}
        <p>{section.description}</p>
      </div>
    </article>
  );
}

function AboutCallToAction({ section }: { section: AboutSection }) {
  return (
    <section className="about-cta">
      <span aria-hidden="true" className="about-cta__dancer">
        <Flower2 size={62} strokeWidth={0.9} />
      </span>
      <div>
        <h2>{section.title}</h2>
        {section.description && <p>{section.description}</p>}
        {section.subtitle && (
          <Link className="button-gold" href="/services">
            {section.subtitle} <ArrowRight aria-hidden="true" size={16} />
          </Link>
        )}
      </div>
      <span
        aria-hidden="true"
        className="about-cta__dancer about-cta__dancer--right"
      >
        <Flower2 size={62} strokeWidth={0.9} />
      </span>
    </section>
  );
}

export default function AboutPage({ data }: { data: AboutPageData }) {
  const sections = [...data.sections].sort(
    (first, second) => first.sort_order - second.sort_order,
  );
  const valueSections = sections.filter(
    (section) =>
      section.section_key === "about-vision" ||
      section.section_key === "about-mission",
  );
  const firstValueKey = valueSections[0]?.section_key;

  return (
    <>
      <Navbar activePage="about" />
      <main className="about-page">
        {sections.map((section) => {
          if (
            section.section_key === "about-vision" ||
            section.section_key === "about-mission"
          ) {
            if (section.section_key !== firstValueKey) return null;

            return (
              <section className="about-values" key="about-values">
                {valueSections.map((value) => (
                  <AboutValueCard key={value.id} section={value} />
                ))}
              </section>
            );
          }

          switch (section.section_key) {
            case "about-hero":
              return <AboutHero key={section.id} section={section} />;
            case "about-intro":
              return <AboutIntro key={section.id} section={section} />;
            case "about-journey":
              return <AboutJourney key={section.id} section={section} />;
            case "about-leadership":
              return (
                <AboutLeadership
                  key={section.id}
                  leaders={[...data.leaders].sort(
                    (first, second) => first.sort_order - second.sort_order,
                  )}
                  section={section}
                />
              );
            case "about-cta":
              return <AboutCallToAction key={section.id} section={section} />;
            default:
              return null;
          }
        })}
        {!sections.length && (
          <section className="about-empty-state about-empty-state--page">
            <ImagePlus aria-hidden="true" size={32} />
            <p>About page content has not been published yet.</p>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
