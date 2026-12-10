import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { executeSupabaseQuery } from "@/lib/supabase/query";
import {
  imageAdjustmentMapKey,
  imageAdjustmentPlacementSchema,
  imageAdjustmentSchema,
  type ImageAdjustment,
  type ImageAdjustmentPlacement,
} from "@/lib/images/adjustment-types";

type AdminClient = ReturnType<typeof createAdminClient>;

export type ImageAdjustmentAsset = {
  cloudinaryPublicId: string | null;
  placementKey: ImageAdjustmentPlacement;
};

export async function getImageAdjustmentMap(
  supabase: AdminClient,
  assets: ImageAdjustmentAsset[],
): Promise<Map<string, ImageAdjustment>> {
  const cloudinaryPublicIds = [
    ...new Set(
      assets.flatMap((asset) =>
        asset.cloudinaryPublicId ? [asset.cloudinaryPublicId] : [],
      ),
    ),
  ];
  const placementKeys = [...new Set(assets.map((asset) => asset.placementKey))];

  if (cloudinaryPublicIds.length === 0) return new Map();

  const rows = await executeSupabaseQuery(
    supabase
      .from("image_adjustments")
      .select("cloudinary_public_id, placement_key, adjustments")
      .in("cloudinary_public_id", cloudinaryPublicIds)
      .in("placement_key", placementKeys),
  );
  if (!rows) {
    throw new Error("Supabase returned incomplete image adjustment data.");
  }

  return new Map(
    rows.map((row) => [
      imageAdjustmentMapKey(
        row.cloudinary_public_id,
        imageAdjustmentPlacementSchema.parse(row.placement_key),
      ),
      imageAdjustmentSchema.parse(row.adjustments),
    ]),
  );
}

export async function deleteImageAdjustmentMetadata(
  cloudinaryPublicId: string,
) {
  const supabase = createAdminClient();
  await executeSupabaseQuery(
    supabase
      .from("image_adjustments")
      .delete()
      .eq("cloudinary_public_id", cloudinaryPublicId),
  );
}
