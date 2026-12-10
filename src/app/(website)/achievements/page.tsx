import AchievementsPage from "@/features/achievements/components/AchievementsPage";
import { getAchievementsData } from "@/features/achievements/achievements";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Achievements & Recognitions | Sri Abinayas",
  description:
    "Explore the awards, certificates and memories shared by Sri Abinayas.",
};

export default async function AchievementsRoute() {
  const data = await getAchievementsData();
  return <AchievementsPage data={data} />;
}