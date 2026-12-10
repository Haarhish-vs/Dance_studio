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
    .transform((value) => value || null)
    .nullable();

const categoryFields = {
  name: z.string().trim().min(1).max(120),
  description: nullableText(2000),
  is_active: z.boolean(),
  sort_order: z.number().int().min(0).max(10000),
};

const achievementFields = {
  category_id: z.string().uuid().nullable(),
  title: z.string().trim().min(1).max(180),
  description: nullableText(5000),
  supporting_text: nullableText(3000),
  recognition_details: nullableText(5000),
  awarding_body: nullableText(200),
  recipient_name: nullableText(200),
  achievement_date: nullableText(40),
  year: z.number().int().min(1900).max(2200).nullable(),
  cover_image_url: nullableImageUrlSchema,
  cloudinary_public_id: nullableCloudinaryPublicIdSchema,
  is_featured: z.boolean(),
  is_published: z.boolean(),
  sort_order: z.number().int().min(0).max(10000),
};

const imageFields = {
  achievement_id: z.string().uuid(),
  image_url: z.string().url(),
  cloudinary_public_id: z.string().trim().min(1).max(512),
  alt_text: nullableText(200),
  sort_order: z.number().int().min(0).max(10000),
};

export const achievementCreateSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("category"), ...categoryFields }).strict(),
  z.object({ kind: z.literal("achievement"), ...achievementFields }).strict(),
  z.object({ kind: z.literal("image"), ...imageFields }).strict(),
]);

export const achievementUpdateSchema = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("category"),
      id: z.string().uuid(),
      ...categoryFields,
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
      kind: z.literal("image"),
      id: z.string().uuid(),
      ...imageFields,
    })
    .strict(),
]);

export const achievementDeleteSchema = z.discriminatedUnion("kind", [
  z
    .object({ kind: z.literal("category"), id: z.string().uuid() })
    .strict(),
  z
    .object({ kind: z.literal("achievement"), id: z.string().uuid() })
    .strict(),
  z
    .object({
      kind: z.literal("image"),
      id: z.string().uuid(),
      achievement_id: z.string().uuid(),
    })
    .strict(),
]);
