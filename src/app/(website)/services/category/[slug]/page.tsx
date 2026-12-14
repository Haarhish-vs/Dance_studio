import { notFound } from "next/navigation";
import StructuredData from "@/components/seo/StructuredData";
import ServiceCategoryPageView from "@/features/services/components/ServiceCategoryPage";
import { getServiceCategoryBySlug } from "@/features/services/services";
import { absoluteSiteUrl, createPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const result = await getServiceCategoryBySlug(slug);
  if (!result) {
    return {
      title: "Service category not found",
      robots: { index: false, follow: false },
    };
  }

  const serviceNames = result.services.slice(0, 3).map((service) => service.name);
  return createPageMetadata({
    title: `${result.category.name} Programs`,
    description:
      result.category.description ||
      `Explore ${serviceNames.join(", ")} and other ${result.category.name.toLowerCase()} at Sri Abinayas in Kumbakonam.`,
    path: `/services/category/${slug}`,
    image: result.category.image_url,
    imageAlt: result.category.name,
  });
}

export default async function ServiceCategoryRoute({
  params,
}: PageProps) {
  const { slug } = await params;
  const result = await getServiceCategoryBySlug(slug);
  if (!result) notFound();

  return (
    <>
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { name: "Home", item: absoluteSiteUrl("/").toString() },
            { name: "Services", item: absoluteSiteUrl("/services").toString() },
            {
              name: result.category.name,
              item: absoluteSiteUrl(`/services/category/${slug}`).toString(),
            },
          ].map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            ...item,
          })),
        }}
      />
      <ServiceCategoryPageView
        category={result.category}
        services={result.services}
      />
    </>
  );
}
