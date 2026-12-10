import { NextResponse, type NextRequest } from "next/server";
import { cloudinaryFolders } from "@/config/cloudinary-folders";
import { deleteCloudinaryImage } from "@/lib/cloudinary/delete";
import { isSameOriginRequest } from "@/lib/auth/origin";
import { getAdminSession } from "@/lib/auth/session";
import { apiErrorResponse } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/parse-json";
import { requireServerEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  executeSupabaseQuery,
  SupabaseQueryError,
} from "@/lib/supabase/query";
import { z } from "zod";

const contactLinkSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) =>
      value === "" || /^(https?:\/\/|mailto:|tel:)/i.test(value),
    "Use an https, http, email, or telephone link.",
  )
  .nullable()
  .optional();

const developerProfileUpdateSchema = z
  .object({
    id: z.string().uuid().optional(),
    full_name: z.string().trim().min(1).max(120),
    designation: z.string().trim().min(1).max(120),
    experience: z.string().trim().min(1).max(200),
    bio: z.string().trim().min(1).max(5000),
    headline: z.string().trim().min(1).max(200),
    clients_count: z.number().int().min(0).max(9999).nullable().optional(),
    contact_link: contactLinkSchema,
    profile_image_url: z.string().trim().url().max(1000).nullable().optional(),
    cloudinary_public_id: z.string().trim().max(512).nullable().optional(),
    banner_image_url: z.string().trim().url().max(1000).nullable().optional(),
    banner_cloudinary_public_id: z
      .string()
      .trim()
      .max(512)
      .nullable()
      .optional(),
    is_published: z.boolean(),
  })
  .strict()
  .superRefine((input, context) => {
    if (Boolean(input.profile_image_url) !== Boolean(input.cloudinary_public_id)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Profile image URL and Cloudinary public ID must be provided together.",
        path: ["profile_image_url"],
      });
    }

    if (
      Boolean(input.banner_image_url) !==
      Boolean(input.banner_cloudinary_public_id)
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Banner image URL and Cloudinary public ID must be provided together.",
        path: ["banner_image_url"],
      });
    }
  });

const DEVELOPER_COLUMNS =
  "id, full_name, designation, experience, bio, headline, clients_count, contact_link, profile_image_url, cloudinary_public_id, banner_image_url, banner_cloudinary_public_id, is_published";
const EXISTING_IMAGE_COLUMNS =
  "id, cloudinary_public_id, banner_cloudinary_public_id";

async function authorize(
  request: NextRequest,
  requireSameOrigin = true,
) {
  if (requireSameOrigin && !isSameOriginRequest(request)) {
    return apiErrorResponse("FORBIDDEN", "Request rejected.", 403);
  }
  if (!(await getAdminSession())) {
    return apiErrorResponse("UNAUTHORIZED", "Unauthorized.", 401);
  }
  return null;
}

function isValidDeveloperImage(
  imageUrl: string | null | undefined,
  publicId: string | null | undefined,
) {
  if (Boolean(imageUrl) !== Boolean(publicId)) return false;
  if (!imageUrl || !publicId) return true;

  const cloudName = requireServerEnv("CLOUDINARY_CLOUD_NAME");
  return (
    imageUrl.startsWith(`https://res.cloudinary.com/${cloudName}/image/upload/`) &&
    publicId.startsWith(`${cloudinaryFolders.developer}/`)
  );
}

async function cleanupReplacedImage(
  oldPublicId: string | null,
  newPublicId: string | null | undefined,
) {
  if (!oldPublicId || oldPublicId === newPublicId) return null;

  try {
    await deleteCloudinaryImage(oldPublicId, "developer");
    return null;
  } catch (error) {
    console.error("Developer profile Cloudinary cleanup failed.", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return "Profile saved, but an old Cloudinary image could not be deleted.";
  }
}

export async function GET(request: NextRequest) {
  const authorizationError = await authorize(request, false);
  if (authorizationError) return authorizationError;

  try {
    const developer = await executeSupabaseQuery(
      createAdminClient()
        .from("developer_profile")
        .select(DEVELOPER_COLUMNS)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle(),
    );
    return NextResponse.json({ developer: developer ?? null });
  } catch (error) {
    if (error instanceof SupabaseQueryError) {
      console.error("Admin developer profile fetch failed.", {
        code: error.code,
      });
      return apiErrorResponse(
        "DATA_ACCESS_FAILED",
        "Unable to load developer profile.",
        500,
      );
    }
    throw error;
  }
}

export async function PATCH(request: NextRequest) {
  const authorizationError = await authorize(request);
  if (authorizationError) return authorizationError;

  const parsed = await parseJsonBody(request, developerProfileUpdateSchema, {
    includeValidationIssues: true,
  });
  if (!parsed.success) return parsed.response;

  const input = parsed.data;
  if (
    !isValidDeveloperImage(input.profile_image_url, input.cloudinary_public_id) ||
    !isValidDeveloperImage(
      input.banner_image_url,
      input.banner_cloudinary_public_id,
    )
  ) {
    return apiErrorResponse(
      "VALIDATION_ERROR",
      "Profile and banner images must be matching uploads from the developer folder.",
      400,
    );
  }

  const supabase = createAdminClient();

  try {
    const existing = await executeSupabaseQuery(
      supabase
        .from("developer_profile")
        .select(EXISTING_IMAGE_COLUMNS)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle(),
    );

    const values = {
      full_name: input.full_name,
      designation: input.designation,
      experience: input.experience,
      bio: input.bio,
      headline: input.headline,
      clients_count: input.clients_count ?? null,
      contact_link: input.contact_link?.trim() || null,
      profile_image_url: input.profile_image_url ?? null,
      cloudinary_public_id: input.cloudinary_public_id ?? null,
      banner_image_url: input.banner_image_url ?? null,
      banner_cloudinary_public_id:
        input.banner_cloudinary_public_id ?? null,
      is_published: input.is_published,
      updated_at: new Date().toISOString(),
    };

    const saved = existing?.id
      ? await executeSupabaseQuery(
          supabase
            .from("developer_profile")
            .update(values)
            .eq("id", input.id ?? existing.id)
            .select("id")
            .single(),
        )
      : await executeSupabaseQuery(
          supabase
            .from("developer_profile")
            .insert(values)
            .select("id")
            .single(),
        );

    if (!saved) throw new SupabaseQueryError("NO_ROW");

    const cleanupWarnings = await Promise.all([
      cleanupReplacedImage(
        existing?.cloudinary_public_id ?? null,
        input.cloudinary_public_id,
      ),
      cleanupReplacedImage(
        existing?.banner_cloudinary_public_id ?? null,
        input.banner_cloudinary_public_id,
      ),
    ]);

    return NextResponse.json({
      ok: true,
      id: saved.id,
      warning: cleanupWarnings.find(Boolean) ?? null,
    });
  } catch (error) {
    if (error instanceof SupabaseQueryError) {
      console.error("Admin developer profile save failed.", {
        code: error.code,
      });
      return apiErrorResponse(
        "DATA_ACCESS_FAILED",
        "Unable to save developer profile.",
        500,
      );
    }
    throw error;
  }
}
