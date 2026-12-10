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
  galleryCreateSchema,
  galleryDeleteSchema,
  galleryUpdateSchema,
} from "@/lib/validation/gallery";

type CreateInput = ReturnType<typeof galleryCreateSchema.parse>;
type UpdateInput = ReturnType<typeof galleryUpdateSchema.parse>;
type DeleteInput = ReturnType<typeof galleryDeleteSchema.parse>;
type AdminClient = ReturnType<typeof createAdminClient>;

class GalleryNotFoundError extends Error {}
class GalleryImageValidationError extends Error {}
class GalleryCategoryRequiredError extends Error {}

function requireRow<T>(row: T | null, message: string): T {
  if (row === null) throw new GalleryNotFoundError(message);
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

function categorySlug(name: string) {
  const normalized = name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `gallery-${normalized || "category"}-${randomUUID().slice(0, 8)}`;
}

function isValidGalleryImage(
  imageUrl: string | null,
  publicId: string | null,
) {
  if (!imageUrl || !publicId) return false;
  const cloudName = requireServerEnv("CLOUDINARY_CLOUD_NAME");
  return (
    imageUrl.startsWith(
      `https://res.cloudinary.com/${cloudName}/image/upload/`,
    ) && publicId.startsWith(`${cloudinaryFolders.gallery}/`)
  );
}

async function findCategory(supabase: AdminClient, id: string) {
  const row = await executeSupabaseQuery(
    supabase
      .from("gallery_categories")
      .select("id, name, slug")
      .eq("id", id)
      .maybeSingle(),
  );
  return requireRow(row, "Gallery category was not found.");
}

async function cleanupImageIfUnused(
  supabase: AdminClient,
  publicId: string | null,
) {
  if (!publicId) return null;
  const references = await executeSupabaseQuery(
    supabase
      .from("gallery_items")
      .select("id")
      .eq("cloudinary_public_id", publicId)
      .limit(1),
  );
  if ((references?.length ?? 0) > 0) return null;

  try {
    await deleteCloudinaryImage(publicId, "gallery");
    return null;
  } catch (error) {
    console.error("Gallery Cloudinary cleanup failed.", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return "Content was saved, but an old Cloudinary image could not be deleted.";
  }
}

async function createItem(supabase: AdminClient, input: CreateInput) {
  if (input.kind === "category") {
    const { kind: _kind, ...values } = input;
    const row = await executeSupabaseQuery(
      supabase
        .from("gallery_categories")
        .insert({
          ...values,
          slug: categorySlug(values.name),
          updated_at: new Date().toISOString(),
        })
        .select("id, slug")
        .single(),
    );
    const saved = requireRow(row, "Gallery category could not be created.");
    return { id: saved.id, slug: saved.slug, warning: null };
  }

  if (!input.category_id) throw new GalleryCategoryRequiredError();
  await findCategory(supabase, input.category_id);
  if (!isValidGalleryImage(input.image_url, input.cloudinary_public_id)) {
    throw new GalleryImageValidationError();
  }
  const { kind: _kind, ...values } = input;
  const row = await executeSupabaseQuery(
    supabase
      .from("gallery_items")
      .insert(values)
      .select("id")
      .single(),
  );
  const saved = requireRow(row, "Gallery photograph could not be created.");
  return { id: saved.id, warning: null };
}

async function updateItem(supabase: AdminClient, input: UpdateInput) {
  if (input.kind === "category") {
    const current = await findCategory(supabase, input.id);
    const { kind: _kind, id, ...values } = input;
    const row = await executeSupabaseQuery(
      supabase
        .from("gallery_categories")
        .update({
          ...values,
          slug:
            current.name === values.name
              ? current.slug
              : categorySlug(values.name),
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select("id")
        .maybeSingle(),
    );
    const saved = requireRow(row, "Gallery category was not found.");
    return { id: saved.id, warning: null };
  }

  if (input.category_id) await findCategory(supabase, input.category_id);
  const current = await executeSupabaseQuery(
    supabase
      .from("gallery_items")
      .select("id, cloudinary_public_id")
      .eq("id", input.id)
      .maybeSingle(),
  );
  const existing = requireRow(current, "Gallery photograph was not found.");
  if (!isValidGalleryImage(input.image_url, input.cloudinary_public_id)) {
    throw new GalleryImageValidationError();
  }
  const { kind: _kind, id, ...values } = input;
  const row = await executeSupabaseQuery(
    supabase
      .from("gallery_items")
      .update({ ...values, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("id")
      .maybeSingle(),
  );
  const saved = requireRow(row, "Gallery photograph was not found.");
  const warning =
    existing.cloudinary_public_id !== input.cloudinary_public_id
      ? await cleanupImageIfUnused(supabase, existing.cloudinary_public_id)
      : null;
  return { id: saved.id, warning };
}

async function deleteItem(supabase: AdminClient, input: DeleteInput) {
  if (input.kind === "category") {
    await findCategory(supabase, input.id);
    await executeSupabaseQuery(
      supabase
        .from("gallery_items")
        .update({ category_id: null, updated_at: new Date().toISOString() })
        .eq("category_id", input.id),
    );
    const deleted = await executeSupabaseQuery(
      supabase
        .from("gallery_categories")
        .delete()
        .eq("id", input.id)
        .select("id")
        .maybeSingle(),
    );
    requireRow(deleted, "Gallery category was not found.");
    return null;
  }

  const deleted = await executeSupabaseQuery(
    supabase
      .from("gallery_items")
      .delete()
      .eq("id", input.id)
      .select("id, cloudinary_public_id")
      .maybeSingle(),
  );
  const item = requireRow(deleted, "Gallery photograph was not found.");
  return cleanupImageIfUnused(supabase, item.cloudinary_public_id);
}

function handleGalleryError(error: unknown, operation: string) {
  if (error instanceof GalleryNotFoundError) {
    return apiErrorResponse("DATA_ACCESS_FAILED", error.message, 404);
  }
  if (error instanceof GalleryImageValidationError) {
    return apiErrorResponse(
      "VALIDATION_ERROR",
      "Select a Cloudinary image uploaded to the Sri Abinayas gallery folder.",
      400,
    );
  }
  if (error instanceof GalleryCategoryRequiredError) {
    return apiErrorResponse(
      "VALIDATION_ERROR",
      "Choose a category before adding a photograph.",
      400,
    );
  }
  if (error instanceof SupabaseQueryError) {
    console.error(`Admin gallery ${operation} failed.`, {
      code: error.code,
    });
    if (error.code === "23505") {
      return apiErrorResponse(
        "CONFLICT",
        "A gallery category with this name could not be saved.",
        409,
      );
    }
    return apiErrorResponse(
      "DATA_ACCESS_FAILED",
      `Unable to ${operation} gallery content.`,
      500,
    );
  }
  console.error(`Admin gallery ${operation} failed unexpectedly.`, {
    errorName: error instanceof Error ? error.name : "UnknownError",
  });
  return apiErrorResponse(
    "INTERNAL_ERROR",
    `Unable to ${operation} gallery content.`,
    500,
  );
}

export async function POST(request: NextRequest) {
  const authorizationError = await authorize(request);
  if (authorizationError) return authorizationError;
  const parsed = await parseJsonBody(request, galleryCreateSchema, {
    includeValidationIssues: true,
  });
  if (!parsed.success) return parsed.response;

  try {
    const result = await createItem(createAdminClient(), parsed.data);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return handleGalleryError(error, "create");
  }
}

export async function PATCH(request: NextRequest) {
  const authorizationError = await authorize(request);
  if (authorizationError) return authorizationError;
  const parsed = await parseJsonBody(request, galleryUpdateSchema, {
    includeValidationIssues: true,
  });
  if (!parsed.success) return parsed.response;

  try {
    const result = await updateItem(createAdminClient(), parsed.data);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return handleGalleryError(error, "update");
  }
}

export async function DELETE(request: NextRequest) {
  const authorizationError = await authorize(request);
  if (authorizationError) return authorizationError;
  const parsed = await parseJsonBody(request, galleryDeleteSchema, {
    includeValidationIssues: true,
  });
  if (!parsed.success) return parsed.response;

  try {
    const warning = await deleteItem(createAdminClient(), parsed.data);
    return NextResponse.json({ ok: true, warning });
  } catch (error) {
    return handleGalleryError(error, "delete");
  }
}
