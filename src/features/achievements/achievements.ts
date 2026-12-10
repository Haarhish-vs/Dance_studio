import "server-only";

import type { Database } from "@/types/database.types";
import type {
  Achievement,
  AchievementCategory,
  AchievementImage,
  AchievementsPageData,
} from "@/features/achievements/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { executeSupabaseQuery } from "@/lib/supabase/query";
import { getImageAdjustmentMap } from "@/lib/images/adjustment-data";
import { getImageAdjustment } from "@/lib/images/adjustment-types";

type CategoryRow =
  Database["public"]["Tables"]["achievement_categories"]["Row"];
type AchievementRow =
  Database["public"]["Tables"]["achievements"]["Row"];
type ImageRow =
  Database["public"]["Tables"]["achievement_images"]["Row"];

const CATEGORY_COLUMNS =
  "id, name, slug, description, is_active, sort_order";
const ACHIEVEMENT_COLUMNS =
  "id, category_id, title, description, supporting_text, recognition_details, awarding_body, recipient_name, achievement_date, year, cover_image_url, cloudinary_public_id, is_featured, is_published, sort_order";
const IMAGE_COLUMNS =
  "id, achievement_id, image_url, cloudinary_public_id, alt_text, sort_order";

export async function getAchievementsData(
  includeUnpublished = false,
): Promise<AchievementsPageData> {
  const supabase = createAdminClient();
  const [categoryRows, achievementRows] = await Promise.all([
    executeSupabaseQuery(
      supabase
        .from("achievement_categories")
        .select(CATEGORY_COLUMNS)
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true }),
    ),
    executeSupabaseQuery(
      supabase
        .from("achievements")
        .select(ACHIEVEMENT_COLUMNS)
        .order("sort_order", { ascending: true })
        .order("year", { ascending: false }),
    ),
  ]);

  const categories = (categoryRows as CategoryRow[])
    .filter((category) => includeUnpublished || category.is_active === true)
    .map(
      (category): AchievementCategory => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
        description: category.description,
        is_active: category.is_active ?? false,
        sort_order: category.sort_order ?? 0,
      }),
    );
  const visibleCategoryIds = new Set(categories.map((category) => category.id));
  const achievements = (achievementRows as AchievementRow[]).filter(
    (achievement) =>
      (includeUnpublished || achievement.is_published === true) &&
      (includeUnpublished ||
        (achievement.category_id !== null &&
          visibleCategoryIds.has(achievement.category_id))),
  );
  const achievementIds = achievements.map((achievement) => achievement.id);
  const imageRows = achievementIds.length
    ? await executeSupabaseQuery(
        supabase
          .from("achievement_images")
          .select(IMAGE_COLUMNS)
          .in("achievement_id", achievementIds)
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: true }),
      )
    : [];
  const adjustmentMap = await getImageAdjustmentMap(supabase, [
    ...achievements.map((achievement) => ({
      cloudinaryPublicId: achievement.cloudinary_public_id,
      placementKey: "achievement.cover" as const,
    })),
    ...(imageRows as ImageRow[]).map((image) => ({
      cloudinaryPublicId: image.cloudinary_public_id,
      placementKey: "achievement.gallery" as const,
    })),
  ]);
  const imagesByAchievement = new Map<string, AchievementImage[]>();
  for (const row of imageRows as ImageRow[]) {
    const images = imagesByAchievement.get(row.achievement_id) ?? [];
    images.push({
      id: row.id,
      achievement_id: row.achievement_id,
      image_url: row.image_url,
      cloudinary_public_id: row.cloudinary_public_id,
      alt_text: row.alt_text,
      sort_order: row.sort_order ?? 0,
      image_adjustments: getImageAdjustment(
        adjustmentMap,
        row.cloudinary_public_id,
        "achievement.gallery",
      ),
    });
    imagesByAchievement.set(row.achievement_id, images);
  }
  const categoryNameById = new Map(
    categories.map((category) => [category.id, category.name]),
  );

  return {
    categories,
    achievements: achievements.map(
      (row): Achievement => ({
        id: row.id,
        category_id: row.category_id,
        title: row.title,
        description: row.description,
        supporting_text: row.supporting_text,
        recognition_details: row.recognition_details,
        awarding_body: row.awarding_body,
        recipient_name: row.recipient_name,
        achievement_date: row.achievement_date,
        year: row.year,
        cover_image_url: row.cover_image_url,
        cloudinary_public_id: row.cloudinary_public_id,
        is_featured: row.is_featured ?? false,
        is_published: row.is_published ?? false,
        sort_order: row.sort_order ?? 0,
        image_adjustments: getImageAdjustment(
          adjustmentMap,
          row.cloudinary_public_id,
          "achievement.cover",
        ),
        category_name: row.category_id
          ? categoryNameById.get(row.category_id) ?? null
          : null,
        images: imagesByAchievement.get(row.id) ?? [],
      }),
    ),
  };
}
