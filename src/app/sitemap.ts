import "server-only";

import type { MetadataRoute } from "next";
import { serviceHref, isManagedServiceCategory } from "@/features/services/data";
import { extractYouTubeVideoId } from "@/features/videos/youtube";
import { ABOUT_SECTION_DEFINITIONS } from "@/features/about/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { executeSupabaseQuery } from "@/lib/supabase/query";
import { PRODUCTION_SITE_ORIGIN } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

type UpdatedRow = {
  updated_at: string | null;
};

function validDate(value: string | null) {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = createAdminClient();
  const [
    allServiceCategories,
    costumeCategories,
    achievementCategories,
    galleryCategories,
    videoCategories,
    weddingCategories,
    aboutSections,
  ] = await Promise.all([
    executeSupabaseQuery(
      supabase
        .from("service_categories")
        .select("id, slug, updated_at")
        .eq("is_active", true),
    ),
    executeSupabaseQuery(
      supabase
        .from("costume_categories")
        .select("id, slug, collection_type, updated_at")
        .eq("is_active", true),
    ),
    executeSupabaseQuery(
      supabase
        .from("achievement_categories")
        .select("id, updated_at")
        .eq("is_active", true),
    ),
    executeSupabaseQuery(
      supabase
        .from("gallery_categories")
        .select("id, updated_at")
        .eq("is_active", true),
    ),
    executeSupabaseQuery(
      supabase
        .from("video_categories")
        .select("id, updated_at")
        .eq("is_active", true),
    ),
    executeSupabaseQuery(
      supabase
        .from("wedding_service_categories")
        .select("id, updated_at")
        .eq("is_active", true),
    ),
    executeSupabaseQuery(
      supabase
        .from("homepage_sections")
        .select("updated_at")
        .eq("is_visible", true)
        .in(
          "section_key",
          ABOUT_SECTION_DEFINITIONS.map(({ key }) => key),
        ),
    ),
  ]);

  if (
    allServiceCategories === null ||
    costumeCategories === null ||
    achievementCategories === null ||
    galleryCategories === null ||
    videoCategories === null ||
    weddingCategories === null ||
    aboutSections === null
  ) {
    throw new Error("Supabase returned incomplete sitemap category data.");
  }

  const serviceCategories = allServiceCategories.filter((category) =>
    isManagedServiceCategory(category.slug),
  );
  const serviceCategoryIds = serviceCategories.map((category) => category.id);
  const costumeCategoryIds = costumeCategories.map((category) => category.id);
  const achievementCategoryIds = achievementCategories.map(
    (category) => category.id,
  );
  const galleryCategoryIds = galleryCategories.map((category) => category.id);
  const videoCategoryIds = videoCategories.map((category) => category.id);
  const weddingCategoryIds = weddingCategories.map((category) => category.id);

  const [
    services,
    costumes,
    achievements,
    galleryItems,
    videos,
    weddingServices,
  ] = await Promise.all([
    serviceCategoryIds.length
      ? executeSupabaseQuery(
          supabase
            .from("services")
            .select("slug, category_id, updated_at")
            .in("category_id", serviceCategoryIds)
            .eq("is_published", true),
        )
      : [],
    costumeCategoryIds.length
      ? executeSupabaseQuery(
          supabase
            .from("costumes")
            .select("slug, category_id, updated_at")
            .in("category_id", costumeCategoryIds)
            .eq("is_published", true),
        )
      : [],
    achievementCategoryIds.length
      ? executeSupabaseQuery(
          supabase
            .from("achievements")
            .select("updated_at")
            .in("category_id", achievementCategoryIds)
            .eq("is_published", true),
        )
      : [],
    galleryCategoryIds.length
      ? executeSupabaseQuery(
          supabase
            .from("gallery_items")
            .select("updated_at")
            .in("category_id", galleryCategoryIds)
            .eq("is_published", true),
        )
      : [],
    videoCategoryIds.length
      ? executeSupabaseQuery(
          supabase
            .from("videos")
            .select("updated_at, youtube_url")
            .in("category_id", videoCategoryIds)
            .eq("is_published", true),
        )
      : [],
    executeSupabaseQuery(
      supabase
        .from("wedding_services")
        .select("updated_at, category_id")
        .eq("is_published", true),
    ),
  ]);

  if (
    services === null ||
    costumes === null ||
    achievements === null ||
    galleryItems === null ||
    videos === null ||
    weddingServices === null
  ) {
    throw new Error("Supabase returned incomplete sitemap content data.");
  }

  const activeServiceCategoryById = new Map(
    serviceCategories.map((category) => [category.id, category]),
  );
  const visibleServices = services.filter((service) =>
    activeServiceCategoryById.has(service.category_id),
  );
  const publishedCostumes = costumes.filter((costume) =>
    costumeCategoryIds.includes(costume.category_id),
  );
  const publishedWeddingServices = weddingServices.filter(
    (service) =>
      service.category_id === null ||
      weddingCategoryIds.includes(service.category_id),
  );
  const visibleVideos = videos.filter(
    (video) => extractYouTubeVideoId(video.youtube_url) !== null,
  );

  const entryDates = new Map<string, Date | undefined>();
  const add = (path: string, row?: UpdatedRow) => {
    const url = new URL(path, PRODUCTION_SITE_ORIGIN).toString();
    const date = row ? validDate(row.updated_at) : undefined;
    const existing = entryDates.get(url);
    if (!existing || (date && date > existing)) entryDates.set(url, date);
  };

  add("/");
  add("/contact");
  if (aboutSections.length) add("/about", aboutSections[0]);
  if (visibleServices.length) add("/services");
  if (achievements.length) add("/achievements", achievements[0]);
  if (galleryItems.length) add("/gallery", galleryItems[0]);
  if (visibleVideos.length) add("/videos", visibleVideos[0]);

  const publishedServiceCategoryIds = new Set(
    visibleServices.map((service) => service.category_id),
  );
  for (const category of serviceCategories) {
    if (
      category.slug !== "homepage" &&
      publishedServiceCategoryIds.has(category.id)
    ) {
      add(`/services/category/${category.slug}`, category);
    }
  }
  for (const service of visibleServices) {
    add(serviceHref(service.slug), service);
  }

  for (const category of costumeCategories) {
    const categoryCostumes = publishedCostumes.filter(
      (costume) => costume.category_id === category.id,
    );
    if (!categoryCostumes.length) continue;

    const collectionPath =
      category.collection_type === "fancy_dress"
        ? "/fancy-dress"
        : category.collection_type === "bharatham_costumes"
          ? "/bharatham-costumes"
          : null;
    if (collectionPath) add(collectionPath, category);
    for (const costume of categoryCostumes) {
      if (collectionPath) add(`${collectionPath}/${costume.slug}`, costume);
    }
  }

  if (
    publishedWeddingServices.length &&
    publishedWeddingServices.some((service) =>
      service.category_id === null ||
      weddingCategoryIds.includes(service.category_id),
    )
  ) {
    add("/wedding-planner", publishedWeddingServices[0]);
  }
  const softwareService = visibleServices.find(
    (service) => service.slug === "software-digital-solutions",
  );
  if (softwareService) add("/software-digital-solutions", softwareService);

  return [...entryDates.entries()].map(([url, lastModified]) => ({
    url,
    ...(lastModified ? { lastModified } : {}),
  }));
}
