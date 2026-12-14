import { ArrowUpRight, Code2, MonitorSmartphone, Smartphone } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import StructuredData from "@/components/seo/StructuredData";
import AdjustedImage from "@/components/shared/AdjustedImage";
import { getDeveloperProfile } from "@/features/developer/services/developer";
import { getServiceBySlug } from "@/features/services/services";
import { getBusinessIdentity } from "@/lib/seo/business";
import { createPageMetadata } from "@/lib/seo/metadata";
import { createWhatsAppUrl } from "@/lib/whatsapp/message";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const service = await getServiceBySlug("software-digital-solutions");
  return createPageMetadata({
    title:
      service?.seo_title ||
      service?.name ||
      "Software & Digital Solutions",
    description:
      service?.seo_description ||
      service?.short_description ||
      service?.hero_description ||
      "Website development, mobile app development and custom software solutions.",
    path: "/software-digital-solutions",
    image: service?.cover_image_url,
    imageAlt: service?.cover_image_alt || service?.name,
  });
}

const defaultOfferings = [
  "Website Development",
  "Mobile App Development",
  "Custom Software Development",
];

export default async function SoftwareDigitalSolutionsPage() {
  const [developer, service, business] = await Promise.all([
    getDeveloperProfile(),
    getServiceBySlug("software-digital-solutions"),
    getBusinessIdentity(),
  ]);
  const whatsappUrl = createWhatsAppUrl(
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
    "Hello Haarhish V S, I would like to enquire about Software & Digital Solutions.",
  );
  const configuredContactLink = developer.contact_link?.trim() ?? "";
  const contactHref =
    /^(https?:\/\/|mailto:|tel:)/i.test(configuredContactLink)
      ? configuredContactLink
      : whatsappUrl || "/contact";
  const offerings = service?.feature_highlights.length
    ? service.feature_highlights
    : defaultOfferings;
  const introduction =
    service?.hero_description ||
    "Thoughtful digital products, built around your business and the people it serves.";
  const description =
    service?.description ||
    "Website, mobile app, and custom software development to help businesses move forward with practical digital experiences.";
  const paragraphs = description
    .split(/\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <>
      {service && (
        <>
          <StructuredData
            data={{
              "@context": "https://schema.org",
              "@type": "Service",
              name: service.name,
              description:
                service.seo_description ||
                service.short_description ||
                service.description ||
                service.name,
              provider: {
                "@type": "Organization",
                name: business.name,
                url: business.url,
              },
              url: new URL("/software-digital-solutions", business.url).toString(),
              ...(service.cover_image_url
                ? { image: service.cover_image_url }
                : {}),
            }}
          />
          <StructuredData
            data={{
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [
                { name: "Home", item: new URL("/", business.url).toString() },
                { name: "Services", item: new URL("/services", business.url).toString() },
                {
                  name: service.name,
                  item: new URL("/software-digital-solutions", business.url).toString(),
                },
              ].map((item, index) => ({
                "@type": "ListItem",
                position: index + 1,
                ...item,
              })),
            }}
          />
        </>
      )}
      <Navbar activePage="services" />
      <main className="software-page">
        <section className="software-hero">
          <div className="software-hero__content">
            <p className="software-eyebrow">
              Services <span aria-hidden="true">›</span>{" "}
              Software &amp; Digital Solutions
            </p>
            <h1>
              {developer.is_published && developer.headline
                ? developer.headline
                : "Software & Digital Solutions"}
            </h1>
            <p className="software-hero__subtitle">
              {service?.short_description ||
                "Websites · Mobile apps · Custom software"}
            </p>
            <p className="software-hero__description">{introduction}</p>
            <ul className="software-hero__services">
              {offerings.map((offering, index) => {
                const Icon =
                  index === 0
                    ? Code2
                    : index === 1
                      ? Smartphone
                      : MonitorSmartphone;
                return (
                  <li key={offering}>
                    <Icon aria-hidden="true" size={19} />
                    {offering}
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="software-hero__visual">
            {developer.banner_image_url ? (
              <AdjustedImage
                adjustments={developer.banner_image_adjustments}
                alt="Developer profile banner"
                src={developer.banner_image_url}
              />
            ) : (
              <div
                aria-hidden="true"
                className="software-hero__banner-placeholder"
              >
                <Code2 size={92} strokeWidth={0.8} />
                <span>Digital solutions, thoughtfully built.</span>
              </div>
            )}
          </div>
        </section>

        {developer.is_published && (
          <section
            aria-labelledby="software-developer-title"
            className="software-profile"
          >
            <div className="software-profile__card">
              <div className="software-profile__image">
                {developer.profile_image_url ? (
                  <AdjustedImage
                    adjustments={developer.image_adjustments}
                    alt={developer.full_name}
                    src={developer.profile_image_url}
                  />
                ) : (
                  <div
                    aria-label={`${developer.full_name} profile photo placeholder`}
                    className="software-profile__photo-placeholder"
                    role="img"
                  >
                    {developer.full_name
                      .split(/\s+/)
                      .filter(Boolean)
                      .map((part) => part[0])
                      .slice(0, 2)
                      .join("")}
                  </div>
                )}
              </div>
              <div className="software-profile__details">
                <p className="software-eyebrow">Your developer</p>
                <h2 id="software-developer-title">{developer.full_name}</h2>
                <p className="software-profile__designation">
                  {developer.designation}
                </p>
                <div className="software-profile__stats">
                  {developer.experience && (
                    <p>{developer.experience} experience</p>
                  )}
                  {developer.clients_count !== null && (
                    <p>{developer.clients_count}+ clients served</p>
                  )}
                </div>
                {developer.bio && (
                  <p className="software-profile__bio">{developer.bio}</p>
                )}
                <a
                  className="button-outline software-profile__cta"
                  href={contactHref}
                  rel={
                    contactHref.startsWith("https://")
                      ? "noreferrer"
                      : undefined
                  }
                  target={
                    contactHref.startsWith("https://") ? "_blank" : undefined
                  }
                >
                  Query
                  <ArrowUpRight aria-hidden="true" size={16} />
                </a>
              </div>
            </div>
          </section>
        )}

        {paragraphs.length > 0 && (
          <section className="software-overview">
            <h2>Digital solutions for your next step</h2>
            <div>
              {paragraphs.map((paragraph, index) => (
                <p key={`${index}:${paragraph}`}>{paragraph}</p>
              ))}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
