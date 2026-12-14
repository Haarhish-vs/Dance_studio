import "server-only";

import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { executeSupabaseQuery } from "@/lib/supabase/query";
import { getImageAdjustmentMap } from "@/lib/images/adjustment-data";
import { getImageAdjustment } from "@/lib/images/adjustment-types";
import {
  DEFAULT_WEDDING_CONTENT,
  mapWeddingContent,
  type WeddingPlannerData,
} from "@/features/wedding/data";
import type { Database } from "@/types/database.types";

type ContentRow =
  Database["public"]["Tables"]["wedding_planner_content"]["Row"];
type CategoryRow =
  Database["public"]["Tables"]["wedding_service_categories"]["Row"];
type ServiceRow = Database["public"]["Tables"]["wedding_services"]["Row"];
type ImageRow =
  Database["public"]["Tables"]["wedding_service_images"]["Row"];
type HighlightRow =
  Database["public"]["Tables"]["wedding_planner_highlights"]["Row"];

const CONTENT_COLUMNS =
  "id, hero_title, hero_subtitle, hero_description, hero_image_url, hero_cloudinary_public_id, hero_highlights, services_heading, services_description, highlights_heading, why_heading, why_items, cta_heading, cta_description, cta_button_text, section_visibility";
const CATEGORY_COLUMNS =
  "id, name, slug, description, is_active, sort_order";
const SERVICE_COLUMNS =
  "id, category_id, name, slug, short_description, description, cover_image_url, cloudinary_public_id, is_featured, is_published, sort_order";
const IMAGE_COLUMNS =
  "id, wedding_service_id, image_url, cloudinary_public_id, alt_text, is_primary, sort_order";
const HIGHLIGHT_COLUMNS =
  "id, image_url, cloudinary_public_id, alt_text, caption, sort_order, is_published";

const loadWeddingPlannerData = cache(async (
  includeUnpublished = false,
): Promise<WeddingPlannerData> => {
  const supabase = createAdminClient();
  const [contentRow, categoryRows, allServiceRows, allHighlightRows] =
    await Promise.all([
      executeSupabaseQuery(
        supabase
          .from("wedding_planner_content")
          .select(CONTENT_COLUMNS)
          .eq("id", true)
          .maybeSingle(),
      ),
      executeSupabaseQuery(
        supabase
          .from("wedding_service_categories")
          .select(CATEGORY_COLUMNS)
          .order("sort_order", { ascending: true })
          .order("name", { ascending: true }),
      ),
      executeSupabaseQuery(
        supabase
          .from("wedding_services")
          .select(SERVICE_COLUMNS)
          .order("sort_order", { ascending: true })
          .order("name", { ascending: true }),
      ),
      executeSupabaseQuery(
        supabase
          .from("wedding_planner_highlights")
          .select(HIGHLIGHT_COLUMNS)
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: true }),
      ),
    ]);

  const categories = (categoryRows as CategoryRow[])
    .filter((category) => includeUnpublished || category.is_active)
    .map((category) => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      is_active: category.is_active,
      sort_order: category.sort_order,
    }));

  const categoryIds = new Set(categories.map((category) => category.id));
  const services = (allServiceRows as ServiceRow[]).filter(
    (service) =>
      (includeUnpublished || service.is_published === true) &&
      (!service.category_id ||
        includeUnpublished ||
        categoryIds.has(service.category_id)),
  );
  const serviceIds = services.map((service) => service.id);
  const imageRows = serviceIds.length
    ? await executeSupabaseQuery(
        supabase
          .from("wedding_service_images")
          .select(IMAGE_COLUMNS)
          .in("wedding_service_id", serviceIds)
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: true }),
      )
    : [];
  const adjustmentMap = await getImageAdjustmentMap(supabase, [
    {
      cloudinaryPublicId: contentRow?.hero_cloudinary_public_id ?? null,
      placementKey: "wedding.hero",
    },
    ...services.map((service) => ({
      cloudinaryPublicId: service.cloudinary_public_id,
      placementKey: "wedding.service" as const,
    })),
    ...(imageRows as ImageRow[]).map((image) => ({
      cloudinaryPublicId: image.cloudinary_public_id,
      placementKey: "wedding.gallery" as const,
    })),
    ...(allHighlightRows as HighlightRow[]).map((highlight) => ({
      cloudinaryPublicId: highlight.cloudinary_public_id,
      placementKey: "wedding.highlight" as const,
    })),
  ]);
  const imagesByService = new Map<string, ImageRow[]>();
  for (const image of imageRows as ImageRow[]) {
    const images = imagesByService.get(image.wedding_service_id) ?? [];
    images.push(image);
    imagesByService.set(image.wedding_service_id, images);
  }

  const categoriesById = new Map(
    categories.map((category) => [category.id, category.name]),
  );

  return {
    content: contentRow
      ? {
          ...mapWeddingContent(contentRow as ContentRow),
          hero_image_adjustments: getImageAdjustment(
            adjustmentMap,
            contentRow.hero_cloudinary_public_id,
            "wedding.hero",
          ),
        }
      : DEFAULT_WEDDING_CONTENT,
    categories,
    services: services.map((service) => ({
      id: service.id,
      category_id: service.category_id,
      name: service.name,
      slug: service.slug,
      short_description: service.short_description,
      description: service.description,
      cover_image_url: service.cover_image_url,
      cloudinary_public_id: service.cloudinary_public_id,
      is_featured: service.is_featured ?? false,
      is_published: service.is_published ?? false,
      sort_order: service.sort_order ?? 0,
      category_name: service.category_id
        ? categoriesById.get(service.category_id) ?? null
        : null,
      image_adjustments: getImageAdjustment(
        adjustmentMap,
        service.cloudinary_public_id,
        "wedding.service",
      ),
      images: (imagesByService.get(service.id) ?? []).map((image) => ({
        id: image.id,
        wedding_service_id: image.wedding_service_id,
        image_url: image.image_url,
        cloudinary_public_id: image.cloudinary_public_id,
        alt_text: image.alt_text,
        is_primary: image.is_primary ?? false,
        sort_order: image.sort_order ?? 0,
        image_adjustments: getImageAdjustment(
          adjustmentMap,
          image.cloudinary_public_id,
          "wedding.gallery",
        ),
      })),
    })),
    highlights: (allHighlightRows as HighlightRow[])
      .filter((highlight) => includeUnpublished || highlight.is_published)
      .map((highlight) => ({
        id: highlight.id,
        image_url: highlight.image_url,
        cloudinary_public_id: highlight.cloudinary_public_id,
        alt_text: highlight.alt_text,
        caption: highlight.caption,
        sort_order: highlight.sort_order,
        is_published: highlight.is_published,
        image_adjustments: getImageAdjustment(
          adjustmentMap,
          highlight.cloudinary_public_id,
          "wedding.highlight",
        ),
      })),
  };
});

export function getWeddingPlannerData(includeUnpublished = false) {
  return loadWeddingPlannerData(includeUnpublished);
}
