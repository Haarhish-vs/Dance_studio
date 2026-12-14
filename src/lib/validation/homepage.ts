import { z } from "zod";
import { CORE_SERVICE_DEFAULTS, LEADERSHIP_ROLES } from "@/features/home/data";
import {
  nullableCloudinaryPublicIdSchema,
  nullableImageUrlSchema,
} from "@/lib/validation/common";

const imageUrl = nullableImageUrlSchema;
const publicId = nullableCloudinaryPublicIdSchema;

const heroSchema = z
  .object({
    kind: z.literal("hero"),
    id: z.string().uuid().optional(),
    title: z.string().trim().min(1).max(160),
    subtitle: z.string().trim().max(180),
    description: z.string().trim().max(1200),
    seo_title: z.string().trim().max(160).nullable(),
    seo_description: z.string().trim().max(320).nullable(),
    image_alt_text: z.string().trim().max(200).nullable(),
    button_text: z.string().trim().min(1).max(60),
    button_link: z.string().trim().startsWith("/").max(200),
    image_url: imageUrl,
    cloudinary_public_id: publicId,
    is_active: z.boolean(),
  })
  .strict();

const aboutSchema = z
  .object({
    kind: z.literal("about"),
    id: z.string().uuid().optional(),
    title: z.string().trim().min(1).max(160),
    subtitle: z.string().trim().max(180),
    description: z.string().trim().min(1).max(2000),
    seo_title: z.string().trim().max(160).nullable(),
    seo_description: z.string().trim().max(320).nullable(),
    image_alt_text: z.string().trim().max(200).nullable(),
    image_url: imageUrl,
    cloudinary_public_id: publicId,
    is_visible: z.boolean(),
  })
  .strict();

const serviceSchema = z
  .object({
    kind: z.literal("service"),
    id: z.string().uuid().optional(),
    slug: z.string().refine(
      (slug) => CORE_SERVICE_DEFAULTS.some((service) => service.slug === slug),
      "Unknown homepage service.",
    ),
    name: z.string().trim().min(1).max(100),
    short_description: z.string().trim().max(240),
    cover_image_url: imageUrl,
    cover_image_alt: z.string().trim().max(200).nullable(),
    cloudinary_public_id: publicId,
    is_published: z.boolean(),
    sort_order: z.number().int().min(0).max(100),
  })
  .strict();

const leaderSchema = z
  .object({
    kind: z.literal("leader"),
    id: z.string().uuid().optional(),
    full_name: z.string().trim().min(1).max(100),
    designation: z.enum(LEADERSHIP_ROLES),
    image_url: imageUrl,
    cloudinary_public_id: publicId,
    is_active: z.boolean(),
    sort_order: z.number().int().min(0).max(100),
  })
  .strict();

export const homepageAdminSchema = z.discriminatedUnion("kind", [
  heroSchema,
  aboutSchema,
  serviceSchema,
  leaderSchema,
]);

const homepageDeleteSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("hero"), id: z.string().uuid() }).strict(),
  z.object({ kind: z.literal("about"), id: z.string().uuid() }).strict(),
  z.object({ kind: z.literal("leader"), id: z.string().uuid() }).strict(),
  z
    .object({
      kind: z.literal("service"),
      id: z.string().uuid(),
      slug: z.string().refine(
        (slug) => CORE_SERVICE_DEFAULTS.some((service) => service.slug === slug),
        "Unknown homepage service.",
      ),
    })
    .strict(),
]);

export const homepageDeleteRequestSchema = homepageDeleteSchema;
export type HomepageAdminInput = z.infer<typeof homepageAdminSchema>;
