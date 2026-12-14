import CostumeCollectionPage from "@/features/costumes/components/CostumeCollectionPage";
import { getCostumeCollectionData } from "@/features/costumes/costumes";
import StructuredData from "@/components/seo/StructuredData";
import { absoluteSiteUrl, createPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const data = await getCostumeCollectionData("bharatham_costumes");
  return createPageMetadata({
    title: "Bharatham Costume Rental in Kumbakonam",
    description:
      "Browse published Bharatham costumes from Sri Abinayas in Kumbakonam and contact us to check rental availability.",
    path: "/bharatham-costumes",
    image: data.categories.find((category) => category.image_url)?.image_url,
    imageAlt: data.categories.find((category) => category.image_url)?.name,
  });
}

type PageProps = {
  searchParams: Promise<{ category?: string | string[] }>;
};

export default async function BharathamCostumesPage({
  searchParams,
}: PageProps) {
  const [{ category }, data] = await Promise.all([
    searchParams,
    getCostumeCollectionData("bharatham_costumes"),
  ]);
  return (
    <>
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { name: "Home", item: absoluteSiteUrl("/").toString() },
            { name: "Bharatham Costumes", item: absoluteSiteUrl("/bharatham-costumes").toString() },
          ].map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            ...item,
          })),
        }}
      />
      <CostumeCollectionPage
        collectionType="bharatham_costumes"
        data={data}
        selectedCategorySlug={Array.isArray(category) ? category[0] : category}
      />
    </>
  );
}
