import { z } from "zod";
import { costumeCollections } from "@/features/costumes/data";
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

const order = z.number().int().min(0).max(10000);

const customFieldSchema = z
  .object({
    id: z.string().uuid(),
    label: z.string().trim().min(1).max(100),
    value: z.string().trim().max(3000),
    sort_order: order,
  })
  .strict();

const categoryFields = {
  collection_type: z.enum(costumeCollections),
  name: z.string().trim().min(1).max(120),
  description: nullableText(2500),
  image_url: nullableImageUrlSchema,
  cloudinary_public_id: nullableCloudinaryPublicIdSchema,
  is_active: z.boolean(),
  sort_order: order,
};

const costumeFields = {
  category_id: z.string().uuid(),
  name: z.string().trim().min(1).max(160),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: nullableText(5000),
  age_group: nullableText(120),
  gender: nullableText(80),
  availability_status: z.enum([
    "available",
    "rented",
    "maintenance",
    "unavailable",
  ]),
  cover_image_url: nullableImageUrlSchema,
  cloudinary_public_id: nullableCloudinaryPublicIdSchema,
  custom_fields: z.array(customFieldSchema).max(50),
  is_featured: z.boolean(),
  is_published: z.boolean(),
  sort_order: order,
};

const costumeImageFields = {
  costume_id: z.string().uuid(),
  image_url: z.string().url(),
  cloudinary_public_id: z.string().trim().min(1).max(512),
  alt_text: nullableText(200),
  is_primary: z.boolean(),
  sort_order: order,
};

export const costumeCreateSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("category"), ...categoryFields }).strict(),
  z.object({ kind: z.literal("costume"), ...costumeFields }).strict(),
  z.object({ kind: z.literal("image"), ...costumeImageFields }).strict(),
]);

export const costumeUpdateSchema = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("category"),
      id: z.string().uuid(),
      ...categoryFields,
    })
    .strict(),
  z
    .object({
      kind: z.literal("costume"),
      id: z.string().uuid(),
      ...costumeFields,
    })
    .strict(),
  z
    .object({
      kind: z.literal("image"),
      id: z.string().uuid(),
      ...costumeImageFields,
    })
    .strict(),
  z
    .object({
      kind: z.literal("enquiry"),
      id: z.string().uuid(),
      status: z.enum([
        "new",
        "contacted",
        "confirmed",
        "completed",
        "cancelled",
      ]),
      admin_notes: nullableText(2000),
    })
    .strict(),
]);

export const costumeDeleteSchema = z.discriminatedUnion("kind", [
  z
    .object({ kind: z.literal("category"), id: z.string().uuid() })
    .strict(),
  z
    .object({ kind: z.literal("costume"), id: z.string().uuid() })
    .strict(),
  z
    .object({
      kind: z.literal("image"),
      id: z.string().uuid(),
      costume_id: z.string().uuid(),
    })
    .strict(),
  z
    .object({ kind: z.literal("enquiry"), id: z.string().uuid() })
    .strict(),
]);

function isCalendarDate(value: string) {
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

const calendarDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(isCalendarDate);

const phoneNumber = z
  .string()
  .trim()
  .min(8)
  .max(24)
  .refine((value) => /^\+?[0-9()\s-]{7,23}$/.test(value))
  .refine((value) => {
    const digits = value.replace(/\D/g, "");
    return digits.length >= 8 && digits.length <= 15;
  });

export const costumeEnquirySchema = z
  .object({
    costume_id: z.string().uuid(),
    customer_name: z.string().trim().min(1).max(120),
    age: z.number().int().min(3).max(60),
    gender: z.enum(["Male", "Female", "Other"]),
    phone_number: phoneNumber,
    rental_start_date: calendarDate,
    rental_end_date: calendarDate,
  })
  .strict()
  .refine(
    (value) => value.rental_end_date >= value.rental_start_date,
    { path: ["rental_end_date"], message: "End date cannot be before start date." },
  );
