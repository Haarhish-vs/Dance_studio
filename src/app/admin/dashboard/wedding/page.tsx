import WeddingPlannerAdmin from "@/admin/components/WeddingPlannerAdmin";
import { getWeddingPlannerData } from "@/features/wedding/wedding";

export const dynamic = "force-dynamic";

export default async function AdminWeddingPlannerPage() {
  const initialData = await getWeddingPlannerData(true);
  return <WeddingPlannerAdmin initialData={initialData} />;
}
