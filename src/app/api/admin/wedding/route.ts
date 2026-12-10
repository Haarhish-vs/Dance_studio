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
  weddingCreateSchema,
  weddingDeleteSchema,
  weddingUpdateSchema,
} from "@/lib/validation/wedding";

type CreateInput = ReturnType<typeof weddingCreateSchema.parse>;
type UpdateInput = ReturnType<typeof weddingUpdateSchema.parse>;
type DeleteInput = ReturnType<typeof weddingDeleteSchema.parse>;
type AdminClient = ReturnType<typeof createAdminClient>;

class WeddingConflictError extends Error {}
class WeddingNotFoundError extends Error {}
class WeddingImageValidationError extends Error {}

function requireSavedRow<T>(row: T): NonNullable<T> {
  if (row === null || row === undefined) {
    throw new SupabaseQueryError("NO_ROW");
  }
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

function isValidWeddingImage(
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
    ) && publicId.startsWith(`${cloudinaryFolders.wedding}/`)
  );
}

function categorySlug(name: string) {
  const normalized = name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `wedding-${normalized || randomUUID()}`;
}

async function cleanupImage(publicId: string | null) {
  if (!publicId) return null;
  try {
    await deleteCloudinaryImage(publicId, "wedding");
    return null;
  } catch (error) {
    console.error("Wedding planner Cloudinary cleanup failed.", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return "Content was saved, but an old Cloudinary image could not be deleted.";
  }
}

async function findService(supabase: AdminClient, id: string) {
  const service = await executeSupabaseQuery(
    supabase
      .from("wedding_services")
      .select("id, slug, cover_image_url, cloudinary_public_id")
      .eq("id", id)
      .maybeSingle(),
  );
  if (!service) throw new WeddingNotFoundError("Wedding service was not found.");
  return service;
}

async function findCategory(supabase: AdminClient, id: string) {
  const category = await executeSupabaseQuery(
    supabase
      .from("wedding_service_categories")
      .select("id")
      .eq("id", id)
      .maybeSingle(),
  );
  if (!category) {
    throw new WeddingNotFoundError("Wedding service category was not found.");
  }
  return category;
}

function validateInputImages(input: CreateInput | UpdateInput) {
  if (
    input.kind === "content" &&
    !isValidWeddingImage(input.hero_image_url, input.hero_cloudinary_public_id)
  ) {
    throw new WeddingImageValidationError();
  }
  if (
    input.kind === "service" &&
    !isValidWeddingImage(input.cover_image_url, input.cloudinary_public_id)
  ) {
    throw new WeddingImageValidationError();
  }
  if (
    (input.kind === "image" || input.kind === "highlight") &&
    !isValidWeddingImage(input.image_url, input.cloudinary_public_id, true)
  ) {
    throw new WeddingImageValidationError();
  }
}

async function createItem(supabase: AdminClient, input: CreateInput) {
  if (input.kind === "content") {
    const current = await executeSupabaseQuery(
      supabase
        .from("wedding_planner_content")
        .select("hero_cloudinary_public_id")
        .eq("id", true)
        .maybeSingle(),
    );
    const { kind: _kind, ...values } = input;
    await executeSupabaseQuery(
      supabase
        .from("wedding_planner_content")
        .upsert({ id: true, ...values, updated_at: new Date().toISOString() })
        .select("id")
        .single(),
    );
    const warning =
      current?.hero_cloudinary_public_id !== input.hero_cloudinary_public_id
        ? await cleanupImage(current?.hero_cloudinary_public_id ?? null)
        : null;
    return { id: "content", slug: null, warning };
  }

  if (input.kind === "category") {
    const baseSlug = categorySlug(input.name);
    const existing = await executeSupabaseQuery(
      supabase
        .from("wedding_service_categories")
        .select("id")
        .eq("slug", baseSlug)
        .maybeSingle(),
    );
    const slug = existing ? `${baseSlug}-${randomUUID().slice(0, 8)}` : baseSlug;
    const { kind: _kind, ...values } = input;
    const row = requireSavedRow(await executeSupabaseQuery(
      supabase
        .from("wedding_service_categories")
        .insert({ ...values, slug, updated_at: new Date().toISOString() })
        .select("id, slug")
        .single(),
    ));
    return { id: row.id, slug: row.slug, warning: null };
  }

  if (input.kind === "service") {
    if (input.category_id) await findCategory(supabase, input.category_id);
    const duplicate = await executeSupabaseQuery(
      supabase
        .from("wedding_services")
        .select("id")
        .eq("slug", input.slug)
        .maybeSingle(),
    );
    if (duplicate) {
      throw new WeddingConflictError(
        "A wedding service with this URL slug already exists.",
      );
    }
    const { kind: _kind, ...values } = input;
    const row = requireSavedRow(await executeSupabaseQuery(
      supabase
        .from("wedding_services")
        .insert({ ...values, updated_at: new Date().toISOString() })
        .select("id, slug")
        .single(),
    ));
    return { id: row.id, slug: row.slug, warning: null };
  }

  if (input.kind === "image") {
    await findService(supabase, input.wedding_service_id);
    if (input.is_primary) {
      await executeSupabaseQuery(
        supabase
          .from("wedding_service_images")
          .update({ is_primary: false })
          .eq("wedding_service_id", input.wedding_service_id),
      );
    }
    const { kind: _kind, ...values } = input;
    const row = requireSavedRow(await executeSupabaseQuery(
      supabase
        .from("wedding_service_images")
        .insert(values)
        .select("id")
        .single(),
    ));
    return { id: row.id, slug: null, warning: null };
  }

  const { kind: _kind, ...values } = input;
  const row = requireSavedRow(await executeSupabaseQuery(
    supabase
      .from("wedding_planner_highlights")
      .insert({ ...values, updated_at: new Date().toISOString() })
      .select("id")
      .single(),
  ));
  return { id: row.id, slug: null, warning: null };
}

async function updateItem(supabase: AdminClient, input: UpdateInput) {
  if (input.kind === "content") {
    const current = await executeSupabaseQuery(
      supabase
        .from("wedding_planner_content")
        .select("hero_cloudinary_public_id")
        .eq("id", true)
        .maybeSingle(),
    );
    const { kind: _kind, ...values } = input;
    await executeSupabaseQuery(
      supabase
        .from("wedding_planner_content")
        .upsert({ id: true, ...values, updated_at: new Date().toISOString() })
        .select("id")
        .single(),
    );
    const warning =
      current?.hero_cloudinary_public_id !== input.hero_cloudinary_public_id
        ? await cleanupImage(current?.hero_cloudinary_public_id ?? null)
        : null;
    return { id: "content", warning };
  }

  if (input.kind === "category") {
    const { kind: _kind, id, ...values } = input;
    const baseSlug = categorySlug(input.name);
    const duplicate = await executeSupabaseQuery(
      supabase
        .from("wedding_service_categories")
        .select("id")
        .eq("slug", baseSlug)
        .neq("id", id)
        .maybeSingle(),
    );
    const slug = duplicate
      ? `${baseSlug}-${randomUUID().slice(0, 8)}`
      : baseSlug;
    const row = requireSavedRow(await executeSupabaseQuery(
      supabase
        .from("wedding_service_categories")
        .update({ ...values, slug, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select("id, slug")
        .single(),
    ));
    return { id: row.id, slug: row.slug, warning: null };
  }

  if (input.kind === "service") {
    const current = await findService(supabase, input.id);
    if (input.category_id) await findCategory(supabase, input.category_id);
    const duplicate = await executeSupabaseQuery(
      supabase
        .from("wedding_services")
        .select("id")
        .eq("slug", input.slug)
        .neq("id", input.id)
        .maybeSingle(),
    );
    if (duplicate) {
      throw new WeddingConflictError(
        "A wedding service with this URL slug already exists.",
      );
    }
    const { kind: _kind, id, ...values } = input;
    const row = requireSavedRow(await executeSupabaseQuery(
      supabase
        .from("wedding_services")
        .update({ ...values, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select("id")
        .single(),
    ));
    const warning =
      current.cloudinary_public_id !== input.cloudinary_public_id
        ? await cleanupImage(current.cloudinary_public_id)
        : null;
    return { id: row.id, warning };
  }

  if (input.kind === "image") {
    await findService(supabase, input.wedding_service_id);
    const current = await executeSupabaseQuery(
      supabase
        .from("wedding_service_images")
        .select("id, cloudinary_public_id")
        .eq("id", input.id)
        .eq("wedding_service_id", input.wedding_service_id)
        .maybeSingle(),
    );
    if (!current) throw new WeddingNotFoundError("Wedding image was not found.");
    const { kind: _kind, id, ...values } = input;
    const row = requireSavedRow(await executeSupabaseQuery(
      supabase
        .from("wedding_service_images")
        .update(values)
        .eq("id", id)
        .eq("wedding_service_id", input.wedding_service_id)
        .select("id")
        .single(),
    ));
    if (input.is_primary) {
      await executeSupabaseQuery(
        supabase
          .from("wedding_service_images")
          .update({ is_primary: false })
          .eq("wedding_service_id", input.wedding_service_id)
          .neq("id", input.id),
      );
    }
    const warning =
      current.cloudinary_public_id !== input.cloudinary_public_id
        ? await cleanupImage(current.cloudinary_public_id)
        : null;
    return { id: row.id, warning };
  }

  const current = await executeSupabaseQuery(
    supabase
      .from("wedding_planner_highlights")
      .select("id, cloudinary_public_id")
      .eq("id", input.id)
      .maybeSingle(),
  );
  if (!current) throw new WeddingNotFoundError("Wedding highlight was not found.");
  const { kind: _kind, id, ...values } = input;
  const row = requireSavedRow(await executeSupabaseQuery(
    supabase
      .from("wedding_planner_highlights")
      .update({ ...values, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("id")
      .single(),
  ));
  const warning =
    current.cloudinary_public_id !== input.cloudinary_public_id
      ? await cleanupImage(current.cloudinary_public_id)
      : null;
  return { id: row.id, warning };
}

async function deleteItem(supabase: AdminClient, input: DeleteInput) {
  if (input.kind === "category") {
    requireSavedRow(await executeSupabaseQuery(
      supabase
        .from("wedding_service_categories")
        .delete()
        .eq("id", input.id)
        .select("id")
        .single(),
    ));
    return null;
  }

  if (input.kind === "service") {
    const service = await findService(supabase, input.id);
    const images = await executeSupabaseQuery(
      supabase
        .from("wedding_service_images")
        .select("id, cloudinary_public_id")
        .eq("wedding_service_id", input.id),
    );
    await executeSupabaseQuery(
      supabase
        .from("wedding_service_images")
        .delete()
        .eq("wedding_service_id", input.id)
        .select("id"),
    );
    requireSavedRow(await executeSupabaseQuery(
      supabase
        .from("wedding_services")
        .delete()
        .eq("id", input.id)
        .select("id")
        .single(),
    ));
    const warnings = await Promise.all([
      cleanupImage(service.cloudinary_public_id),
      ...(images as Array<{ cloudinary_public_id: string }>).map((image) =>
        cleanupImage(image.cloudinary_public_id),
      ),
    ]);
    return warnings.find(Boolean) ?? null;
  }

  if (input.kind === "image") {
    const row = requireSavedRow(await executeSupabaseQuery(
      supabase
        .from("wedding_service_images")
        .delete()
        .eq("id", input.id)
        .eq("wedding_service_id", input.wedding_service_id)
        .select("id, cloudinary_public_id")
        .single(),
    ));
    return cleanupImage(row.cloudinary_public_id);
  }

  const row = requireSavedRow(await executeSupabaseQuery(
    supabase
      .from("wedding_planner_highlights")
      .delete()
      .eq("id", input.id)
      .select("id, cloudinary_public_id")
      .single(),
  ));
  return cleanupImage(row.cloudinary_public_id);
}

export async function POST(request: NextRequest) {
  const authorizationError = await authorize(request);
  if (authorizationError) return authorizationError;
  const parsed = await parseJsonBody(request, weddingCreateSchema, {
    includeValidationIssues: true,
  });
  if (!parsed.success) return parsed.response;

  try {
    validateInputImages(parsed.data);
    const result = await createItem(createAdminClient(), parsed.data);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return handleWeddingError(error, "create");
  }
}

export async function PATCH(request: NextRequest) {
  const authorizationError = await authorize(request);
  if (authorizationError) return authorizationError;
  const parsed = await parseJsonBody(request, weddingUpdateSchema, {
    includeValidationIssues: true,
  });
  if (!parsed.success) return parsed.response;

  try {
    validateInputImages(parsed.data);
    const result = await updateItem(createAdminClient(), parsed.data);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return handleWeddingError(error, "update");
  }
}

export async function DELETE(request: NextRequest) {
  const authorizationError = await authorize(request);
  if (authorizationError) return authorizationError;
  const parsed = await parseJsonBody(request, weddingDeleteSchema, {
    includeValidationIssues: true,
  });
  if (!parsed.success) return parsed.response;

  try {
    const warning = await deleteItem(createAdminClient(), parsed.data);
    return NextResponse.json({ ok: true, warning });
  } catch (error) {
    return handleWeddingError(error, "delete");
  }
}

function handleWeddingError(error: unknown, operation: string) {
  if (error instanceof WeddingConflictError) {
    return apiErrorResponse("CONFLICT", error.message, 409);
  }
  if (error instanceof WeddingNotFoundError) {
    return apiErrorResponse("DATA_ACCESS_FAILED", error.message, 404);
  }
  if (error instanceof WeddingImageValidationError) {
    return apiErrorResponse(
      "VALIDATION_ERROR",
      "Select a Cloudinary image uploaded to the Sri Abinayas wedding folder.",
      400,
    );
  }
  if (error instanceof SupabaseQueryError) {
    console.error(`Admin wedding planner ${operation} failed.`, {
      code: error.code,
    });
    if (error.code === "23505") {
      return apiErrorResponse(
        "CONFLICT",
        "A wedding item with the same slug already exists.",
        409,
      );
    }
    return apiErrorResponse(
      "DATA_ACCESS_FAILED",
      `Unable to ${operation} wedding planner content.`,
      500,
    );
  }
  console.error(`Admin wedding planner ${operation} failed unexpectedly.`, {
    errorName: error instanceof Error ? error.name : "UnknownError",
  });
  return apiErrorResponse(
    "INTERNAL_ERROR",
    `Unable to ${operation} wedding planner content.`,
    500,
  );
}
