import { notFound } from "next/navigation";
import CostumeDetailPage from "@/features/costumes/components/CostumeDetailPage";
import { getCostumeBySlug } from "@/features/costumes/costumes";

export const dynamic = "force-dynamic";

export default async function FancyDressDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const costume = await getCostumeBySlug("fancy_dress", slug);
  if (!costume) notFound();

  return (
    <CostumeDetailPage collectionType="fancy_dress" costume={costume} />
  );
}
