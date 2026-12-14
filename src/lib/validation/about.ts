import { z } from "zod";
import {
  ABOUT_LEADERSHIP_ROLES,
  ABOUT_SECTION_KEYS,
} from "@/features/about/data";
import {
  nullableCloudinaryPublicIdSchema,
  nullableImageUrlSchema,
} from "@/lib/validation/common";

const imageFields = {
  image_url: nullableImageUrlSchema,
  cloudinary_public_id: nullableCloudinaryPublicIdSchema,
};

const sectionFields = {
  section_key: z.enum(ABOUT_SECTION_KEYS),
  title: z.string().trim().min(1).max(160),
  subtitle: z.string().trim().max(300),
  description: z.string().trim().max(5000),
  seo_title: z.string().trim().max(160).nullable(),
  seo_description: z.string().trim().max(320).nullable(),
  image_alt_text: z.string().trim().max(200).nullable(),
  ...imageFields,
  is_visible: z.boolean(),
  sort_order: z.number().int().min(0).max(1000),
};

const leaderFields = {
  designation: z.enum(ABOUT_LEADERSHIP_ROLES),
  full_name: z.string().trim().min(1).max(120),
  biography: z.string().trim().max(3000),
  experience: z.string().trim().max(500),
  ...imageFields,
  is_active: z.boolean(),
  sort_order: z.number().int().min(0).max(1000),
};

export const aboutCreateSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("section"), ...sectionFields }).strict(),
  z.object({ kind: z.literal("leader"), ...leaderFields }).strict(),
]);

export const aboutUpdateSchema = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("section"),
      id: z.string().uuid(),
      ...sectionFields,
    })
    .strict(),
  z
    .object({ kind: z.literal("leader"), id: z.string().uuid(), ...leaderFields })
    .strict(),
]);

export const aboutDeleteSchema = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("section"),
      id: z.string().uuid(),
      section_key: z.enum(
        ABOUT_SECTION_KEYS,
      ),
    })
    .strict(),
  z.object({ kind: z.literal("leader"), id: z.string().uuid() }).strict(),
]);
