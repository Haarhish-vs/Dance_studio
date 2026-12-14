import StructuredData from "@/components/seo/StructuredData";
import WeddingPlannerView from "@/features/wedding/components/WeddingPlannerPage";
import { getWeddingPlannerData } from "@/features/wedding/wedding";
import { getBusinessIdentity } from "@/lib/seo/business";
import { absoluteSiteUrl, createPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const data = await getWeddingPlannerData();
  return createPageMetadata({
    title: data.content.hero_title,
    description:
      data.content.hero_description ||
      data.content.hero_subtitle ||
      "Explore wedding planning services and options from Sri Abinayas.",
    path: "/wedding-planner",
    image: data.content.hero_image_url,
    imageAlt: data.content.hero_title,
  });
}

export default async function WeddingPlannerPage() {
  const [data, business] = await Promise.all([
    getWeddingPlannerData(),
    getBusinessIdentity(),
  ]);
  const services = data.services.map((service) => ({
    "@type": "Service",
    name: service.name,
    description: service.description || service.short_description || service.name,
    provider: {
      "@type": "Organization",
      name: business.name,
      url: business.url,
    },
    url: absoluteSiteUrl("/wedding-planner").toString(),
  }));

  return (
    <>
      {services.length > 0 && (
        <StructuredData
          data={{
            "@context": "https://schema.org",
            "@graph": services,
          }}
        />
      )}
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { name: "Home", item: absoluteSiteUrl("/").toString() },
            { name: "Wedding Planner", item: absoluteSiteUrl("/wedding-planner").toString() },
          ].map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            ...item,
          })),
        }}
      />
      <WeddingPlannerView data={data} />
    </>
  );
}