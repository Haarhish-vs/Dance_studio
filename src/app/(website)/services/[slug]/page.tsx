import { notFound } from "next/navigation";
import ServiceDetailPageView from "@/features/services/components/ServiceDetailPage";
import { getServiceBySlug } from "@/features/services/services";

export const dynamic = "force-dynamic";

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = await getServiceBySlug(slug);

  if (!service) notFound();

  return <ServiceDetailPageView service={service} />;
}