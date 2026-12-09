import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import {
  cloudinaryFolders,
  type CloudinaryFolderKey,
} from "@/config/cloudinary-folders";
import {
  isCostumeCollectionType,
  type CostumeCollectionType,
} from "@/features/costumes/data";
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
  costumeCreateSchema,
  costumeDeleteSchema,
  costumeUpdateSchema,
} from "@/lib/validation/costumes";

type CreateInput = ReturnType<typeof costumeCreateSchema.parse>;
type UpdateInput = ReturnType<typeof costumeUpdateSchema.parse>;
type DeleteInput = ReturnType<typeof costumeDeleteSchema.parse>;
type CollectionRow =
  import("@/types/database.types").Database["public"]["Tables"]["costume_categories"]["Row"];

class CostumeConflictError extends Error {}
class CostumeNotFoundError extends Error {}
class CostumeImageValidationError extends Error {}

function folderForCollection(
  collectionType: string | null,
): CloudinaryFolderKey | null {
  if (collectionType === "fancy_dress") return "fancyDress";
  if (collectionType === "bharatham_costumes") return "bharatham";
  return null;
}

function isValidImageReference(
  imageUrl: string | null,
  publicId: string | null,
  folder: CloudinaryFolderKey | null,
  required = false,
) {
  if (required && (!imageUrl || !publicId)) return false;
  if (Boolean(imageUrl) !== Boolean(publicId)) return false;
  if (!imageUrl || !publicId) return true;
  if (!folder) return false;

  const cloudName = requireServerEnv("CLOUDINARY_CLOUD_NAME");
  return (
    imageUrl.startsWith(
      `https://res.cloudinary.com/${cloudName}/image/upload/`,
    ) && publicId.startsWith(`${cloudinaryFolders[folder]}/`)
  );
}

function categorySlug(collectionType: CostumeCollectionType, name: string) {
  const prefix =
    collectionType === "fancy_dress" ? "fancy-dress" : "bharatham-costumes";
  const normalized = name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${prefix}-${normalized || randomUUID()}`;
}

async function cleanupImage(
  publicId: string | null,
  folder: CloudinaryFolderKey | null,
) {
  if (!publicId) return null;
  if (!folder) {
    return "Content was saved, but an existing image in an unassigned collection was kept.";
  }

  try {
    await deleteCloudinaryImage(publicId, folder);
    return null;
  } catch (error) {
    console.error("Admin costumes Cloudinary cleanup failed.", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return "Content was saved, but an old Cloudinary image could not be deleted.";
  }
}

async function cleanupImages(
  entries: Array<{ publicId: string | null; folder: CloudinaryFolderKey | null }>,
) {
  const warnings = await Promise.all(
    entries.map(({ publicId, folder }) => cleanupImage(publicId, folder)),
  );
  return warnings.find(Boolean) ?? null;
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

async function findCategory(
  supabase: ReturnType<typeof createAdminClient>,
  id: string,
) {
  const category = await executeSupabaseQuery(
    supabase
      .from("costume_categories")
      .select("id, slug, collection_type, cloudinary_public_id")
      .eq("id", id)
      .maybeSingle(),
  );
  if (!category) throw new CostumeNotFoundError("Costume category was not found.");
  return category as Pick<
    CollectionRow,
    "id" | "slug" | "collection_type" | "cloudinary_public_id"
  >;
}

async function findCostume(
  supabase: ReturnType<typeof createAdminClient>,
  id: string,
) {
  const costume = await executeSupabaseQuery(
    supabase
      .from("costumes")
      .select("id, category_id, slug, cloudinary_public_id")
      .eq("id", id)
      .maybeSingle(),
  );
  if (!costume) throw new CostumeNotFoundError("Costume was not found.");
  const category = await findCategory(supabase, costume.category_id);
  return { ...costume, category };
}

async function requireCategoryImageValid(
  input: CreateInput | UpdateInput,
  category: Pick<CollectionRow, "collection_type">,
) {
  if (
    input.kind === "category" &&
    !isValidImageReference(
      input.image_url,
      input.cloudinary_public_id,
      folderForCollection(category.collection_type),
    )
  ) {
    throw new CostumeImageValidationError();
  }
}

async function createItem(
  supabase: ReturnType<typeof createAdminClient>,
  input: CreateInput,
) {
  if (input.kind === "category") {
    const folder = folderForCollection(input.collection_type);
    if (
      !isValidImageReference(
        input.image_url,
        input.cloudinary_public_id,
        folder,
      )
    ) {
      throw new CostumeImageValidationError();
    }

    const baseSlug = categorySlug(input.collection_type, input.name);
    const duplicate = await executeSupabaseQuery(
      supabase
        .from("costume_categories")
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
        .from("costume_categories")
        .insert({ ...values, slug })
        .select("id, slug")
        .single(),
    );
    if (!row) throw new SupabaseQueryError("NO_ROW");
    return { id: row.id, slug: row.slug, warning: null };
  }

  if (input.kind === "costume") {
    const category = await findCategory(supabase, input.category_id);
    if (
      !isValidImageReference(
        input.cover_image_url,
        input.cloudinary_public_id,
        folderForCollection(category.collection_type),
      )
    ) {
      throw new CostumeImageValidationError();
    }

    const duplicate = await executeSupabaseQuery(
      supabase
        .from("costumes")
        .select("id")
        .eq("slug", input.slug)
        .maybeSingle(),
    );
    if (duplicate) {
      throw new CostumeConflictError("A costume with this URL slug already exists.");
    }

    const { kind: _kind, ...values } = input;
    const row = await executeSupabaseQuery(
      supabase
        .from("costumes")
        .insert(values)
        .select("id, slug")
        .single(),
    );
    if (!row) throw new SupabaseQueryError("NO_ROW");
    return { id: row.id, slug: row.slug, warning: null };
  }

  const costume = await findCostume(supabase, input.costume_id);
  const folder = folderForCollection(costume.category.collection_type);
  if (
    !isValidImageReference(
      input.image_url,
      input.cloudinary_public_id,
      folder,
      true,
    )
  ) {
    throw new CostumeImageValidationError();
  }
  if (input.is_primary) {
    await executeSupabaseQuery(
      supabase
        .from("costume_images")
        .update({ is_primary: false })
        .eq("costume_id", input.costume_id),
    );
  }
  const { kind: _kind, ...values } = input;
  const row = await executeSupabaseQuery(
    supabase.from("costume_images").insert(values).select("id").single(),
  );
  if (!row) throw new SupabaseQueryError("NO_ROW");
  return { id: row.id, slug: null, warning: null };
}

async function updateItem(
  supabase: ReturnType<typeof createAdminClient>,
  input: UpdateInput,
) {
  if (input.kind === "category") {
    const current = await findCategory(supabase, input.id);
    await requireCategoryImageValid(input, input);
    if (
      current.collection_type &&
      current.collection_type !== input.collection_type
    ) {
      const costumes = await executeSupabaseQuery(
        supabase
          .from("costumes")
          .select("id")
          .eq("category_id", input.id)
          .limit(1),
      );
      if (!costumes) throw new SupabaseQueryError("NO_ROWS");
      if (costumes.length) {
        throw new CostumeConflictError(
          "A category with costumes cannot be moved to another collection.",
        );
      }
    }
    const row = await executeSupabaseQuery(
      supabase
        .from("costume_categories")
        .update({
          collection_type: input.collection_type,
          name: input.name,
          description: input.description,
          image_url: input.image_url,
          cloudinary_public_id: input.cloudinary_public_id,
          is_active: input.is_active,
          sort_order: input.sort_order,
        })
        .eq("id", input.id)
        .select("id")
        .single(),
    );
    if (!row) throw new SupabaseQueryError("NO_ROW");
    const warning =
      current.cloudinary_public_id !== input.cloudinary_public_id
        ? await cleanupImage(
            current.cloudinary_public_id,
            folderForCollection(current.collection_type),
          )
        : null;
    return { id: row.id, warning };
  }

  if (input.kind === "costume") {
    const current = await findCostume(supabase, input.id);
    const category = await findCategory(supabase, input.category_id);
    if (
      !isValidImageReference(
        input.cover_image_url,
        input.cloudinary_public_id,
        folderForCollection(category.collection_type),
      )
    ) {
      throw new CostumeImageValidationError();
    }
    const oldFolder = folderForCollection(current.category.collection_type);
    const collectionChanged =
      current.category.collection_type !== category.collection_type;
    if (collectionChanged) {
      const oldImages = await executeSupabaseQuery(
        supabase
          .from("costume_images")
          .select("id")
          .eq("costume_id", input.id)
          .limit(1),
      );
      if (!oldImages) throw new SupabaseQueryError("NO_ROWS");
      if (oldImages.length) {
        throw new CostumeConflictError(
          "Remove the costume's gallery images before moving it to another collection.",
        );
      }
    }

    const duplicate = await executeSupabaseQuery(
      supabase
        .from("costumes")
        .select("id")
        .eq("slug", input.slug)
        .neq("id", input.id)
        .maybeSingle(),
    );
    if (duplicate) {
      throw new CostumeConflictError("A costume with this URL slug already exists.");
    }

    const { kind: _kind, ...values } = input;
    const row = await executeSupabaseQuery(
      supabase
        .from("costumes")
        .update(values)
        .eq("id", input.id)
        .select("id")
        .single(),
    );
    if (!row) throw new SupabaseQueryError("NO_ROW");
    const warning =
      current.cloudinary_public_id !== input.cloudinary_public_id
        ? await cleanupImage(current.cloudinary_public_id, oldFolder)
        : null;
    return { id: row.id, warning };
  }

  if (input.kind === "image") {
    const current = await executeSupabaseQuery(
      supabase
        .from("costume_images")
        .select("id, costume_id, cloudinary_public_id")
        .eq("id", input.id)
        .eq("costume_id", input.costume_id)
        .maybeSingle(),
    );
    if (!current) throw new CostumeNotFoundError("Costume image was not found.");
    const costume = await findCostume(supabase, current.costume_id);
    const folder = folderForCollection(costume.category.collection_type);
    if (
      !isValidImageReference(
        input.image_url,
        input.cloudinary_public_id,
        folder,
        true,
      )
    ) {
      throw new CostumeImageValidationError();
    }
    if (input.is_primary) {
      await executeSupabaseQuery(
        supabase
          .from("costume_images")
          .update({ is_primary: false })
          .eq("costume_id", input.costume_id)
          .neq("id", input.id),
      );
    }
    const { kind: _kind, id: _id, ...values } = input;
    const row = await executeSupabaseQuery(
      supabase
        .from("costume_images")
        .update(values)
        .eq("id", input.id)
        .eq("costume_id", input.costume_id)
        .select("id")
        .single(),
    );
    if (!row) throw new SupabaseQueryError("NO_ROW");
    const warning =
      current.cloudinary_public_id !== input.cloudinary_public_id
        ? await cleanupImage(current.cloudinary_public_id, folder)
        : null;
    return { id: row.id, warning };
  }

  const row = await executeSupabaseQuery(
    supabase
      .from("costume_enquiries")
      .update({
        status: input.status,
        admin_notes: input.admin_notes,
      })
      .eq("id", input.id)
      .select("id")
      .single(),
  );
  if (!row) throw new SupabaseQueryError("NO_ROW");
  return { id: row.id, warning: null };
}

async function deleteItem(
  supabase: ReturnType<typeof createAdminClient>,
  input: DeleteInput,
) {
  if (input.kind === "category") {
    const category = await findCategory(supabase, input.id);
    const costumes = await executeSupabaseQuery(
      supabase
        .from("costumes")
        .select("id")
        .eq("category_id", input.id)
        .limit(1),
    );
    if (!costumes) throw new SupabaseQueryError("NO_ROWS");
    if (costumes.length) {
      throw new CostumeConflictError(
        "Move or delete this category's costumes before deleting it.",
      );
    }
    await executeSupabaseQuery(
      supabase
        .from("costume_categories")
        .delete()
        .eq("id", input.id)
        .select("id")
        .single(),
    );
    return cleanupImage(
      category.cloudinary_public_id,
      folderForCollection(category.collection_type),
    );
  }

  if (input.kind === "costume") {
    const costume = await findCostume(supabase, input.id);
    const images = await executeSupabaseQuery(
      supabase
        .from("costume_images")
        .select("id")
        .eq("costume_id", input.id)
        .limit(1),
    );
    if (!images) throw new SupabaseQueryError("NO_ROWS");
    if (images.length) {
      throw new CostumeConflictError(
        "Delete this costume's gallery images before deleting it.",
      );
    }
    const enquiries = await executeSupabaseQuery(
      supabase
        .from("costume_enquiries")
        .select("id")
        .eq("costume_id", input.id)
        .limit(1),
    );
    if (!enquiries) throw new SupabaseQueryError("NO_ROWS");
    if (enquiries.length) {
      throw new CostumeConflictError(
        "This costume has booking enquiries. Preserve its history by keeping the record.",
      );
    }
    await executeSupabaseQuery(
      supabase
        .from("costumes")
        .delete()
        .eq("id", input.id)
        .select("id")
        .single(),
    );
    return cleanupImage(
      costume.cloudinary_public_id,
      folderForCollection(costume.category.collection_type),
    );
  }

  if (input.kind === "image") {
    const current = await executeSupabaseQuery(
      supabase
        .from("costume_images")
        .select("id, costume_id, cloudinary_public_id")
        .eq("id", input.id)
        .eq("costume_id", input.costume_id)
        .maybeSingle(),
    );
    if (!current) throw new CostumeNotFoundError("Costume image was not found.");
    const costume = await findCostume(supabase, current.costume_id);
    await executeSupabaseQuery(
      supabase
        .from("costume_images")
        .delete()
        .eq("id", input.id)
        .eq("costume_id", input.costume_id)
        .select("id")
        .single(),
    );
    return cleanupImage(
      current.cloudinary_public_id,
      folderForCollection(costume.category.collection_type),
    );
  }

  await executeSupabaseQuery(
    supabase
      .from("costume_enquiries")
      .delete()
      .eq("id", input.id)
      .select("id")
      .single(),
  );
  return null;
}

export async function POST(request: NextRequest) {
  const authorizationError = await authorize(request);
  if (authorizationError) return authorizationError;
  const parsed = await parseJsonBody(request, costumeCreateSchema, {
    includeValidationIssues: true,
  });
  if (!parsed.success) return parsed.response;

  try {
    const result = await createItem(createAdminClient(), parsed.data);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return handleCostumeError(error, "create");
  }
}

export async function PATCH(request: NextRequest) {
  const authorizationError = await authorize(request);
  if (authorizationError) return authorizationError;
  const parsed = await parseJsonBody(request, costumeUpdateSchema, {
    includeValidationIssues: true,
  });
  if (!parsed.success) return parsed.response;

  try {
    const result = await updateItem(createAdminClient(), parsed.data);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return handleCostumeError(error, "update");
  }
}

export async function DELETE(request: NextRequest) {
  const authorizationError = await authorize(request);
  if (authorizationError) return authorizationError;
  const parsed = await parseJsonBody(request, costumeDeleteSchema, {
    includeValidationIssues: true,
  });
  if (!parsed.success) return parsed.response;

  try {
    const warning = await deleteItem(createAdminClient(), parsed.data);
    return NextResponse.json({ ok: true, warning });
  } catch (error) {
    return handleCostumeError(error, "delete");
  }
}

function handleCostumeError(error: unknown, operation: string) {
  if (error instanceof CostumeConflictError) {
    return apiErrorResponse("CONFLICT", error.message, 409);
  }
  if (error instanceof CostumeNotFoundError) {
    return apiErrorResponse("DATA_ACCESS_FAILED", error.message, 404);
  }
  if (error instanceof CostumeImageValidationError) {
    return apiErrorResponse(
      "VALIDATION_ERROR",
      "Choose an image uploaded to the matching Sri Abinayas Cloudinary folder.",
      400,
    );
  }
  if (error instanceof SupabaseQueryError) {
    console.error(`Admin costumes ${operation} failed.`, {
      code: error.code,
    });
    return apiErrorResponse(
      "DATA_ACCESS_FAILED",
      `Unable to ${operation} costume content.`,
      500,
    );
  }
  throw error;
}
