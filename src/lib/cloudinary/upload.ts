import "server-only";

import { getCloudinaryClient } from "@/lib/cloudinary/client";
import { requireServerEnv } from "@/lib/env";

export function createCloudinaryUploadSignature(params: {
  folder: string;
  timestamp: number;
}) {
  return getCloudinaryClient().utils.api_sign_request(
    params,
    requireServerEnv("CLOUDINARY_API_SECRET"),
  );
}