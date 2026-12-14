import "server-only";

import { cache } from "react";
import {
  isCostumeCollectionType,
  parseCostumeCustomFields,
  type CostumeAdminData,
  type CostumeCategory,
  type CostumeCollectionData,
  type CostumeCollectionType,
  type CostumeEnquiry,
  type CostumeImage,
  type CostumeItem,
} from "@/features/costumes/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { executeSupabaseQuery } from "@/lib/supabase/query";
import { getImageAdjustmentMap } from "@/lib/images/adjustment-data";
import {
  getImageAdjustment,
  type ImageAdjustment,
} from "@/lib/images/adjustment-types";
import type { Database } from "@/types/database.types";

type CategoryRow = Database["public"]["Tables"]["costume_categories"]["Row"];
type CostumeRow = Database["public"]["Tables"]["costumes"]["Row"];
type ImageRow = Database["public"]["Tables"]["costume_images"]["Row"];
type EnquiryRow = Database["public"]["Tables"]["costume_enquiries"]["Row"];

const CATEGORY_COLUMNS =
  "id, name, slug, description, image_url, cloudinary_public_id, collection_type, is_active, sort_order";
const COSTUME_COLUMNS =
  "id, category_id, name, slug, description, age_group, gender, availability_status, cover_image_url, cloudinary_public_id, custom_fields, is_featured, is_published, sort_order";
const IMAGE_COLUMNS =
  "id, costume_id, image_url, cloudinary_public_id, alt_text, is_primary, sort_order";
const ENQUIRY_COLUMNS =
  "id, costume_id, customer_name, age, gender, phone_number, rental_start_date, rental_end_date, event_type, requirements, status, admin_notes, created_at";

function mapCategory(
  row: CategoryRow,
  imageAdjustments: ImageAdjustment | null,
): CostumeCategory {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    image_url: row.image_url,
    cloudinary_public_id: row.cloudinary_public_id,
    collection_type: isCostumeCollectionType(row.collection_type)
      ? row.collection_type
      : null,
    is_active: row.is_active ?? false,
    sort_order: row.sort_order ?? 0,
    image_adjustments: imageAdjustments,
  };
}

function mapImage(
  row: ImageRow,
  imageAdjustments: ImageAdjustment | null,
): CostumeImage {
  return {
    id: row.id,
    costume_id: row.costume_id,
    image_url: row.image_url,
    cloudinary_public_id: row.cloudinary_public_id,
    alt_text: row.alt_text,
    is_primary: row.is_primary ?? false,
    sort_order: row.sort_order ?? 0,
    image_adjustments: imageAdjustments,
  };
}

function mapCostume(
  row: CostumeRow,
  category: CostumeCategory,
  images: CostumeImage[],
  imageAdjustments: ImageAdjustment | null,
): CostumeItem {
  return {
    id: row.id,
    category_id: row.category_id,
    category_name: category.name,
    category_slug: category.slug,
    collection_type: category.collection_type,
    name: row.name,
    slug: row.slug,
    description: row.description,
    age_group: row.age_group,
    gender: row.gender,
    availability_status: row.availability_status,
    cover_image_url: row.cover_image_url,
    cloudinary_public_id: row.cloudinary_public_id,
    custom_fields: parseCostumeCustomFields(row.custom_fields),
    is_featured: row.is_featured ?? false,
    is_published: row.is_published ?? false,
    sort_order: row.sort_order ?? 0,
    images,
    image_adjustments: imageAdjustments,
  };
}

async function loadCostumeData(
  collectionType: CostumeCollectionType | null,
  includeUnpublished: boolean,
) {
  const supabase = createAdminClient();
  const categoryRows = await executeSupabaseQuery(
    supabase
      .from("costume_categories")
      .select(CATEGORY_COLUMNS)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
  );
  if (!categoryRows) {
    throw new Error("Supabase returned incomplete costume categories.");
  }

  const rawCategories = categoryRows as CategoryRow[];
  const allCategories = rawCategories.map((category) => mapCategory(category, null));
  const categories = allCategories.filter(
    (category) =>
      (!collectionType || category.collection_type === collectionType) &&
      (includeUnpublished || category.is_active),
  );
  const categoriesForCosts =
    collectionType === null
      ? categories
      : categories.filter(
          (category) => category.collection_type === collectionType,
        );
  const categoryIds = categoriesForCosts.map((category) => category.id);
  const costumeRows = categoryIds.length
    ? await executeSupabaseQuery(
        supabase
          .from("costumes")
          .select(COSTUME_COLUMNS)
          .in("category_id", categoryIds)
          .order("sort_order", { ascending: true })
          .order("name", { ascending: true }),
      )
    : [];
  if (!costumeRows) {
    throw new Error("Supabase returned incomplete costumes.");
  }

  const visibleCostumes = (costumeRows as CostumeRow[]).filter(
    (costume) => includeUnpublished || costume.is_published === true,
  );
  const imageRows = visibleCostumes.length
    ? await executeSupabaseQuery(
        supabase
          .from("costume_images")
          .select(IMAGE_COLUMNS)
          .in(
            "costume_id",
            visibleCostumes.map((costume) => costume.id),
          )
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: true }),
      )
    : [];
  if (!imageRows) {
    throw new Error("Supabase returned incomplete costume images.");
  }

  const adjustmentMap = await getImageAdjustmentMap(supabase, [
    ...categoriesForCosts.map((category) => ({
      cloudinaryPublicId: category.cloudinary_public_id,
      placementKey: "costume.category" as const,
    })),
    ...visibleCostumes.map((costume) => ({
      cloudinaryPublicId: costume.cloudinary_public_id,
      placementKey: "costume.cover" as const,
    })),
    ...(imageRows as ImageRow[]).map((image) => ({
      cloudinaryPublicId: image.cloudinary_public_id,
      placementKey: "costume.gallery" as const,
    })),
  ]);
  const categoriesWithAdjustments = categoriesForCosts.flatMap((category) => {
    const row = rawCategories.find((item) => item.id === category.id);
    return row
      ? [
          mapCategory(
            row,
            getImageAdjustment(
              adjustmentMap,
              category.cloudinary_public_id,
              "costume.category",
            ),
          ),
        ]
      : [];
  });
  const categoryMapWithAdjustments = new Map(
    categoriesWithAdjustments.map((category) => [category.id, category]),
  );

  const imagesByCostume = new Map<string, CostumeImage[]>();
  for (const row of imageRows as ImageRow[]) {
    const images = imagesByCostume.get(row.costume_id) ?? [];
    images.push(
      mapImage(
        row,
        getImageAdjustment(
          adjustmentMap,
          row.cloudinary_public_id,
          "costume.gallery",
        ),
      ),
    );
    imagesByCostume.set(row.costume_id, images);
  }

  const costumes = visibleCostumes.flatMap((row) => {
    const category = categoryMapWithAdjustments.get(row.category_id);
    if (!category) return [];
    return [
      mapCostume(
        row,
        category,
        imagesByCostume.get(row.id) ?? [],
        getImageAdjustment(
          adjustmentMap,
          row.cloudinary_public_id,
          "costume.cover",
        ),
      ),
    ];
  });

  return { categories: categoriesWithAdjustments, costumes };
}

export const getCostumeCollectionData = cache(
  (collectionType: CostumeCollectionType): Promise<CostumeCollectionData> =>
    loadCostumeData(collectionType, false),
);

export const getCostumeBySlug = cache(
  async (
    collectionType: CostumeCollectionType,
    slug: string,
  ): Promise<CostumeItem | null> => {
    const data = await getCostumeCollectionData(collectionType);
    return data.costumes.find((costume) => costume.slug === slug) ?? null;
  },
);

function mapEnquiry(
  row: EnquiryRow,
  costume: CostumeItem | undefined,
): CostumeEnquiry {
  return {
    id: row.id,
    costume_id: row.costume_id,
    customer_name: row.customer_name,
    age: row.age,
    gender: row.gender,
    phone_number: row.phone_number,
    rental_start_date: row.rental_start_date,
    rental_end_date: row.rental_end_date,
    event_type: row.event_type,
    requirements: row.requirements,
    status: row.status,
    admin_notes: row.admin_notes,
    created_at: row.created_at,
    costume_name: costume?.name ?? null,
    category_name: costume?.category_name ?? null,
    collection_type: costume?.collection_type ?? null,
  };
}

export async function getCostumeAdminData(): Promise<CostumeAdminData> {
  const supabase = createAdminClient();
  const { categories, costumes } = await loadCostumeData(null, true);
  const enquiryRows = await executeSupabaseQuery(
    supabase
      .from("costume_enquiries")
      .select(ENQUIRY_COLUMNS)
      .order("created_at", { ascending: false }),
  );
  if (!enquiryRows) {
    throw new Error("Supabase returned incomplete costume enquiries.");
  }

  const costumesById = new Map(
    costumes.map((costume) => [costume.id, costume]),
  );
  return {
    categories,
    costumes,
    enquiries: (enquiryRows as EnquiryRow[]).map((row) =>
      mapEnquiry(
        row,
        row.costume_id ? costumesById.get(row.costume_id) : undefined,
      ),
    ),
  };
}
