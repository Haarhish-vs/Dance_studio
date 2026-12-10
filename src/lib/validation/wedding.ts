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
    .transform((value) => value || null);

const sortOrder = z.number().int().min(0).max(10000);

const heroHighlightSchema = z
  .object({
    label: z.string().trim().min(1).max(100),
    icon: z.enum(["calendar", "people", "diamond", "star", "heart"]),
  })
  .strict();

const whyItemSchema = z
  .object({
    title: z.string().trim().min(1).max(100),
    description: z.string().trim().max(500),
    icon: z.enum(["star", "handshake", "award", "calendar", "heart"]),
  })
  .strict();

const visibilitySchema = z
  .object({
    hero: z.boolean(),
    services: z.boolean(),
    highlights: z.boolean(),
    why_choose_us: z.boolean(),
    cta: z.boolean(),
  })
  .strict();

const contentFields = {
  hero_title: z.string().trim().min(1).max(160),
  hero_subtitle: z.string().trim().min(1).max(200),
  hero_description: z.string().trim().max(3000),
  hero_image_url: nullableImageUrlSchema,
  hero_cloudinary_public_id: nullableCloudinaryPublicIdSchema,
  hero_highlights: z.array(heroHighlightSchema).max(8),
  services_heading: z.string().trim().min(1).max(160),
  services_description: z.string().trim().max(1000),
  highlights_heading: z.string().trim().min(1).max(160),
  why_heading: z.string().trim().min(1).max(160),
  why_items: z.array(whyItemSchema).max(20),
  cta_heading: z.string().trim().min(1).max(160),
  cta_description: z.string().trim().max(1000),
  cta_button_text: z.string().trim().min(1).max(80),
  section_visibility: visibilitySchema,
};

const categoryFields = {
  name: z.string().trim().min(1).max(120),
  description: nullableText(2500),
  is_active: z.boolean(),
  sort_order: sortOrder,
};

const serviceFields = {
  category_id: z.string().uuid().nullable(),
  name: z.string().trim().min(1).max(160),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(140)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  short_description: nullableText(500),
  description: nullableText(5000),
  cover_image_url: nullableImageUrlSchema,
  cloudinary_public_id: nullableCloudinaryPublicIdSchema,
  is_featured: z.boolean(),
  is_published: z.boolean(),
  sort_order: sortOrder,
};

const imageFields = {
  wedding_service_id: z.string().uuid(),
  image_url: z.string().url(),
  cloudinary_public_id: z.string().trim().min(1).max(512),
  alt_text: nullableText(200),
  is_primary: z.boolean(),
  sort_order: sortOrder,
};

const highlightFields = {
  image_url: z.string().url(),
  cloudinary_public_id: z.string().trim().min(1).max(512),
  alt_text: nullableText(200),
  caption: nullableText(300),
  sort_order: sortOrder,
  is_published: z.boolean(),
};

export const weddingCreateSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("content"), ...contentFields }).strict(),
  z.object({ kind: z.literal("category"), ...categoryFields }).strict(),
  z.object({ kind: z.literal("service"), ...serviceFields }).strict(),
  z.object({ kind: z.literal("image"), ...imageFields }).strict(),
  z.object({ kind: z.literal("highlight"), ...highlightFields }).strict(),
]);

export const weddingUpdateSchema = z.discriminatedUnion("kind", [
  z
    .object({ kind: z.literal("content"), ...contentFields })
    .strict(),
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
      kind: z.literal("highlight"),
      id: z.string().uuid(),
      ...highlightFields,
    })
    .strict(),
]);

export const weddingDeleteSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("category"), id: z.string().uuid() }).strict(),
  z.object({ kind: z.literal("service"), id: z.string().uuid() }).strict(),
  z
    .object({
      kind: z.literal("image"),
      id: z.string().uuid(),
      wedding_service_id: z.string().uuid(),
    })
    .strict(),
  z.object({ kind: z.literal("highlight"), id: z.string().uuid() }).strict(),
]);
