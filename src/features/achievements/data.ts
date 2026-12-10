import type { Database } from "@/types/database.types";
import type { ImageAdjustment } from "@/lib/images/adjustment-types";

type CategoryRow =
  Database["public"]["Tables"]["achievement_categories"]["Row"];
type AchievementRow =
  Database["public"]["Tables"]["achievements"]["Row"];
type ImageRow =
  Database["public"]["Tables"]["achievement_images"]["Row"];

export type AchievementCategory = Pick<
  CategoryRow,
  "id" | "name" | "slug" | "description" | "is_active" | "sort_order"
> & {
  is_active: boolean;
  sort_order: number;
};

export type AchievementImage = Pick<
  ImageRow,
  | "id"
  | "achievement_id"
  | "image_url"
  | "cloudinary_public_id"
  | "alt_text"
  | "sort_order"
> & {
  sort_order: number;
  image_adjustments?: ImageAdjustment | null;
};

export type Achievement = Pick<
  AchievementRow,
  | "id"
  | "category_id"
  | "title"
  | "description"
  | "supporting_text"
  | "recognition_details"
  | "awarding_body"
  | "recipient_name"
  | "achievement_date"
  | "year"
  | "cover_image_url"
  | "cloudinary_public_id"
  | "is_featured"
  | "is_published"
  | "sort_order"
> & {
  category_id: string | null;
  is_featured: boolean;
  is_published: boolean;
  sort_order: number;
  category_name: string | null;
  images: AchievementImage[];
  image_adjustments?: ImageAdjustment | null;
};

export type AchievementsPageData = {
  categories: AchievementCategory[];
  achievements: Achievement[];
};

export type AchievementGalleryPhoto = {
  id: string;
  achievement_id: string;
  achievement_title: string;
  category_id: string | null;
  category_name: string | null;
  image_url: string;
  alt_text: string;
  caption: string | null;
  sort_order: number;
  image_adjustments?: ImageAdjustment | null;
};

export function achievementGalleryPhotos(
  achievements: Achievement[],
): AchievementGalleryPhoto[] {
  return achievements.flatMap((achievement) => {
    if (achievement.images.length > 0) {
      return achievement.images.map((image) => ({
        id: image.id,
        achievement_id: achievement.id,
        achievement_title: achievement.title,
        category_id: achievement.category_id,
        category_name: achievement.category_name,
        image_url: image.image_url,
        alt_text: image.alt_text || achievement.title,
        caption: achievement.awarding_body,
        sort_order: image.sort_order,
        image_adjustments: image.image_adjustments,
      }));
    }

    if (achievement.cover_image_url) {
      return [
        {
          id: `cover-${achievement.id}`,
          achievement_id: achievement.id,
          achievement_title: achievement.title,
          category_id: achievement.category_id,
          category_name: achievement.category_name,
          image_url: achievement.cover_image_url,
          alt_text: achievement.title,
          caption: achievement.awarding_body,
          sort_order: achievement.sort_order,
          image_adjustments: achievement.image_adjustments,
        },
      ];
    }

    return [];
  });
}
