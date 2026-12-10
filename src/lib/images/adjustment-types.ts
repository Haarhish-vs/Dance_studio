import { z } from "zod";

export const IMAGE_ADJUSTMENT_PLACEMENTS = [
  "homepage.hero",
  "homepage.about",
  "leadership.profile",
  "service.cover",
  "service.category",
  "service.about",
  "service.gallery",
  "achievement.cover",
  "achievement.gallery",
  "about.hero",
  "about.section",
  "costume.category",
  "costume.cover",
  "costume.gallery",
  "wedding.hero",
  "wedding.service",
  "wedding.gallery",
  "wedding.highlight",
  "gallery.photo",
  "video.thumbnail",
  "developer.profile",
  "developer.banner",
] as const;

export const IMAGE_ASPECT_RATIOS = [
  "original",
  "21:9",
  "16:9",
  "3:2",
  "4:3",
  "1:1",
  "3:4",
  "4:5",
  "9:16",
] as const;

export type ImageAdjustmentPlacement =
  (typeof IMAGE_ADJUSTMENT_PLACEMENTS)[number];
export type ImageAspectRatio = (typeof IMAGE_ASPECT_RATIOS)[number];
export type ImageFit = "fit" | "fill";
export const imageAdjustmentPlacementSchema = z.enum(
  IMAGE_ADJUSTMENT_PLACEMENTS,
);

const positionSchema = z
  .object({
    x: z.number().min(0).max(100),
    y: z.number().min(0).max(100),
    zoom: z.number().min(1).max(3),
  })
  .strict();

export const imageAdjustmentSchema = z
  .object({
    version: z.literal(1),
    fit: z.enum(["fit", "fill"]),
    aspectRatio: z.enum(IMAGE_ASPECT_RATIOS),
    desktop: positionSchema,
    tablet: positionSchema,
    mobile: positionSchema,
  })
  .strict();

export type ImageAdjustment = z.infer<typeof imageAdjustmentSchema>;

export function createDefaultImageAdjustment(
  aspectRatio: ImageAspectRatio = "original",
): ImageAdjustment {
  const position = { x: 50, y: 50, zoom: 1 };
  return {
    version: 1,
    fit: "fit",
    aspectRatio,
    desktop: { ...position },
    tablet: { ...position },
    mobile: { ...position },
  };
}

export function imageAdjustmentMapKey(
  cloudinaryPublicId: string,
  placementKey: ImageAdjustmentPlacement,
) {
  return `${cloudinaryPublicId}\u0000${placementKey}`;
}

export function getImageAdjustment(
  adjustments: ReadonlyMap<string, ImageAdjustment>,
  cloudinaryPublicId: string | null,
  placementKey: ImageAdjustmentPlacement,
) {
  if (!cloudinaryPublicId) return null;
  return (
    adjustments.get(imageAdjustmentMapKey(cloudinaryPublicId, placementKey)) ??
    null
  );
}

export function omitImageAdjustment<T extends { image_adjustments?: unknown }>(
  value: T,
): Omit<T, "image_adjustments"> {
  const content = { ...value };
  delete content.image_adjustments;
  return content;
}
