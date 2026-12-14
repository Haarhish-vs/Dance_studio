import "server-only";

import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { executeSupabaseQuery } from "@/lib/supabase/query";
import { getImageAdjustmentMap } from "@/lib/images/adjustment-data";
import {
  getImageAdjustment,
  type ImageAdjustment,
} from "@/lib/images/adjustment-types";
import {
  isManagedServiceCategory,
  type ServiceAchievement,
  type ServiceCategory,
  type ServiceImage,
  type ServiceItem,
  type ServicesPageData,
} from "@/features/services/data";
import type { Database } from "@/types/database.types";

type CategoryRow = Database["public"]["Tables"]["service_categories"]["Row"];
type ServiceRow = Database["public"]["Tables"]["services"]["Row"];
type ImageRow = Database["public"]["Tables"]["service_images"]["Row"];
type AchievementRow = Database["public"]["Tables"]["achievements"]["Row"];
type AchievementImageRow =
  Database["public"]["Tables"]["achievement_images"]["Row"];

const CATEGORY_COLUMNS =
  "id, name, slug, description, image_url, cloudinary_public_id, is_active, sort_order";
const SERVICE_COLUMNS =
  "id, category_id, name, slug, short_description, hero_description, description, learning_details, feature_highlights, benefits, seo_title, seo_description, cover_image_url, cover_image_alt, cloudinary_public_id, about_image_url, about_image_alt, about_cloudinary_public_id, is_featured, is_published, sort_order";
const IMAGE_COLUMNS =
  "id, service_id, image_url, cloudinary_public_id, alt_text, is_primary, sort_order";
const ACHIEVEMENT_COLUMNS =
  "id, service_id, title, description, awarding_body, recipient_name, achievement_date, year, cover_image_url, cloudinary_public_id, is_featured, is_published, sort_order";
const ACHIEVEMENT_IMAGE_COLUMNS =
  "id, achievement_id, image_url, cloudinary_public_id, alt_text, sort_order";

function mapCategory(
  row: CategoryRow,
  imageAdjustments: ImageAdjustment | null,
): ServiceCategory {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    image_url: row.image_url,
    cloudinary_public_id: row.cloudinary_public_id,
    is_active: row.is_active ?? false,
    sort_order: row.sort_order ?? 0,
    image_adjustments: imageAdjustments,
  };
}

function mapImage(
  row: ImageRow,
  imageAdjustments: ImageAdjustment | null,
): ServiceImage {
  return {
    id: row.id,
    service_id: row.service_id,
    image_url: row.image_url,
    cloudinary_public_id: row.cloudinary_public_id,
    alt_text: row.alt_text,
    is_primary: row.is_primary ?? false,
    sort_order: row.sort_order ?? 0,
    image_adjustments: imageAdjustments,
  };
}

function mapAchievementImage(
  row: AchievementImageRow,
  imageAdjustments: ImageAdjustment | null,
): ServiceAchievement["images"][number] {
  return {
    id: row.id,
    achievement_id: row.achievement_id,
    image_url: row.image_url,
    cloudinary_public_id: row.cloudinary_public_id,
    alt_text: row.alt_text,
    sort_order: row.sort_order ?? 0,
    image_adjustments: imageAdjustments,
  };
}

function mapAchievement(
  row: AchievementRow,
  images: ServiceAchievement["images"],
  imageAdjustments: ImageAdjustment | null,
): ServiceAchievement {
  return {
    id: row.id,
    service_id: row.service_id,
    title: row.title,
    description: row.description,
    awarding_body: row.awarding_body,
    recipient_name: row.recipient_name,
    achievement_date: row.achievement_date,
    year: row.year,
    cover_image_url: row.cover_image_url,
    cloudinary_public_id: row.cloudinary_public_id,
    is_featured: row.is_featured ?? false,
    is_published: row.is_published ?? false,
    sort_order: row.sort_order ?? 0,
    images,
    image_adjustments: imageAdjustments,
  };
}

function mapService(
  row: ServiceRow,
  categoryName: string,
  categorySlug: string,
  images: ServiceImage[],
  achievements: ServiceAchievement[],
  imageAdjustments: ImageAdjustment | null,
  aboutImageAdjustments: ImageAdjustment | null,
): ServiceItem {
  return {
    id: row.id,
    category_id: row.category_id,
    category_name: categoryName,
    category_slug: categorySlug,
    name: row.name,
    slug: row.slug,
    short_description: row.short_description,
    hero_description: row.hero_description,
    description: row.description,
    learning_details: row.learning_details,
    feature_highlights: Array.isArray(row.feature_highlights)
      ? row.feature_highlights.filter(
          (item): item is string => typeof item === "string",
        )
      : [],
    benefits: row.benefits ?? [],
    seo_title: row.seo_title,
    seo_description: row.seo_description,
    cover_image_url: row.cover_image_url,
    cover_image_alt: row.cover_image_alt,
    cloudinary_public_id: row.cloudinary_public_id,
    about_image_url: row.about_image_url,
    about_image_alt: row.about_image_alt,
    about_cloudinary_public_id: row.about_cloudinary_public_id,
    is_featured: row.is_featured ?? false,
    is_published: row.is_published ?? false,
    sort_order: row.sort_order ?? 0,
    images,
    achievements,
    image_adjustments: imageAdjustments,
    about_image_adjustments: aboutImageAdjustments,
  };
}

async function loadServices(
  includeUnpublished: boolean,
): Promise<ServicesPageData> {
  const supabase = createAdminClient();
  const categoryRows = await executeSupabaseQuery(
    supabase
      .from("service_categories")
      .select(CATEGORY_COLUMNS)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
  );

  if (!categoryRows) {
    throw new Error("Supabase returned incomplete service categories.");
  }

  const rawCategories = (categoryRows as CategoryRow[])
    .filter((category) => isManagedServiceCategory(category.slug))
    .filter((category) => includeUnpublished || category.is_active);

  if (!rawCategories.length) {
    return { categories: [], services: [] };
  }

  const categoryIds = rawCategories.map((category) => category.id);
  const serviceRows = await executeSupabaseQuery(
    supabase
      .from("services")
      .select(SERVICE_COLUMNS)
      .in("category_id", categoryIds)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
  );

  if (!serviceRows) {
    throw new Error("Supabase returned incomplete services.");
  }

  const visibleServices = (serviceRows as ServiceRow[]).filter(
    (service) => includeUnpublished || service.is_published === true,
  );
  const [imageRows, achievementRows] = visibleServices.length
    ? await Promise.all([
        executeSupabaseQuery(
          supabase
            .from("service_images")
            .select(IMAGE_COLUMNS)
            .in(
              "service_id",
              visibleServices.map((service) => service.id),
            )
            .order("sort_order", { ascending: true })
            .order("created_at", { ascending: true }),
        ),
        executeSupabaseQuery(
          supabase
            .from("achievements")
            .select(ACHIEVEMENT_COLUMNS)
            .in(
              "service_id",
              visibleServices.map((service) => service.id),
            )
            .order("sort_order", { ascending: true })
            .order("created_at", { ascending: true }),
        ),
      ])
    : [[], []];

  if (!imageRows) {
    throw new Error("Supabase returned incomplete service images.");
  }
  if (!achievementRows) {
    throw new Error("Supabase returned incomplete service achievements.");
  }

  const visibleAchievements = (achievementRows as AchievementRow[]).filter(
    (achievement) =>
      includeUnpublished || achievement.is_published === true,
  );
  const achievementImageRows = visibleAchievements.length
    ? await executeSupabaseQuery(
        supabase
          .from("achievement_images")
          .select(ACHIEVEMENT_IMAGE_COLUMNS)
          .in(
            "achievement_id",
            visibleAchievements.map((achievement) => achievement.id),
          )
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: true }),
      )
    : [];
  if (!achievementImageRows) {
    throw new Error("Supabase returned incomplete achievement images.");
  }

  const adjustmentMap = await getImageAdjustmentMap(supabase, [
    ...rawCategories.map((category) => ({
      cloudinaryPublicId: category.cloudinary_public_id,
      placementKey: "service.category" as const,
    })),
    ...visibleServices.flatMap((service) => [
      {
        cloudinaryPublicId: service.cloudinary_public_id,
        placementKey: "service.cover" as const,
      },
      {
        cloudinaryPublicId: service.about_cloudinary_public_id,
        placementKey: "service.about" as const,
      },
    ]),
    ...(imageRows as ImageRow[]).map((image) => ({
      cloudinaryPublicId: image.cloudinary_public_id,
      placementKey: "service.gallery" as const,
    })),
    ...visibleAchievements.map((achievement) => ({
      cloudinaryPublicId: achievement.cloudinary_public_id,
      placementKey: "achievement.cover" as const,
    })),
    ...(achievementImageRows as AchievementImageRow[]).map((image) => ({
      cloudinaryPublicId: image.cloudinary_public_id,
      placementKey: "achievement.gallery" as const,
    })),
  ]);
  const categories = rawCategories.map((category) =>
    mapCategory(
      category,
      getImageAdjustment(
        adjustmentMap,
        category.cloudinary_public_id,
        "service.category",
      ),
    ),
  );
  const categoryById = new Map(
    categories.map((category) => [category.id, category]),
  );

  const imagesByService = new Map<string, ServiceImage[]>();
  for (const row of imageRows as ImageRow[]) {
    const images = imagesByService.get(row.service_id) ?? [];
    images.push(
      mapImage(
        row,
        getImageAdjustment(
          adjustmentMap,
          row.cloudinary_public_id,
          "service.gallery",
        ),
      ),
    );
    imagesByService.set(row.service_id, images);
  }

  const achievementImagesByAchievement = new Map<
    string,
    ServiceAchievement["images"]
  >();
  for (const row of achievementImageRows as AchievementImageRow[]) {
    const images = achievementImagesByAchievement.get(row.achievement_id) ?? [];
    images.push(
      mapAchievementImage(
        row,
        getImageAdjustment(
          adjustmentMap,
          row.cloudinary_public_id,
          "achievement.gallery",
        ),
      ),
    );
    achievementImagesByAchievement.set(row.achievement_id, images);
  }

  const achievementsByService = new Map<string, ServiceAchievement[]>();
  for (const row of visibleAchievements) {
    if (!row.service_id) continue;
    const achievements = achievementsByService.get(row.service_id) ?? [];
    achievements.push(
      mapAchievement(
        row,
        achievementImagesByAchievement.get(row.id) ?? [],
        getImageAdjustment(
          adjustmentMap,
          row.cloudinary_public_id,
          "achievement.cover",
        ),
      ),
    );
    achievementsByService.set(row.service_id, achievements);
  }

  const services = visibleServices.map((service) => {
    const category = categoryById.get(service.category_id);
    return mapService(
      service,
      category?.name ?? "Services",
      category?.slug ?? "",
      imagesByService.get(service.id) ?? [],
      achievementsByService.get(service.id) ?? [],
      getImageAdjustment(
        adjustmentMap,
        service.cloudinary_public_id,
        "service.cover",
      ),
      getImageAdjustment(
        adjustmentMap,
        service.about_cloudinary_public_id,
        "service.about",
      ),
    );
  });

  return {
    categories,
    services,
  };
}

const getPublishedServicesPageData = cache(() => loadServices(false));

export function getServicesPageData() {
  return getPublishedServicesPageData();
}

export function getServicesEditorData() {
  return loadServices(true);
}

export const getServiceBySlug = cache(async (slug: string) => {
  const data = await getServicesPageData();
  return (
    data.services.find((service) => service.slug === slug) ?? null
  );
});

export const getServiceCategoryBySlug = cache(async (slug: string) => {
  const data = await getServicesPageData();
  const category = data.categories.find(
    (item) => item.slug === slug && item.slug !== "homepage",
  );
  if (!category) return null;

  return {
    category,
    services: data.services.filter(
      (service) => service.category_id === category.id,
    ),
  };
});

export async function getServicesCategorySummary() {
  const data = await getServicesPageData();
  return data.categories[0] ?? null;
}
