import AchievementsAdmin from "@/admin/components/AchievementsAdmin";
import { getAchievementsData } from "@/features/achievements/achievements";

export default async function AdminAchievementsPage() {
  const initialData = await getAchievementsData(true);
  return <AchievementsAdmin initialData={initialData} />;
}
