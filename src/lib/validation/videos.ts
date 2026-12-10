import { z } from "zod";
import { extractYouTubeVideoId } from "@/features/videos/youtube";

const nullableText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || null)
    .nullable();

const youtubeUrl = z
  .string()
  .trim()
  .url()
  .max(500)
  .refine((value) => extractYouTubeVideoId(value) !== null, {
    message: "Enter a supported YouTube video URL.",
  });

const categoryFields = {
  name: z.string().trim().min(1).max(120),
  description: nullableText(2000),
  is_active: z.boolean(),
  sort_order: z.number().int().min(0).max(10000),
};

const videoFields = {
  title: z.string().trim().min(1).max(180),
  description: nullableText(3000),
  category_id: z.string().uuid().nullable(),
  youtube_url: youtubeUrl,
  thumbnail_url: z.string().url().max(1000),
  thumbnail_cloudinary_public_id: z.string().trim().min(1).max(512),
  is_featured: z.boolean(),
  is_published: z.boolean(),
  sort_order: z.number().int().min(0).max(10000),
};

export const videoCreateSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("category"), ...categoryFields }).strict(),
  z
    .object({
      kind: z.literal("video"),
      ...videoFields,
      category_id: z.string().uuid(),
    })
    .strict(),
]);

export const videoUpdateSchema = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("category"),
      id: z.string().uuid(),
      ...categoryFields,
    })
    .strict(),
  z
    .object({
      kind: z.literal("video"),
      id: z.string().uuid(),
      ...videoFields,
    })
    .strict(),
]);

export const videoDeleteSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("category"), id: z.string().uuid() }).strict(),
  z.object({ kind: z.literal("video"), id: z.string().uuid() }).strict(),
]);
