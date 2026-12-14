import type { Database, Json } from "@/types/database.types";
import type { ImageAdjustment } from "@/lib/images/adjustment-types";

type CategoryRow = Database["public"]["Tables"]["service_categories"]["Row"];
type ServiceRow = Database["public"]["Tables"]["services"]["Row"];
type ImageRow = Database["public"]["Tables"]["service_images"]["Row"];
type AchievementRow = Database["public"]["Tables"]["achievements"]["Row"];
type AchievementImageRow =
  Database["public"]["Tables"]["achievement_images"]["Row"];

export const HOME_SERVICE_CATEGORY_SLUG = "homepage";
export const MANAGED_SERVICE_CATEGORY_PREFIX = "sri-abinayas-";

export type ServiceCategory = Omit<
  Pick<
    CategoryRow,
    | "id"
    | "name"
    | "slug"
    | "description"
    | "image_url"
    | "cloudinary_public_id"
    | "is_active"
    | "sort_order"
  >,
  "is_active" | "sort_order"
> & {
  is_active: boolean;
  sort_order: number;
  image_adjustments?: ImageAdjustment | null;
};

export type ServiceImage = Omit<
  Pick<
    ImageRow,
    | "id"
    | "service_id"
    | "image_url"
    | "cloudinary_public_id"
    | "alt_text"
    | "is_primary"
    | "sort_order"
  >,
  "is_primary" | "sort_order"
> & {
  is_primary: boolean;
  sort_order: number;
  image_adjustments?: ImageAdjustment | null;
};

export type AchievementImage = Pick<
  AchievementImageRow,
  "id" | "achievement_id" | "image_url" | "cloudinary_public_id" | "alt_text" | "sort_order"
> & {
  sort_order: number;
  image_adjustments?: ImageAdjustment | null;
};

export type ServiceAchievement = Omit<
  Pick<
    AchievementRow,
    | "id"
    | "service_id"
    | "title"
    | "description"
    | "awarding_body"
    | "recipient_name"
    | "achievement_date"
    | "year"
    | "cover_image_url"
    | "cloudinary_public_id"
    | "is_featured"
    | "is_published"
    | "sort_order"
  >,
  "is_featured" | "is_published" | "sort_order"
> & {
  is_featured: boolean;
  is_published: boolean;
  sort_order: number;
  images: AchievementImage[];
  image_adjustments?: ImageAdjustment | null;
};

export type ServiceItem = Omit<
  Pick<
    ServiceRow,
    | "id"
    | "category_id"
    | "name"
    | "slug"
    | "short_description"
    | "hero_description"
    | "description"
    | "learning_details"
    | "feature_highlights"
    | "benefits"
    | "seo_title"
    | "seo_description"
    | "cover_image_url"
    | "cover_image_alt"
    | "cloudinary_public_id"
    | "about_image_url"
    | "about_image_alt"
    | "about_cloudinary_public_id"
    | "is_featured"
    | "is_published"
    | "sort_order"
  >,
  "is_featured" | "is_published" | "sort_order"
> & {
  category_name: string;
  category_slug: string;
  is_featured: boolean;
  is_published: boolean;
  sort_order: number;
  images: ServiceImage[];
  feature_highlights: string[];
  benefits: string[];
  achievements: ServiceAchievement[];
  image_adjustments?: ImageAdjustment | null;
  about_image_adjustments?: ImageAdjustment | null;
};

export type ServicesPageData = {
  categories: ServiceCategory[];
  services: ServiceItem[];
};

export function isManagedServiceCategory(slug: string) {
  return (
    slug === HOME_SERVICE_CATEGORY_SLUG ||
    slug.startsWith(MANAGED_SERVICE_CATEGORY_PREFIX)
  );
}

export function serviceCategoryHref(slug: string) {
  return `/services/category/${encodeURIComponent(slug)}`;
}

export function serviceHref(slug: string) {
  switch (slug) {
    case "wedding-planner":
      return "/wedding-planner";
    case "fancy-dress-rental":
      return "/fancy-dress";
    case "bharatham-costumes":
      return "/bharatham-costumes";
    case "software-digital-solutions":
      return "/software-digital-solutions";
    default:
      return `/services/${encodeURIComponent(slug)}`;
  }
}

export function parseFeatureHighlights(value: Json): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

export function serviceLearningItems(learningDetails: string | null) {
  return (learningDetails ?? "")
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}
