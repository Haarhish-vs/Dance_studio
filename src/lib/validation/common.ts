import { z } from "zod";

const emptyStringToNull = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? null : value;

export const nullableImageUrlSchema = z.preprocess(
  emptyStringToNull,
  z.string().trim().url().max(1000).nullable(),
);

export const nullableCloudinaryPublicIdSchema = z.preprocess(
  emptyStringToNull,
  z.string().trim().max(512).nullable(),
);
