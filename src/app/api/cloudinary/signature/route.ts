import { NextResponse, type NextRequest } from "next/server";
import { cloudinaryFolders } from "@/config/cloudinary-folders";
import { isSameOriginRequest } from "@/lib/auth/origin";
import { getAdminSession } from "@/lib/auth/session";
import { apiErrorResponse } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/parse-json";
import { createCloudinaryUploadSignature } from "@/lib/cloudinary/upload";
import { requireServerEnv } from "@/lib/env";
import { cloudinarySignatureRequestSchema } from "@/lib/validation/cloudinary";

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return apiErrorResponse("FORBIDDEN", "Request rejected.", 403);
  }

  if (!(await getAdminSession())) {
    return apiErrorResponse("UNAUTHORIZED", "Unauthorized.", 401);
  }

  const parsed = await parseJsonBody(
    request,
    cloudinarySignatureRequestSchema,
    { includeValidationIssues: true },
  );

  if (!parsed.success) {
    return parsed.response;
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = cloudinaryFolders[parsed.data.folder];
  const signature = createCloudinaryUploadSignature({ folder, timestamp });

  return NextResponse.json({
    apiKey: requireServerEnv("CLOUDINARY_API_KEY"),
    cloudName: requireServerEnv("CLOUDINARY_CLOUD_NAME"),
    folder,
    signature,
    timestamp,
  });
}