import { z } from "zod";

export const contactEnquirySchema = z
  .object({
    customer_name: z.string().trim().min(2).max(120),
    email: z
      .union([z.string().trim().email().max(254), z.literal("")])
      .optional(),
    phone_number: z
      .string()
      .trim()
      .min(8)
      .max(20)
      .regex(/^\+?[\d\s().-]+$/),
    subject: z.string().trim().max(160).optional(),
    message: z.string().trim().min(10).max(2000),
  })
  .strict();

const nullableText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || null)
    .nullable();

export const enquiryUpdateSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["new", "contacted", "completed"]),
  admin_notes: nullableText(2000),
});

export const enquiryDeleteSchema = z.object({
  id: z.string().uuid(),
});
