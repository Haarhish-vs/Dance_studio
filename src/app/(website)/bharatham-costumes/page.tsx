import CostumeCollectionPage from "@/features/costumes/components/CostumeCollectionPage";
import { getCostumeCollectionData } from "@/features/costumes/costumes";

export const dynamic = "force-dynamic";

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
    <CostumeCollectionPage
      collectionType="bharatham_costumes"
      data={data}
      selectedCategorySlug={Array.isArray(category) ? category[0] : category}
    />
  );
}
