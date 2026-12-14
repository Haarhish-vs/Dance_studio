import { NextResponse, type NextRequest } from "next/server";
import {
  cloudinaryFolders,
  type CloudinaryFolderKey,
} from "@/config/cloudinary-folders";
import { ABOUT_LEADERSHIP_ROLES } from "@/features/about/data";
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
import {
  aboutCreateSchema,
  aboutDeleteSchema,
  aboutUpdateSchema,
} from "@/lib/validation/about";

type AboutCreateInput = ReturnType<typeof aboutCreateSchema.parse>;
type AboutUpdateInput = ReturnType<typeof aboutUpdateSchema.parse>;
type AboutDeleteInput = ReturnType<typeof aboutDeleteSchema.parse>;

class AboutConflictError extends Error {}

async function authorize(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return apiErrorResponse("FORBIDDEN", "Request rejected.", 403);
  }

  if (!(await getAdminSession())) {
    return apiErrorResponse("UNAUTHORIZED", "Unauthorized.", 401);
  }

  return null;
}

function isValidImageReference(
  imageUrl: string | null,
  publicId: string | null,
  folder: CloudinaryFolderKey,
) {
  if (Boolean(imageUrl) !== Boolean(publicId)) {
    return false;
  }

  if (!imageUrl || !publicId) {
    return true;
  }

  const cloudName = requireServerEnv("CLOUDINARY_CLOUD_NAME");
  return (
    imageUrl.startsWith(
      `https://res.cloudinary.com/${cloudName}/image/upload/`,
    ) && publicId.startsWith(`${cloudinaryFolders[folder]}/`)
  );
}

async function cleanupOldImage(
  publicId: string | null,
  folder: CloudinaryFolderKey,
) {
  if (!publicId) return null;

  try {
    await deleteCloudinaryImage(publicId, folder);
    return null;
  } catch (error) {
    console.error("Admin About Cloudinary cleanup failed.", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return "Content was saved, but an old Cloudinary image could not be deleted.";
  }
}

export async function POST(request: NextRequest) {
  const authorizationError = await authorize(request);
  if (authorizationError) return authorizationError;

  const parsed = await parseJsonBody(request, aboutCreateSchema, {
    includeValidationIssues: true,
  });
  if (!parsed.success) return parsed.response;

  const folder = parsed.data.kind === "section" ? "about" : "leadership";
  if (
    !isValidImageReference(
      parsed.data.image_url,
      parsed.data.cloudinary_public_id,
      folder,
    )
  ) {
    return apiErrorResponse(
      "VALIDATION_ERROR",
      "Image URL and Cloudinary public ID must be a matching uploaded image.",
      400,
    );
  }

  const supabase = createAdminClient();

  try {
    const id = await createAboutItem(supabase, parsed.data);
    return NextResponse.json({ ok: true, id });
  } catch (error) {
    return handleAboutError(error, "create");
  }
}

export async function PATCH(request: NextRequest) {
  const authorizationError = await authorize(request);
  if (authorizationError) return authorizationError;

  const parsed = await parseJsonBody(request, aboutUpdateSchema, {
    includeValidationIssues: true,
  });
  if (!parsed.success) return parsed.response;

  const folder = parsed.data.kind === "section" ? "about" : "leadership";
  if (
    !isValidImageReference(
      parsed.data.image_url,
      parsed.data.cloudinary_public_id,
      folder,
    )
  ) {
    return apiErrorResponse(
      "VALIDATION_ERROR",
      "Image URL and Cloudinary public ID must be a matching uploaded image.",
      400,
    );
  }

  const supabase = createAdminClient();

  try {
    const result = await updateAboutItem(supabase, parsed.data);
    return NextResponse.json({ ok: true, id: result.id, warning: result.warning });
  } catch (error) {
    return handleAboutError(error, "update");
  }
}

export async function DELETE(request: NextRequest) {
  const authorizationError = await authorize(request);
  if (authorizationError) return authorizationError;

  const parsed = await parseJsonBody(request, aboutDeleteSchema, {
    includeValidationIssues: true,
  });
  if (!parsed.success) return parsed.response;

  const supabase = createAdminClient();

  try {
    const warning = await deleteAboutItem(supabase, parsed.data);
    return NextResponse.json({ ok: true, warning });
  } catch (error) {
    return handleAboutError(error, "delete");
  }
}

async function createAboutItem(
  supabase: ReturnType<typeof createAdminClient>,
  input: AboutCreateInput,
) {
  if (input.kind === "section") {
    const existing = await executeSupabaseQuery(
      supabase
        .from("homepage_sections")
        .select("id")
        .eq("section_key", input.section_key)
        .maybeSingle(),
    );

    if (existing) {
      throw new AboutConflictError("This About section already exists.");
    }

    const record = await executeSupabaseQuery(
      supabase
        .from("homepage_sections")
        .insert({
          section_key: input.section_key,
          title: input.title,
          subtitle: input.subtitle || null,
          description: input.description || null,
          seo_title: input.seo_title || null,
          seo_description: input.seo_description || null,
          image_alt_text: input.image_alt_text || null,
          image_url: input.image_url,
          cloudinary_public_id: input.cloudinary_public_id,
          is_visible: input.is_visible,
          sort_order: input.sort_order,
        })
        .select("id")
        .single(),
    );

    return requireSavedId(record);
  }

  const existing = await executeSupabaseQuery(
    supabase
      .from("leadership_profiles")
      .select("id")
      .eq("designation", input.designation)
      .maybeSingle(),
  );

  if (existing) {
    throw new AboutConflictError("This leadership profile already exists.");
  }

  const record = await executeSupabaseQuery(
    supabase
      .from("leadership_profiles")
      .insert({
        designation: input.designation,
        full_name: input.full_name,
        biography: input.biography || null,
        experience: input.experience || null,
        image_url: input.image_url,
        cloudinary_public_id: input.cloudinary_public_id,
        is_active: input.is_active,
        sort_order: input.sort_order,
      })
      .select("id")
      .single(),
  );

  return requireSavedId(record);
}

async function updateAboutItem(
  supabase: ReturnType<typeof createAdminClient>,
  input: AboutUpdateInput,
) {
  if (input.kind === "section") {
    const current = await executeSupabaseQuery(
      supabase
        .from("homepage_sections")
        .select("id, cloudinary_public_id")
        .eq("id", input.id)
        .eq("section_key", input.section_key)
        .single(),
    );
    if (!current) throw new SupabaseQueryError("NO_ROW");

    const saved = await executeSupabaseQuery(
      supabase
        .from("homepage_sections")
        .update({
          title: input.title,
          subtitle: input.subtitle || null,
          description: input.description || null,
          seo_title: input.seo_title || null,
          seo_description: input.seo_description || null,
          image_alt_text: input.image_alt_text || null,
          image_url: input.image_url,
          cloudinary_public_id: input.cloudinary_public_id,
          is_visible: input.is_visible,
          sort_order: input.sort_order,
        })
        .eq("id", input.id)
        .eq("section_key", input.section_key)
        .select("id")
        .single(),
    );
    const warning =
      current.cloudinary_public_id !== input.cloudinary_public_id
        ? await cleanupOldImage(current.cloudinary_public_id, "about")
        : null;

    return { id: requireSavedId(saved), warning };
  }

  const current = await executeSupabaseQuery(
    supabase
      .from("leadership_profiles")
      .select("id, cloudinary_public_id")
      .eq("id", input.id)
      .in("designation", [...ABOUT_LEADERSHIP_ROLES])
      .single(),
  );
  if (!current) throw new SupabaseQueryError("NO_ROW");

  const saved = await executeSupabaseQuery(
    supabase
      .from("leadership_profiles")
      .update({
        full_name: input.full_name,
        biography: input.biography || null,
        experience: input.experience || null,
        image_url: input.image_url,
        cloudinary_public_id: input.cloudinary_public_id,
        is_active: input.is_active,
        sort_order: input.sort_order,
      })
      .eq("id", input.id)
      .in("designation", [...ABOUT_LEADERSHIP_ROLES])
      .select("id")
      .single(),
  );
  const warning =
    current.cloudinary_public_id !== input.cloudinary_public_id
      ? await cleanupOldImage(current.cloudinary_public_id, "leadership")
      : null;

  return { id: requireSavedId(saved), warning };
}

async function deleteAboutItem(
  supabase: ReturnType<typeof createAdminClient>,
  input: AboutDeleteInput,
) {
  if (input.kind === "section") {
    const current = await executeSupabaseQuery(
      supabase
        .from("homepage_sections")
        .select("cloudinary_public_id")
        .eq("id", input.id)
        .eq("section_key", input.section_key)
        .single(),
    );
    if (!current) throw new SupabaseQueryError("NO_ROW");

    await executeSupabaseQuery(
      supabase
        .from("homepage_sections")
        .delete()
        .eq("id", input.id)
        .eq("section_key", input.section_key)
        .select("id")
        .single(),
    );

    return cleanupOldImage(current.cloudinary_public_id, "about");
  }

  const current = await executeSupabaseQuery(
    supabase
      .from("leadership_profiles")
      .select("cloudinary_public_id")
      .eq("id", input.id)
      .in("designation", [...ABOUT_LEADERSHIP_ROLES])
      .single(),
  );
  if (!current) throw new SupabaseQueryError("NO_ROW");

  await executeSupabaseQuery(
    supabase
      .from("leadership_profiles")
      .delete()
      .eq("id", input.id)
      .in("designation", [...ABOUT_LEADERSHIP_ROLES])
      .select("id")
      .single(),
  );

  return cleanupOldImage(current.cloudinary_public_id, "leadership");
}

function handleAboutError(error: unknown, operation: string) {
  if (error instanceof AboutConflictError) {
    return apiErrorResponse("CONFLICT", error.message, 409);
  }

  if (error instanceof SupabaseQueryError) {
    console.error(`Admin About ${operation} failed.`, { code: error.code });
    return apiErrorResponse(
      "DATA_ACCESS_FAILED",
      `Unable to ${operation} About content.`,
      500,
    );
  }

  throw error;
}

function requireSavedId(record: { id: string } | null) {
  if (!record?.id) {
    throw new SupabaseQueryError("NO_ROW");
  }

  return record.id;
}
