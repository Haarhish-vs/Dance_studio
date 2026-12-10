import { z } from "zod";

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

const imageFields = {
  category_id: z.string().uuid().nullable(),
  title: nullableText(180),
  description: nullableText(3000),
  image_url: z.string().url().max(1000),
  cloudinary_public_id: z.string().trim().min(1).max(512),
  alt_text: nullableText(240),
  is_featured: z.boolean(),
  is_published: z.boolean(),
  sort_order: z.number().int().min(0).max(10000),
};

export const galleryCreateSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("category"), ...categoryFields }).strict(),
  z.object({ kind: z.literal("image"), ...imageFields }).strict(),
]);

export const galleryUpdateSchema = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("category"),
      id: z.string().uuid(),
      ...categoryFields,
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

export const galleryDeleteSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("category"), id: z.string().uuid() }).strict(),
  z.object({ kind: z.literal("image"), id: z.string().uuid() }).strict(),
]);
