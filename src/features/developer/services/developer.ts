import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { executeSupabaseQuery } from "@/lib/supabase/query";
import { getImageAdjustmentMap } from "@/lib/images/adjustment-data";
import { getImageAdjustment } from "@/lib/images/adjustment-types";
import type { DeveloperProfile } from "@/features/developer/data";

const DEVELOPER_COLUMNS =
  "id, full_name, designation, experience, bio, headline, clients_count, contact_link, profile_image_url, cloudinary_public_id, banner_image_url, banner_cloudinary_public_id, is_published";

export async function getDeveloperProfile(): Promise<DeveloperProfile> {
  const supabase = createAdminClient();

  const developerRow = await executeSupabaseQuery(
    supabase
      .from("developer_profile")
      .select(DEVELOPER_COLUMNS)
      .eq("is_published", true)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
  );

  const imageAdjustments = await getImageAdjustmentMap(supabase, [
    {
      cloudinaryPublicId: developerRow?.cloudinary_public_id ?? null,
      placementKey: "developer.profile",
    },
    {
      cloudinaryPublicId: developerRow?.banner_cloudinary_public_id ?? null,
      placementKey: "developer.banner",
    },
  ]);

  return {
    id: developerRow?.id ?? "",
    full_name: developerRow?.full_name ?? "",
    designation: developerRow?.designation ?? "",
    experience: developerRow?.experience ?? "",
    bio: developerRow?.bio ?? "",
    headline: developerRow?.headline ?? "",
    clients_count: developerRow?.clients_count ?? null,
    contact_link: developerRow?.contact_link ?? null,
    profile_image_url: developerRow?.profile_image_url ?? null,
    cloudinary_public_id: developerRow?.cloudinary_public_id ?? null,
    banner_image_url: developerRow?.banner_image_url ?? null,
    banner_cloudinary_public_id: developerRow?.banner_cloudinary_public_id ?? null,
    is_published: developerRow?.is_published ?? false,
    image_adjustments: developerRow?.cloudinary_public_id
      ? getImageAdjustment(
          imageAdjustments,
          developerRow.cloudinary_public_id,
          "developer.profile",
        )
      : null,
    banner_image_adjustments: developerRow?.banner_cloudinary_public_id
      ? getImageAdjustment(
          imageAdjustments,
          developerRow.banner_cloudinary_public_id,
          "developer.banner",
        )
      : null,
  };
}

export async function getDeveloperAdminData(): Promise<DeveloperProfile> {
  const supabase = createAdminClient();

  const developerRow = await executeSupabaseQuery(
    supabase
      .from("developer_profile")
      .select(DEVELOPER_COLUMNS)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
  );

  const imageAdjustments = await getImageAdjustmentMap(supabase, [
    {
      cloudinaryPublicId: developerRow?.cloudinary_public_id ?? null,
      placementKey: "developer.profile",
    },
    {
      cloudinaryPublicId: developerRow?.banner_cloudinary_public_id ?? null,
      placementKey: "developer.banner",
    },
  ]);

  return {
    id: developerRow?.id ?? "",
    full_name: developerRow?.full_name ?? "",
    designation: developerRow?.designation ?? "",
    experience: developerRow?.experience ?? "",
    bio: developerRow?.bio ?? "",
    headline: developerRow?.headline ?? "",
    clients_count: developerRow?.clients_count ?? null,
    contact_link: developerRow?.contact_link ?? null,
    profile_image_url: developerRow?.profile_image_url ?? null,
    cloudinary_public_id: developerRow?.cloudinary_public_id ?? null,
    banner_image_url: developerRow?.banner_image_url ?? null,
    banner_cloudinary_public_id: developerRow?.banner_cloudinary_public_id ?? null,
    is_published: developerRow?.is_published ?? false,
    image_adjustments: developerRow?.cloudinary_public_id
      ? getImageAdjustment(
          imageAdjustments,
          developerRow.cloudinary_public_id,
          "developer.profile",
        )
      : null,
    banner_image_adjustments: developerRow?.banner_cloudinary_public_id
      ? getImageAdjustment(
          imageAdjustments,
          developerRow.banner_cloudinary_public_id,
          "developer.banner",
        )
      : null,
  };
}