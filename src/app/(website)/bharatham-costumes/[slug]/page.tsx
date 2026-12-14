import { notFound } from "next/navigation";
import StructuredData from "@/components/seo/StructuredData";
import CostumeDetailPage from "@/features/costumes/components/CostumeDetailPage";
import { getCostumeBySlug } from "@/features/costumes/costumes";
import { absoluteSiteUrl, createPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const costume = await getCostumeBySlug("bharatham_costumes", slug);
  if (!costume) {
    return {
      title: "Costume not found",
      robots: { index: false, follow: false },
    };
  }

  return createPageMetadata({
    title: costume.name,
    description:
      costume.description ||
      `View ${costume.name} in the Sri Abinayas Bharatham costume collection and enquire about rental availability.`,
    path: `/bharatham-costumes/${slug}`,
    image: costume.cover_image_url || costume.images[0]?.image_url,
    imageAlt: costume.images[0]?.alt_text || costume.name,
  });
}

export default async function BharathamCostumeDetailPage({
  params,
}: PageProps) {
  const { slug } = await params;
  const costume = await getCostumeBySlug("bharatham_costumes", slug);
  if (!costume) notFound();

  return (
    <>
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { name: "Home", item: absoluteSiteUrl("/").toString() },
            {
              name: "Bharatham Costumes",
              item: absoluteSiteUrl("/bharatham-costumes").toString(),
            },
            {
              name: costume.name,
              item: absoluteSiteUrl(`/bharatham-costumes/${slug}`).toString(),
            },
          ].map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            ...item,
          })),
        }}
      />
      <CostumeDetailPage
        collectionType="bharatham_costumes"
        costume={costume}
      />
    </>
  );
}
