import type { Database } from "@/types/database.types";
import type { ImageAdjustment } from "@/lib/images/adjustment-types";

type DeveloperRow = Database["public"]["Tables"]["developer_profile"]["Row"];

export type DeveloperProfile = Omit<
  Pick<
    DeveloperRow,
    | "id"
    | "full_name"
    | "designation"
    | "experience"
    | "bio"
    | "headline"
    | "clients_count"
    | "contact_link"
    | "profile_image_url"
    | "cloudinary_public_id"
    | "banner_image_url"
    | "banner_cloudinary_public_id"
    | "is_published"
  >,
  "is_published"
> & {
  is_published: boolean;
  image_adjustments?: ImageAdjustment | null;
  banner_image_adjustments?: ImageAdjustment | null;
};