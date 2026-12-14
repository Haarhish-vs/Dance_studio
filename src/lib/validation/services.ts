import { z } from "zod";
import {
  nullableCloudinaryPublicIdSchema,
  nullableImageUrlSchema,
} from "@/lib/validation/common";

const nullableText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .transform((value) => value || null);
const categoryFields = {
  name: z.string().trim().min(1).max(120),
  description: nullableText(2500),
  image_url: nullableImageUrlSchema,
  cloudinary_public_id: nullableCloudinaryPublicIdSchema,
  is_active: z.boolean(),
  sort_order: z.number().int().min(0).max(1000),
};

const serviceFields = {
  category_id: z.string().uuid(),
  name: z.string().trim().min(1).max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  short_description: nullableText(500),
  hero_description: nullableText(2000),
  description: nullableText(5000),
  learning_details: nullableText(5000),
  feature_highlights: z.array(z.string().trim().min(1).max(120)).max(8),
  benefits: z.array(z.string().trim().min(1).max(300)).max(20),
  seo_title: nullableText(160),
  seo_description: nullableText(320),
  cover_image_url: nullableImageUrlSchema,
  cover_image_alt: nullableText(200),
  cloudinary_public_id: nullableCloudinaryPublicIdSchema,
  about_image_url: nullableImageUrlSchema,
  about_image_alt: nullableText(200),
  about_cloudinary_public_id: nullableCloudinaryPublicIdSchema,
  is_published: z.boolean(),
  sort_order: z.number().int().min(0).max(1000),
};

const achievementFields = {
  service_id: z.string().uuid(),
  title: z.string().trim().min(1).max(160),
  description: nullableText(2000),
  awarding_body: nullableText(160),
  recipient_name: nullableText(160),
  achievement_date: nullableText(40).nullable(),
  year: z.number().int().min(1900).max(2200).nullable(),
  cover_image_url: nullableImageUrlSchema,
  cloudinary_public_id: nullableCloudinaryPublicIdSchema,
  is_featured: z.boolean(),
  is_published: z.boolean(),
  sort_order: z.number().int().min(0).max(1000),
};

const imageFields = {
  service_id: z.string().uuid(),
  image_url: z.string().url(),
  cloudinary_public_id: z.string().trim().min(1).max(512),
  alt_text: nullableText(200),
  is_primary: z.boolean(),
  sort_order: z.number().int().min(0).max(1000),
};

const achievementImageFields = {
  achievement_id: z.string().uuid(),
  image_url: z.string().url(),
  cloudinary_public_id: z.string().trim().min(1).max(512),
  alt_text: nullableText(200),
  sort_order: z.number().int().min(0).max(1000),
};

export const serviceCreateSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("category"), ...categoryFields }).strict(),
  z.object({ kind: z.literal("service"), ...serviceFields }).strict(),
  z.object({ kind: z.literal("image"), ...imageFields }).strict(),
  z.object({ kind: z.literal("achievement"), ...achievementFields }).strict(),
  z
    .object({ kind: z.literal("achievement_image"), ...achievementImageFields })
    .strict(),
]);

export const serviceUpdateSchema = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("category"),
      id: z.string().uuid(),
      ...categoryFields,
    })
    .strict(),
  z
    .object({
      kind: z.literal("service"),
      id: z.string().uuid(),
      ...serviceFields,
    })
    .strict(),
  z
    .object({
      kind: z.literal("image"),
      id: z.string().uuid(),
      ...imageFields,
    })
    .strict(),
  z
    .object({
      kind: z.literal("achievement"),
      id: z.string().uuid(),
      ...achievementFields,
    })
    .strict(),
  z
    .object({
      kind: z.literal("achievement_image"),
      id: z.string().uuid(),
      ...achievementImageFields,
    })
    .strict(),
]);

export const serviceDeleteSchema = z.discriminatedUnion("kind", [
  z
    .object({ kind: z.literal("category"), id: z.string().uuid() })
    .strict(),
  z
    .object({ kind: z.literal("service"), id: z.string().uuid() })
    .strict(),
  z
    .object({
      kind: z.literal("image"),
      id: z.string().uuid(),
      service_id: z.string().uuid(),
    })
    .strict(),
  z
    .object({
      kind: z.literal("achievement"),
      id: z.string().uuid(),
      service_id: z.string().uuid(),
    })
    .strict(),
  z
    .object({
      kind: z.literal("achievement_image"),
      id: z.string().uuid(),
      achievement_id: z.string().uuid(),
    })
    .strict(),
]);
