import { notFound } from "next/navigation";
import CostumeDetailPage from "@/features/costumes/components/CostumeDetailPage";
import { getCostumeBySlug } from "@/features/costumes/costumes";

export const dynamic = "force-dynamic";

export default async function BharathamCostumeDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const costume = await getCostumeBySlug("bharatham_costumes", slug);
  if (!costume) notFound();

  return (
    <CostumeDetailPage
      collectionType="bharatham_costumes"
      costume={costume}
    />
  );
}
