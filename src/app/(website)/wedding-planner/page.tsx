import { notFound } from "next/navigation";
import ServiceDetailPageView from "@/features/services/components/ServiceDetailPage";
import { getServiceBySlug } from "@/features/services/services";

export const dynamic = "force-dynamic";

export default async function WeddingPlannerPage() {
  const service = await getServiceBySlug("wedding-planner");
  if (!service) notFound();
  return <ServiceDetailPageView service={service} />;
}