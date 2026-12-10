import { randomUUID } from "node:crypto";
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
import {
  achievementCreateSchema,
  achievementDeleteSchema,
  achievementUpdateSchema,
} from "@/lib/validation/achievements";

type CreateInput = ReturnType<typeof achievementCreateSchema.parse>;
type UpdateInput = ReturnType<typeof achievementUpdateSchema.parse>;
type DeleteInput = ReturnType<typeof achievementDeleteSchema.parse>;
type AdminClient = ReturnType<typeof createAdminClient>;

class AchievementNotFoundError extends Error {}
class AchievementImageValidationError extends Error {}

function requireRow<T>(row: T | null, message: string): T {
  if (row === null) throw new AchievementNotFoundError(message);
  return row;
}

async function authorize(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return apiErrorResponse("FORBIDDEN", "Request rejected.", 403);
  }
  if (!(await getAdminSession())) {
    return apiErrorResponse("UNAUTHORIZED", "Unauthorized.", 401);
  }
  return null;
}

function isValidAchievementImage(
  imageUrl: string | null,
  publicId: string | null,
  required = false,
) {
  if (required && (!imageUrl || !publicId)) return false;
  if (Boolean(imageUrl) !== Boolean(publicId)) return false;
  if (!imageUrl || !publicId) return true;
  const cloudName = requireServerEnv("CLOUDINARY_CLOUD_NAME");
  return (
    imageUrl.startsWith(
      `https://res.cloudinary.com/${cloudName}/image/upload/`,
    ) && publicId.startsWith(`${cloudinaryFolders.achievements}/`)
  );
}

function categorySlug(name: string) {
  const normalized = name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `achievement-${normalized || randomUUID()}`;
}

async function cleanupImage(publicId: string | null) {
  if (!publicId) return null;
  try {
    await deleteCloudinaryImage(publicId, "achievements");
    return null;
  } catch (error) {
    console.error("Achievements Cloudinary cleanup failed.", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return "Content was saved, but an old Cloudinary image could not be deleted.";
  }
}

async function cleanupImageIfUnused(
  supabase: AdminClient,
  publicId: string | null,
) {
  if (!publicId) return null;
  const [coverReference, galleryReference] = await Promise.all([
    executeSupabaseQuery(
      supabase
        .from("achievements")
        .select("id")
        .eq("cloudinary_public_id", publicId)
        .limit(1),
    ),
    executeSupabaseQuery(
      supabase
        .from("achievement_images")
        .select("id")
        .eq("cloudinary_public_id", publicId)
        .limit(1),
    ),
  ]);
  if ((coverReference?.length ?? 0) > 0 || (galleryReference?.length ?? 0) > 0) {
    return null;
  }
  return cleanupImage(publicId);
}

async function findCategory(supabase: AdminClient, id: string) {
  const category = await executeSupabaseQuery(
    supabase
      .from("achievement_categories")
      .select("id")
      .eq("id", id)
      .maybeSingle(),
  );
  return requireRow(category, "Achievement category was not found.");
}

async function findAchievement(supabase: AdminClient, id: string) {
  const achievement = await executeSupabaseQuery(
    supabase
      .from("achievements")
      .select("id, cover_image_url, cloudinary_public_id")
      .eq("id", id)
      .maybeSingle(),
  );
  return requireRow(achievement, "Achievement was not found.");
}

function validateInputImages(input: CreateInput | UpdateInput) {
  if (
    input.kind === "achievement" &&
    !isValidAchievementImage(
      input.cover_image_url,
      input.cloudinary_public_id,
    )
  ) {
    throw new AchievementImageValidationError();
  }
  if (
    input.kind === "image" &&
    !isValidAchievementImage(
      input.image_url,
      input.cloudinary_public_id,
      true,
    )
  ) {
    throw new AchievementImageValidationError();
  }
}

async function createItem(supabase: AdminClient, input: CreateInput) {
  if (input.kind === "category") {
    const baseSlug = categorySlug(input.name);
    const duplicate = await executeSupabaseQuery(
      supabase
        .from("achievement_categories")
        .select("id")
        .eq("slug", baseSlug)
        .maybeSingle(),
    );
    const slug = duplicate
      ? `${baseSlug}-${randomUUID().slice(0, 8)}`
      : baseSlug;
    const { kind: _kind, ...values } = input;
    const row = await executeSupabaseQuery(
      supabase
        .from("achievement_categories")
        .insert({ ...values, slug, updated_at: new Date().toISOString() })
        .select("id, slug")
        .single(),
    );
    if (!row) throw new SupabaseQueryError("NO_ROW");
    return { id: row.id, slug: row.slug, warning: null };
  }

  if (input.kind === "achievement") {
    if (input.category_id) await findCategory(supabase, input.category_id);
    const { kind: _kind, ...values } = input;
    const row = await executeSupabaseQuery(
      supabase
        .from("achievements")
        .insert({ ...values, service_id: null })
        .select("id")
        .single(),
    );
    if (!row) throw new SupabaseQueryError("NO_ROW");
    return { id: row.id, warning: null };
  }

  await findAchievement(supabase, input.achievement_id);
  const { kind: _kind, ...values } = input;
  const row = await executeSupabaseQuery(
    supabase
      .from("achievement_images")
      .insert(values)
      .select("id")
      .single(),
  );
  if (!row) throw new SupabaseQueryError("NO_ROW");
  return { id: row.id, warning: null };
}

async function updateItem(supabase: AdminClient, input: UpdateInput) {
  if (input.kind === "category") {
    const { kind: _kind, id, ...values } = input;
    const row = await executeSupabaseQuery(
      supabase
        .from("achievement_categories")
        .update({ ...values, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select("id")
        .maybeSingle(),
    );
    const saved = requireRow(row, "Achievement category was not found.");
    return { id: saved.id, warning: null };
  }

  if (input.kind === "achievement") {
    const current = await findAchievement(supabase, input.id);
    if (input.category_id) await findCategory(supabase, input.category_id);
    const { kind: _kind, id, ...values } = input;
    const row = await executeSupabaseQuery(
      supabase
        .from("achievements")
        .update({ ...values, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select("id")
        .maybeSingle(),
    );
    const saved = requireRow(row, "Achievement was not found.");
    const warning =
      current.cloudinary_public_id !== input.cloudinary_public_id
        ? await cleanupImageIfUnused(supabase, current.cloudinary_public_id)
        : null;
    return { id: saved.id, warning };
  }

  await findAchievement(supabase, input.achievement_id);
  const current = await executeSupabaseQuery(
    supabase
      .from("achievement_images")
      .select("id, cloudinary_public_id")
      .eq("id", input.id)
      .eq("achievement_id", input.achievement_id)
      .maybeSingle(),
  );
  const currentImage = requireRow(
    current,
    "Achievement photograph was not found.",
  );
  const { kind: _kind, id, ...values } = input;
  const row = await executeSupabaseQuery(
    supabase
      .from("achievement_images")
      .update(values)
      .eq("id", id)
      .eq("achievement_id", input.achievement_id)
      .select("id")
      .maybeSingle(),
  );
  const saved = requireRow(row, "Achievement photograph was not found.");
  const warning =
    currentImage.cloudinary_public_id !== input.cloudinary_public_id
      ? await cleanupImageIfUnused(
          supabase,
          currentImage.cloudinary_public_id,
        )
      : null;
  return { id: saved.id, warning };
}

async function deleteItem(supabase: AdminClient, input: DeleteInput) {
  if (input.kind === "category") {
    const row = await executeSupabaseQuery(
      supabase
        .from("achievement_categories")
        .delete()
        .eq("id", input.id)
        .select("id")
        .maybeSingle(),
    );
    requireRow(row, "Achievement category was not found.");
    return null;
  }

  if (input.kind === "image") {
    const row = await executeSupabaseQuery(
      supabase
        .from("achievement_images")
        .delete()
        .eq("id", input.id)
        .eq("achievement_id", input.achievement_id)
        .select("id, cloudinary_public_id")
        .maybeSingle(),
    );
    const deletedImage = requireRow(
      row,
      "Achievement photograph was not found.",
    );
    return cleanupImageIfUnused(supabase, deletedImage.cloudinary_public_id);
  }

  const achievement = await findAchievement(supabase, input.id);
  const imageRows = await executeSupabaseQuery(
    supabase
      .from("achievement_images")
      .select("id, cloudinary_public_id")
      .eq("achievement_id", input.id),
  );
  await executeSupabaseQuery(
    supabase
      .from("achievement_images")
      .delete()
      .eq("achievement_id", input.id)
      .select("id"),
  );
  const deleted = await executeSupabaseQuery(
    supabase
      .from("achievements")
      .delete()
      .eq("id", input.id)
      .select("id")
      .maybeSingle(),
  );
  requireRow(deleted, "Achievement was not found.");
  const publicIds = new Set<string>();
  if (achievement.cloudinary_public_id) {
    publicIds.add(achievement.cloudinary_public_id);
  }
  for (const image of imageRows as Array<{ cloudinary_public_id: string }>) {
    publicIds.add(image.cloudinary_public_id);
  }
  const warnings = await Promise.all(
    [...publicIds].map((publicId) =>
      cleanupImageIfUnused(supabase, publicId),
    ),
  );
  return warnings.find(Boolean) ?? null;
}

export async function POST(request: NextRequest) {
  const authorizationError = await authorize(request);
  if (authorizationError) return authorizationError;
  const parsed = await parseJsonBody(request, achievementCreateSchema, {
    includeValidationIssues: true,
  });
  if (!parsed.success) return parsed.response;

  try {
    validateInputImages(parsed.data);
    const result = await createItem(createAdminClient(), parsed.data);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return handleAchievementError(error, "create");
  }
}

export async function PATCH(request: NextRequest) {
  const authorizationError = await authorize(request);
  if (authorizationError) return authorizationError;
  const parsed = await parseJsonBody(request, achievementUpdateSchema, {
    includeValidationIssues: true,
  });
  if (!parsed.success) return parsed.response;

  try {
    validateInputImages(parsed.data);
    const result = await updateItem(createAdminClient(), parsed.data);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return handleAchievementError(error, "update");
  }
}

export async function DELETE(request: NextRequest) {
  const authorizationError = await authorize(request);
  if (authorizationError) return authorizationError;
  const parsed = await parseJsonBody(request, achievementDeleteSchema, {
    includeValidationIssues: true,
  });
  if (!parsed.success) return parsed.response;

  try {
    const warning = await deleteItem(createAdminClient(), parsed.data);
    return NextResponse.json({ ok: true, warning });
  } catch (error) {
    return handleAchievementError(error, "delete");
  }
}

function handleAchievementError(error: unknown, operation: string) {
  if (error instanceof AchievementNotFoundError) {
    return apiErrorResponse("DATA_ACCESS_FAILED", error.message, 404);
  }
  if (error instanceof AchievementImageValidationError) {
    return apiErrorResponse(
      "VALIDATION_ERROR",
      "Select a Cloudinary image uploaded to the Sri Abinayas achievements folder.",
      400,
    );
  }
  if (error instanceof SupabaseQueryError) {
    console.error(`Admin achievements ${operation} failed.`, {
      code: error.code,
    });
    if (error.code === "23505") {
      return apiErrorResponse(
        "CONFLICT",
        "An achievement item with the same category slug already exists.",
        409,
      );
    }
    return apiErrorResponse(
      "DATA_ACCESS_FAILED",
      `Unable to ${operation} achievement content.`,
      500,
    );
  }
  console.error(`Admin achievements ${operation} failed unexpectedly.`, {
    errorName: error instanceof Error ? error.name : "UnknownError",
  });
  return apiErrorResponse(
    "INTERNAL_ERROR",
    `Unable to ${operation} achievement content.`,
    500,
  );
}
