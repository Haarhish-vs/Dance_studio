import WeddingPlannerView from "@/features/wedding/components/WeddingPlannerPage";
import { getWeddingPlannerData } from "@/features/wedding/wedding";

export const dynamic = "force-dynamic";

export default async function WeddingPlannerPage() {
  const data = await getWeddingPlannerData();
  return <WeddingPlannerView data={data} />;
}