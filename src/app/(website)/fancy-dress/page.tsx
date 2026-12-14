import CostumeCollectionPage from "@/features/costumes/components/CostumeCollectionPage";
import { getCostumeCollectionData } from "@/features/costumes/costumes";
import StructuredData from "@/components/seo/StructuredData";
import { absoluteSiteUrl, createPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const data = await getCostumeCollectionData("fancy_dress");
  return createPageMetadata({
    title: "Fancy Dress Costumes for Kids in Kumbakonam",
    description:
      "Browse the published fancy dress costume collection from Sri Abinayas in Kumbakonam and enquire about availability.",
    path: "/fancy-dress",
    image: data.categories.find((category) => category.image_url)?.image_url,
    imageAlt: data.categories.find((category) => category.image_url)?.name,
  });
}

type PageProps = {
  searchParams: Promise<{ category?: string | string[] }>;
};

export default async function FancyDressPage({ searchParams }: PageProps) {
  const [{ category }, data] = await Promise.all([
    searchParams,
    getCostumeCollectionData("fancy_dress"),
  ]);
  return (
    <>
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { name: "Home", item: absoluteSiteUrl("/").toString() },
            { name: "Fancy Dress Costumes", item: absoluteSiteUrl("/fancy-dress").toString() },
          ].map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            ...item,
          })),
        }}
      />
      <CostumeCollectionPage
        collectionType="fancy_dress"
        data={data}
        selectedCategorySlug={Array.isArray(category) ? category[0] : category}
      />
    </>
  );
}
