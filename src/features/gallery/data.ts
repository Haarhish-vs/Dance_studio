import "server-only";

import type { Database } from "@/types/database.types";
import { createAdminClient } from "@/lib/supabase/admin";
import { executeSupabaseQuery } from "@/lib/supabase/query";
import { SupabaseQueryError } from "@/lib/supabase/query";
import { getImageAdjustmentMap } from "@/lib/images/adjustment-data";
import { getImageAdjustment, type ImageAdjustment } from "@/lib/images/adjustment-types";

type CategoryRow = Database["public"]["Tables"]["gallery_categories"]["Row"];
type ItemRow = Database["public"]["Tables"]["gallery_items"]["Row"];

const CATEGORY_COLUMNS =
  "id, name, slug, description, is_active, sort_order";
const ITEM_COLUMNS =
  "id, category_id, title, description, image_url, cloudinary_public_id, alt_text, is_featured, is_published, sort_order";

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
  pagination?: {
    page: number;
    page_size: number;
    total_items: number;
  };
};

export type GalleryPageOptions = {
  page: number;
  pageSize: 10 | 20 | 50;
  categoryId?: string;
  search?: string;
};

export async function getGalleryData(
  includeUnpublished = false,
  pageOptions?: GalleryPageOptions,
): Promise<GalleryPageData> {
  const supabase = createAdminClient();
  const categoryRows = await executeSupabaseQuery(
    supabase
      .from("gallery_categories")
      .select(CATEGORY_COLUMNS)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
  );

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
  const categoryIds = categories.map((category) => category.id);
  if (!includeUnpublished && categoryIds.length === 0) {
    return {
      categories,
      items: [],
      ...(pageOptions
        ? {
            pagination: {
              page: pageOptions.page,
              page_size: pageOptions.pageSize,
              total_items: 0,
            },
          }
        : {}),
    };
  }

  let itemsQuery = supabase
    .from("gallery_items")
    .select(ITEM_COLUMNS, pageOptions ? { count: "exact" } : undefined)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (!includeUnpublished) {
    itemsQuery = itemsQuery
      .eq("is_published", true)
      .in("category_id", categoryIds);
  }
  if (pageOptions?.categoryId) {
    itemsQuery = itemsQuery.eq("category_id", pageOptions.categoryId);
  }
  const search = pageOptions?.search?.trim();
  if (search) {
    itemsQuery = itemsQuery.ilike("title", `%${search}%`);
  }

  let totalItems: number | null = null;
  let itemRows: ItemRow[];
  if (pageOptions) {
    const from = (pageOptions.page - 1) * pageOptions.pageSize;
    const { data, error, count } = await itemsQuery.range(
      from,
      from + pageOptions.pageSize - 1,
    );
    if (error) throw new SupabaseQueryError(error.code);
    if (!data) throw new Error("Supabase returned incomplete gallery items.");
    itemRows = data as ItemRow[];
    totalItems = count ?? 0;
  } else {
    const result = await executeSupabaseQuery(itemsQuery);
    itemRows = result as ItemRow[];
  }
  const categoryById = new Map(
    categories.map((category) => [category.id, category]),
  );
  const visibleItemRows = itemRows.filter(
    (item) =>
      includeUnpublished ||
      (item.is_published === true &&
        item.category_id !== null &&
        categoryById.has(item.category_id)),
  );
  const adjustmentMap = await getImageAdjustmentMap(
    supabase,
    visibleItemRows.map((item) => ({
      cloudinaryPublicId: item.cloudinary_public_id,
      placementKey: "gallery.photo",
    })),
  );
  const items = visibleItemRows.map(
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

  return {
    categories,
    items,
    ...(pageOptions
      ? {
          pagination: {
            page: pageOptions.page,
            page_size: pageOptions.pageSize,
            total_items: totalItems ?? 0,
          },
        }
      : {}),
  };
}
