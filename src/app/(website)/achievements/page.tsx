import AchievementsPage from "@/features/achievements/components/AchievementsPage";
import { getAchievementsData } from "@/features/achievements/achievements";
import { createPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const data = await getAchievementsData();
  const firstAchievement = data.achievements[0];
  return createPageMetadata({
    title: "Achievements & Recognitions",
    description:
      firstAchievement?.description ||
      "Explore the awards, certificates and memories shared by Sri Abinayas.",
    path: "/achievements",
    image: firstAchievement?.cover_image_url,
    imageAlt: firstAchievement?.title,
  });
}

export default async function AchievementsRoute() {
  const data = await getAchievementsData();
  return <AchievementsPage data={data} />;
}