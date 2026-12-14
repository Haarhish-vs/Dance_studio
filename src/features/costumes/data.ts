import type { Database, Json } from "@/types/database.types";
import type { ImageAdjustment } from "@/lib/images/adjustment-types";

type CategoryRow = Database["public"]["Tables"]["costume_categories"]["Row"];
type CostumeRow = Database["public"]["Tables"]["costumes"]["Row"];
type ImageRow = Database["public"]["Tables"]["costume_images"]["Row"];
type EnquiryRow = Database["public"]["Tables"]["costume_enquiries"]["Row"];

export const costumeCollections = [
  "fancy_dress",
  "bharatham_costumes",
] as const;

export type CostumeCollectionType = (typeof costumeCollections)[number];
export type CostumeAvailability =
  | "available"
  | "rented"
  | "maintenance"
  | "unavailable";

export type CostumeCustomField = {
  id: string;
  label: string;
  value: string;
  sort_order: number;
};

export type CostumeCategory = Pick<
  CategoryRow,
  | "id"
  | "name"
  | "slug"
  | "description"
  | "image_url"
  | "cloudinary_public_id"
  | "collection_type"
  | "is_active"
  | "sort_order"
> & {
  collection_type: CostumeCollectionType | null;
  is_active: boolean;
  sort_order: number;
  image_adjustments?: ImageAdjustment | null;
};

export type CostumeImage = Pick<
  ImageRow,
  | "id"
  | "costume_id"
  | "image_url"
  | "cloudinary_public_id"
  | "alt_text"
  | "is_primary"
  | "sort_order"
> & {
  is_primary: boolean;
  sort_order: number;
  image_adjustments?: ImageAdjustment | null;
};

export type CostumeItem = Omit<
  Pick<
    CostumeRow,
    | "id"
    | "category_id"
    | "name"
    | "slug"
    | "description"
    | "age_group"
    | "gender"
    | "availability_status"
    | "cover_image_url"
    | "cloudinary_public_id"
    | "custom_fields"
    | "is_featured"
    | "is_published"
    | "sort_order"
  >,
  "custom_fields"
> & {
  category_name: string;
  category_slug: string;
  collection_type: CostumeCollectionType | null;
  custom_fields: CostumeCustomField[];
  is_featured: boolean;
  is_published: boolean;
  sort_order: number;
  image_adjustments?: ImageAdjustment | null;
  images: CostumeImage[];
};

export type CostumeEnquiry = Pick<
  EnquiryRow,
  | "id"
  | "costume_id"
  | "customer_name"
  | "age"
  | "gender"
  | "phone_number"
  | "rental_start_date"
  | "rental_end_date"
  | "event_type"
  | "requirements"
  | "status"
  | "admin_notes"
  | "created_at"
> & {
  costume_name: string | null;
  category_name: string | null;
  collection_type: CostumeCollectionType | null;
};

export type CostumeCollectionData = {
  categories: CostumeCategory[];
  costumes: CostumeItem[];
};

export type CostumeAdminData = {
  categories: CostumeCategory[];
  costumes: CostumeItem[];
  enquiries: CostumeEnquiry[];
};

export function isCostumeCollectionType(
  value: string | null,
): value is CostumeCollectionType {
  return value === "fancy_dress" || value === "bharatham_costumes";
}

export function parseCostumeCustomFields(value: Json): CostumeCustomField[] {
  if (!Array.isArray(value)) return [];

  return value
    .flatMap((field): CostumeCustomField[] => {
      if (
        typeof field !== "object" ||
        field === null ||
        Array.isArray(field)
      ) {
        return [];
      }

      const id = field.id;
      const label = field.label;
      const content = field.value;
      const sortOrder = field.sort_order;
      if (
        typeof id !== "string" ||
        typeof label !== "string" ||
        typeof content !== "string"
      ) {
        return [];
      }

      return [{
        id,
        label,
        value: content,
        sort_order: typeof sortOrder === "number" ? sortOrder : 0,
      }];
    })
    .sort((first, second) => first.sort_order - second.sort_order);
}

export function calculateRentalDays(
  startDate: string,
  endDate: string,
): number {
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  if (!datePattern.test(startDate) || !datePattern.test(endDate)) return 0;
  const [startYear, startMonth, startDay] = startDate.split("-").map(Number);
  const [endYear, endMonth, endDay] = endDate.split("-").map(Number);
  const start = Date.UTC(startYear, startMonth - 1, startDay);
  const end = Date.UTC(endYear, endMonth - 1, endDay);
  if (
    Number.isNaN(start) ||
    Number.isNaN(end) ||
    end < start ||
    new Date(start).toISOString().slice(0, 10) !== startDate ||
    new Date(end).toISOString().slice(0, 10) !== endDate
  ) {
    return 0;
  }
  return Math.floor((end - start) / 86_400_000) + 1;
}

export function costumeAvailabilityStatus(value: string | null) {
  if (
    value === "available" ||
    value === "rented" ||
    value === "maintenance" ||
    value === "unavailable"
  ) {
    return value;
  }
  return "unavailable";
}
