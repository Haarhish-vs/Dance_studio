import { NextResponse, type NextRequest } from "next/server";
import { cloudinaryFolders } from "@/config/cloudinary-folders";
import { isSameOriginRequest } from "@/lib/auth/origin";
import { getAdminSession } from "@/lib/auth/session";
import { apiErrorResponse } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/parse-json";
import { deleteCloudinaryImage } from "@/lib/cloudinary/delete";
import { requireServerEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  executeSupabaseQuery,
  SupabaseQueryError,
} from "@/lib/supabase/query";
import { imageAdjustmentRequestSchema } from "@/lib/validation/image-adjustments";

function isValidCloudinaryAsset(
  imageUrl: string | null,
  publicId: string,
  folder: keyof typeof cloudinaryFolders,
) {
  const cloudName = requireServerEnv("CLOUDINARY_CLOUD_NAME");

  return (
    (!imageUrl ||
      imageUrl.startsWith(
        `https://res.cloudinary.com/${cloudName}/image/upload/`,
      )) && publicId.startsWith(`${cloudinaryFolders[folder]}/`)
  );
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return apiErrorResponse("FORBIDDEN", "Request rejected.", 403);
  }

  if (!(await getAdminSession())) {
    return apiErrorResponse("UNAUTHORIZED", "Unauthorized.", 401);
  }

  const parsed = await parseJsonBody(
    request,
    imageAdjustmentRequestSchema,
    { includeValidationIssues: true },
  );
  if (!parsed.success) return parsed.response;

  const input = parsed.data;
  const assetUrl = input.action === "save" ? input.original_url : null;
  if (
    !isValidCloudinaryAsset(
      assetUrl,
      input.cloudinary_public_id,
      input.folder,
    )
  ) {
    return apiErrorResponse(
      "VALIDATION_ERROR",
      "Choose an image uploaded to the selected Sri Abinayas folder.",
      400,
    );
  }

  const supabase = createAdminClient();

  try {
    if (input.action === "read") {
      const asset = await executeSupabaseQuery(
        supabase
          .from("image_adjustments")
          .select("original_url, adjustments")
          .eq("cloudinary_public_id", input.cloudinary_public_id)
          .eq("placement_key", input.placement_key)
          .maybeSingle(),
      );

      return NextResponse.json({ ok: true, asset });
    }

    if (input.action === "save") {
      const saved = await executeSupabaseQuery(
        supabase
          .from("image_adjustments")
          .upsert(
            {
              cloudinary_public_id: input.cloudinary_public_id,
              placement_key: input.placement_key,
              original_url: input.original_url,
              adjustments: input.adjustments,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "cloudinary_public_id,placement_key" },
          )
          .select("id")
          .single(),
      );
      if (!saved) {
        throw new Error("Supabase did not return the saved image adjustment.");
      }

      return NextResponse.json({ ok: true, id: saved.id });
    }

    await deleteCloudinaryImage(input.cloudinary_public_id, input.folder);

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof SupabaseQueryError) {
      console.error("Admin image adjustment request failed.", {
        code: error.code,
      });
      return apiErrorResponse(
        "DATA_ACCESS_FAILED",
        "Unable to save image adjustments.",
        500,
      );
    }

    if (error instanceof Error) {
      console.error("Admin Cloudinary image cleanup failed.", {
        errorName: error.name,
      });
      return apiErrorResponse(
        "INTERNAL_ERROR",
        "Unable to discard the uploaded image.",
        500,
      );
    }

    throw error;
  }
}
