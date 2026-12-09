import { z } from "zod";
import { cloudinaryFolderKeys } from "@/config/cloudinary-folders";

export const cloudinarySignatureRequestSchema = z
  .object({
    folder: z.enum(cloudinaryFolderKeys),
  })
  .strict();
