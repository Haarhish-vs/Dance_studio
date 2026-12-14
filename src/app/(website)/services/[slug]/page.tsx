import { notFound } from "next/navigation";
import StructuredData from "@/components/seo/StructuredData";
import ServiceDetailPageView from "@/features/services/components/ServiceDetailPage";
import { getServiceBySlug } from "@/features/services/services";
import { serviceHref } from "@/features/services/data";
import { getBusinessIdentity } from "@/lib/seo/business";
import { absoluteSiteUrl, createPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

function serviceTargetPhrase(service: Awaited<ReturnType<typeof getServiceBySlug>>) {
  if (!service) return null;
  const name = `${service.name} ${service.slug}`.toLowerCase();
  if (name.includes("bharatham") || name.includes("bharatanatyam")) {
    return "Bharatanatyam classes in Kumbakonam";
  }
  if (name.includes("western")) return "Western dance classes in Kumbakonam";
  if (name.includes("vocal")) return "Vocal music classes in Kumbakonam";
  if (name.includes("keyboard")) return "Keyboard classes in Kumbakonam";
  if (name.includes("aari")) return "Aari work classes in Kumbakonam";
  return null;
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const service = await getServiceBySlug(slug);
  if (!service) {
    return {
      title: "Service not found",
      robots: { index: false, follow: false },
    };
  }

  const targetPhrase = serviceTargetPhrase(service);
  const description =
    service.seo_description ||
    (targetPhrase
      ? `${targetPhrase} at Sri Abinayas. ${service.short_description || service.hero_description || ""}`.trim()
      : service.short_description ||
        service.hero_description ||
        service.description ||
        `${service.name} at Sri Abinayas.`);
  const canonicalPath = serviceHref(service.slug);

  return createPageMetadata({
    title: service.seo_title || targetPhrase || service.name,
    description,
    path: canonicalPath,
    image: service.cover_image_url,
    imageAlt: service.cover_image_alt || service.name,
  });
}

export default async function ServiceDetailPage({
  params,
}: PageProps) {
  const { slug } = await params;
  const service = await getServiceBySlug(slug);

  if (!service) notFound();

  const business = await getBusinessIdentity();
  const canonicalPath = serviceHref(service.slug);
  const description =
    service.seo_description ||
    service.short_description ||
    service.hero_description ||
    service.description ||
    `${service.name} at ${business.name}.`;

  return (
    <>
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: service.name,
          description,
          serviceType: service.category_name,
          provider: {
            "@type": "Organization",
            name: business.name,
            url: business.url,
          },
          url: absoluteSiteUrl(canonicalPath).toString(),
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
            { name: "Home", item: absoluteSiteUrl("/").toString() },
            { name: "Services", item: absoluteSiteUrl("/services").toString() },
            {
              name: service.category_name,
              item: absoluteSiteUrl(`/services/category/${service.category_slug}`).toString(),
            },
            {
              name: service.name,
              item: absoluteSiteUrl(canonicalPath).toString(),
            },
          ].map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            ...item,
          })),
        }}
      />
      <ServiceDetailPageView service={service} />
    </>
  );
}