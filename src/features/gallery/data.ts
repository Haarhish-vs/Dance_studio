import "server-only";

import type { Database } from "@/types/database.types";
import { createAdminClient } from "@/lib/supabase/admin";
import { executeSupabaseQuery } from "@/lib/supabase/query";
import { getImageAdjustmentMap } from "@/lib/images/adjustment-data";
import { getImageAdjustment, type ImageAdjustment } from "@/lib/images/adjustment-types";

type CategoryRow = Database["public"]["Tables"]["gallery_categories"]["Row"];
type ItemRow = Database["public"]["Tables"]["gallery_items"]["Row"];

export type GalleryCategory = Pick<
  CategoryRow,
  "id" | "name" | "slug" | "description" | "is_active" | "sort_order"
> & {
  is_active: boolean;
  sort_order: number;
};

export type GalleryItem = Pick<
  ItemRow,
  | "id"
  | "category_id"
  | "title"
  | "description"
  | "image_url"
  | "cloudinary_public_id"
  | "alt_text"
  | "is_featured"
  | "is_published"
  | "sort_order"
> & {
  category_id: string | null;
  is_featured: boolean;
  is_published: boolean;
  sort_order: number;
  category_name: string | null;
  image_adjustments?: ImageAdjustment | null;
};

export type GalleryPageData = {
  categories: GalleryCategory[];
  items: GalleryItem[];
};

export async function getGalleryData(
  includeUnpublished = false,
): Promise<GalleryPageData> {
  const supabase = createAdminClient();
  const [categoryRows, itemRows] = await Promise.all([
    executeSupabaseQuery(
      supabase
        .from("gallery_categories")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true }),
    ),
    executeSupabaseQuery(
      supabase
        .from("gallery_items")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
    ),
  ]);

  const categories = (categoryRows as CategoryRow[])
    .filter((category) => includeUnpublished || category.is_active === true)
    .map(
      (category): GalleryCategory => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
        description: category.description,
        is_active: category.is_active ?? false,
        sort_order: category.sort_order ?? 0,
      }),
    );
  const categoryById = new Map(
    categories.map((category) => [category.id, category]),
  );
  const adjustmentMap = await getImageAdjustmentMap(
    supabase,
    (itemRows as ItemRow[]).map((item) => ({
      cloudinaryPublicId: item.cloudinary_public_id,
      placementKey: "gallery.photo",
    })),
  );
  const items = (itemRows as ItemRow[])
    .filter(
      (item) =>
        includeUnpublished ||
        (item.is_published === true &&
          item.category_id !== null &&
          categoryById.has(item.category_id)),
    )
    .map(
      (item): GalleryItem => ({
        id: item.id,
        category_id: item.category_id,
        title: item.title,
        description: item.description,
        image_url: item.image_url,
        cloudinary_public_id: item.cloudinary_public_id,
        alt_text: item.alt_text,
        is_featured: item.is_featured ?? false,
        is_published: item.is_published ?? false,
        sort_order: item.sort_order ?? 0,
        category_name: item.category_id
          ? (categoryById.get(item.category_id)?.name ?? null)
          : null,
        image_adjustments: getImageAdjustment(
          adjustmentMap,
          item.cloudinary_public_id,
          "gallery.photo",
        ),
      }),
    );

  return { categories, items };
}
