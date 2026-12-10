import { z } from "zod";
import { cloudinaryFolderKeys } from "@/config/cloudinary-folders";
import {
  IMAGE_ADJUSTMENT_PLACEMENTS,
  imageAdjustmentSchema,
} from "@/lib/images/adjustment-types";

const imageAssetFields = {
  folder: z.enum(cloudinaryFolderKeys),
  cloudinary_public_id: z.string().trim().min(1).max(512),
  placement_key: z.enum(IMAGE_ADJUSTMENT_PLACEMENTS),
};

export const imageAdjustmentRequestSchema = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("read"),
      ...imageAssetFields,
    })
    .strict(),
  z
    .object({
      action: z.literal("save"),
      ...imageAssetFields,
      original_url: z.string().url().max(1000),
      adjustments: imageAdjustmentSchema,
    })
    .strict(),
  z
    .object({
      action: z.literal("cancel"),
      ...imageAssetFields,
    })
    .strict(),
]);
