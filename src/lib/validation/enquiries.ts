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
