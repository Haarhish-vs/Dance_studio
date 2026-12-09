import { notFound } from "next/navigation";
import ServiceCategoryPageView from "@/features/services/components/ServiceCategoryPage";
import { getServiceCategoryBySlug } from "@/features/services/services";

export const dynamic = "force-dynamic";

export default async function ServiceCategoryRoute({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const result = await getServiceCategoryBySlug(slug);
  if (!result) notFound();

  return (
    <ServiceCategoryPageView
      category={result.category}
      services={result.services}
    />
  );
}
