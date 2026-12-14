import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import {
  cloudinaryFolders,
  type CloudinaryFolderKey,
} from "@/config/cloudinary-folders";
import {
  HOME_SERVICE_CATEGORY_SLUG,
  MANAGED_SERVICE_CATEGORY_PREFIX,
  isManagedServiceCategory,
} from "@/features/services/data";
import { CORE_SERVICE_DEFAULTS } from "@/features/home/data";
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
  serviceCreateSchema,
  serviceDeleteSchema,
  serviceUpdateSchema,
} from "@/lib/validation/services";

type CreateInput = ReturnType<typeof serviceCreateSchema.parse>;
type UpdateInput = ReturnType<typeof serviceUpdateSchema.parse>;
type DeleteInput = ReturnType<typeof serviceDeleteSchema.parse>;
type ImageReference = {
  imageUrl: string | null;
  publicId: string | null;
  folder: CloudinaryFolderKey;
  required?: boolean;
};

class ServiceConflictError extends Error {}
class ServiceNotFoundError extends Error {}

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
  required = false,
) {
  if (required && (!imageUrl || !publicId)) return false;
  if (Boolean(imageUrl) !== Boolean(publicId)) return false;
  if (!imageUrl || !publicId) return true;

  const cloudName = requireServerEnv("CLOUDINARY_CLOUD_NAME");
  return (
    imageUrl.startsWith(
      `https://res.cloudinary.com/${cloudName}/image/upload/`,
    ) && publicId.startsWith(`${cloudinaryFolders[folder]}/`)
  );
}

function categorySlug(name: string) {
  const normalized = name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const suffix = normalized || randomUUID();
  return `${MANAGED_SERVICE_CATEGORY_PREFIX}${suffix}`;
}

async function cleanupImage(
  publicId: string | null,
  folder: CloudinaryFolderKey = "services",
) {
  if (!publicId) return null;

  try {
    await deleteCloudinaryImage(publicId, folder);
    return null;
  } catch (error) {
    console.error("Admin services Cloudinary cleanup failed.", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return "Content was saved, but an old Cloudinary image could not be deleted.";
  }
}

async function cleanupImages(
  images: Array<{ publicId: string | null; folder: CloudinaryFolderKey }>,
) {
  const warnings = await Promise.all(
    images.map(({ publicId, folder }) => cleanupImage(publicId, folder)),
  );
  return warnings.find(Boolean) ?? null;
}

function inputImages(input: CreateInput | UpdateInput): ImageReference[] {
  if (input.kind === "category") {
    return [{
      imageUrl: input.image_url,
      publicId: input.cloudinary_public_id,
      folder: "services" as const,
    }];
  }
  if (input.kind === "service") {
    return [
      {
        imageUrl: input.cover_image_url,
        publicId: input.cloudinary_public_id,
        folder: "services" as const,
      },
      {
        imageUrl: input.about_image_url,
        publicId: input.about_cloudinary_public_id,
        folder: "services" as const,
      },
    ];
  }
  if (input.kind === "image") {
    return [{
      imageUrl: input.image_url,
      publicId: input.cloudinary_public_id,
      folder: "services" as const,
      required: true,
    }];
  }
  if (input.kind === "achievement") {
    return [{
      imageUrl: input.cover_image_url,
      publicId: input.cloudinary_public_id,
      folder: "achievements" as const,
    }];
  }
  if (input.kind === "achievement_image") {
    return [{
      imageUrl: input.image_url,
      publicId: input.cloudinary_public_id,
      folder: "achievements" as const,
      required: true,
    }];
  }
  return [];
}

function hasInvalidImageReference(input: CreateInput | UpdateInput) {
  return inputImages(input).some(
    ({ imageUrl, publicId, folder, required }) =>
      !isValidImageReference(imageUrl, publicId, folder, required),
  );
}

export async function POST(request: NextRequest) {
  const authorizationError = await authorize(request);
  if (authorizationError) return authorizationError;

  const parsed = await parseJsonBody(request, serviceCreateSchema, {
    includeValidationIssues: true,
  });
  if (!parsed.success) return parsed.response;

  if (hasInvalidImageReference(parsed.data)) {
    return apiErrorResponse(
      "VALIDATION_ERROR",
      "Use a matching image uploaded to the correct Sri Abinayas folder.",
      400,
    );
  }

  const supabase = createAdminClient();
  try {
    const result = await createServiceItem(supabase, parsed.data);
    return NextResponse.json({
      ok: true,
      id: result.id,
      slug: result.slug,
      warning: result.warning,
    });
  } catch (error) {
    return handleServiceError(error, "create");
  }
}

export async function PATCH(request: NextRequest) {
  const authorizationError = await authorize(request);
  if (authorizationError) return authorizationError;

  const parsed = await parseJsonBody(request, serviceUpdateSchema, {
    includeValidationIssues: true,
  });
  if (!parsed.success) return parsed.response;

  if (hasInvalidImageReference(parsed.data)) {
    return apiErrorResponse(
      "VALIDATION_ERROR",
      "Use a matching image uploaded to the correct Sri Abinayas folder.",
      400,
    );
  }

  const supabase = createAdminClient();
  try {
    const result = await updateServiceItem(supabase, parsed.data);
    return NextResponse.json({
      ok: true,
      id: result.id,
      warning: result.warning,
    });
  } catch (error) {
    return handleServiceError(error, "update");
  }
}

export async function DELETE(request: NextRequest) {
  const authorizationError = await authorize(request);
  if (authorizationError) return authorizationError;

  const parsed = await parseJsonBody(request, serviceDeleteSchema, {
    includeValidationIssues: true,
  });
  if (!parsed.success) return parsed.response;

  const supabase = createAdminClient();
  try {
    const warning = await deleteServiceItem(supabase, parsed.data);
    return NextResponse.json({ ok: true, warning });
  } catch (error) {
    return handleServiceError(error, "delete");
  }
}

async function findManagedCategory(
  supabase: ReturnType<typeof createAdminClient>,
  id: string,
) {
  const category = await executeSupabaseQuery(
    supabase
      .from("service_categories")
      .select("id, slug, cloudinary_public_id")
      .eq("id", id)
      .maybeSingle(),
  );
  if (!category || !isManagedServiceCategory(category.slug)) {
    throw new ServiceNotFoundError("Service category was not found.");
  }

  return category;
}

async function findManagedService(
  supabase: ReturnType<typeof createAdminClient>,
  id: string,
) {
  const service = await executeSupabaseQuery(
    supabase
      .from("services")
      .select(
        "id, category_id, slug, cloudinary_public_id, about_cloudinary_public_id, is_featured",
      )
      .eq("id", id)
      .maybeSingle(),
  );
  if (!service) throw new ServiceNotFoundError("Service was not found.");

  await findManagedCategory(supabase, service.category_id);
  return service;
}

async function findManagedAchievement(
  supabase: ReturnType<typeof createAdminClient>,
  id: string,
  serviceId?: string,
) {
  const achievement = await executeSupabaseQuery(
    supabase
      .from("achievements")
      .select("id, service_id, cover_image_url, cloudinary_public_id")
      .eq("id", id)
      .maybeSingle(),
  );
  if (
    !achievement ||
    !achievement.service_id ||
    (serviceId && achievement.service_id !== serviceId)
  ) {
    throw new ServiceNotFoundError("Service achievement was not found.");
  }
  await findManagedService(supabase, achievement.service_id);
  return achievement;
}

async function createServiceItem(
  supabase: ReturnType<typeof createAdminClient>,
  input: CreateInput,
) {
  if (input.kind === "category") {
    const slug = categorySlug(input.name);
    const duplicate = await executeSupabaseQuery(
      supabase
        .from("service_categories")
        .select("id")
        .eq("slug", slug)
        .maybeSingle(),
    );
    if (duplicate) {
      throw new ServiceConflictError(
        "A service category with this name already exists.",
      );
    }

    const { kind: _kind, ...values } = input;
    const row = await executeSupabaseQuery(
      supabase
        .from("service_categories")
        .insert({ ...values, slug })
        .select("id, slug")
        .single(),
    );
    if (!row) throw new SupabaseQueryError("NO_ROW");
    return { id: row.id, slug: row.slug, warning: null };
  }

  if (input.kind === "service") {
    await findManagedCategory(supabase, input.category_id);
    const duplicate = await executeSupabaseQuery(
      supabase
        .from("services")
        .select("id")
        .eq("slug", input.slug)
        .maybeSingle(),
    );
    if (duplicate) {
      throw new ServiceConflictError(
        "A service with this URL slug already exists.",
      );
    }

    const { kind: _kind, ...values } = input;
    const row = await executeSupabaseQuery(
      supabase
        .from("services")
        .insert({
          ...values,
          is_featured: false,
        })
        .select("id, slug")
        .single(),
    );
    if (!row) throw new SupabaseQueryError("NO_ROW");
    return { id: row.id, slug: row.slug, warning: null };
  }

  if (input.kind === "achievement") {
    await findManagedService(supabase, input.service_id);
    const { kind: _kind, ...values } = input;
    const row = await executeSupabaseQuery(
      supabase
        .from("achievements")
        .insert(values)
        .select("id")
        .single(),
    );
    if (!row) throw new SupabaseQueryError("NO_ROW");
    return { id: row.id, slug: null, warning: null };
  }

  if (input.kind === "achievement_image") {
    await findManagedAchievement(supabase, input.achievement_id);
    const { kind: _kind, ...values } = input;
    const row = await executeSupabaseQuery(
      supabase
        .from("achievement_images")
        .insert(values)
        .select("id")
        .single(),
    );
    if (!row) throw new SupabaseQueryError("NO_ROW");
    return { id: row.id, slug: null, warning: null };
  }

  await findManagedService(supabase, input.service_id);
  if (input.is_primary) {
    await executeSupabaseQuery(
      supabase
        .from("service_images")
        .update({ is_primary: false })
        .eq("service_id", input.service_id),
    );
  }

  const { kind: _kind, ...values } = input;
  const row = await executeSupabaseQuery(
    supabase
      .from("service_images")
      .insert(values)
      .select("id")
      .single(),
  );
  if (!row) throw new SupabaseQueryError("NO_ROW");
  return { id: row.id, slug: null, warning: null };
}

async function updateServiceItem(
  supabase: ReturnType<typeof createAdminClient>,
  input: UpdateInput,
) {
  if (input.kind === "category") {
    const current = await findManagedCategory(supabase, input.id);
    const row = await executeSupabaseQuery(
      supabase
        .from("service_categories")
        .update({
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
        ? await cleanupImage(current.cloudinary_public_id)
        : null;
    return { id: row.id, warning };
  }

  if (input.kind === "service") {
    const current = await findManagedService(supabase, input.id);
    await findManagedCategory(supabase, input.category_id);

    const isHomepageService = CORE_SERVICE_DEFAULTS.some(
      (service) => service.slug === current.slug,
    );
    if (
      isHomepageService &&
      (input.slug !== current.slug ||
        input.category_id !== current.category_id)
    ) {
      throw new ServiceConflictError(
        "Core homepage service URLs and category assignments cannot be changed here.",
      );
    }

    const duplicateQuery = supabase
      .from("services")
      .select("id")
      .eq("slug", input.slug)
      .neq("id", input.id)
      .maybeSingle();
    const duplicate = await executeSupabaseQuery(
      duplicateQuery,
    );
    if (duplicate) {
      throw new ServiceConflictError(
        "A service with this URL slug already exists.",
      );
    }

    const row = await executeSupabaseQuery(
      supabase
        .from("services")
        .update({
          category_id: input.category_id,
          name: input.name,
          slug: input.slug,
          short_description: input.short_description,
          hero_description: input.hero_description,
          description: input.description,
          learning_details: input.learning_details,
          feature_highlights: input.feature_highlights,
          benefits: input.benefits,
          seo_title: input.seo_title,
          seo_description: input.seo_description,
          cover_image_url: input.cover_image_url,
          cover_image_alt: input.cover_image_alt,
          cloudinary_public_id: input.cloudinary_public_id,
          about_image_url: input.about_image_url,
          about_image_alt: input.about_image_alt,
          about_cloudinary_public_id: input.about_cloudinary_public_id,
          is_published: input.is_published,
          sort_order: input.sort_order,
        })
        .eq("id", input.id)
        .select("id")
        .single(),
    );
    if (!row) throw new SupabaseQueryError("NO_ROW");
    const cleanupList = [];
    if (current.cloudinary_public_id !== input.cloudinary_public_id) {
      cleanupList.push({
        publicId: current.cloudinary_public_id,
        folder: "services" as const,
      });
    }
    if (
      current.about_cloudinary_public_id !==
      input.about_cloudinary_public_id
    ) {
      cleanupList.push({
        publicId: current.about_cloudinary_public_id,
        folder: "services" as const,
      });
    }
    const warning = await cleanupImages(cleanupList);
    return { id: row.id, warning };
  }

  if (input.kind === "achievement") {
    const current = await findManagedAchievement(
      supabase,
      input.id,
      input.service_id,
    );
    const row = await executeSupabaseQuery(
      supabase
        .from("achievements")
        .update({
          title: input.title,
          description: input.description,
          awarding_body: input.awarding_body,
          recipient_name: input.recipient_name,
          achievement_date: input.achievement_date,
          year: input.year,
          cover_image_url: input.cover_image_url,
          cloudinary_public_id: input.cloudinary_public_id,
          is_featured: input.is_featured,
          is_published: input.is_published,
          sort_order: input.sort_order,
        })
        .eq("id", input.id)
        .eq("service_id", input.service_id)
        .select("id")
        .single(),
    );
    if (!row) throw new SupabaseQueryError("NO_ROW");
    const warning =
      current.cloudinary_public_id !== input.cloudinary_public_id
        ? await cleanupImage(current.cloudinary_public_id, "achievements")
        : null;
    return { id: row.id, warning };
  }

  if (input.kind === "achievement_image") {
    const current = await executeSupabaseQuery(
      supabase
        .from("achievement_images")
        .select("id, achievement_id, cloudinary_public_id")
        .eq("id", input.id)
        .eq("achievement_id", input.achievement_id)
        .maybeSingle(),
    );
    if (!current) {
      throw new ServiceNotFoundError("Achievement image was not found.");
    }
    await findManagedAchievement(supabase, current.achievement_id);
    const row = await executeSupabaseQuery(
      supabase
        .from("achievement_images")
        .update({
          image_url: input.image_url,
          cloudinary_public_id: input.cloudinary_public_id,
          alt_text: input.alt_text,
          sort_order: input.sort_order,
        })
        .eq("id", input.id)
        .eq("achievement_id", input.achievement_id)
        .select("id")
        .single(),
    );
    if (!row) throw new SupabaseQueryError("NO_ROW");
    const warning =
      current.cloudinary_public_id !== input.cloudinary_public_id
        ? await cleanupImage(current.cloudinary_public_id, "achievements")
        : null;
    return { id: row.id, warning };
  }

  const current = await executeSupabaseQuery(
    supabase
      .from("service_images")
      .select("id, service_id, cloudinary_public_id")
      .eq("id", input.id)
      .eq("service_id", input.service_id)
      .maybeSingle(),
  );
  if (!current) throw new ServiceNotFoundError("Service image was not found.");
  await findManagedService(supabase, current.service_id);

  if (input.is_primary) {
    await executeSupabaseQuery(
      supabase
        .from("service_images")
        .update({ is_primary: false })
        .eq("service_id", input.service_id)
        .neq("id", input.id),
    );
  }
  const row = await executeSupabaseQuery(
    supabase
      .from("service_images")
      .update({
        image_url: input.image_url,
        cloudinary_public_id: input.cloudinary_public_id,
        alt_text: input.alt_text,
        is_primary: input.is_primary,
        sort_order: input.sort_order,
      })
      .eq("id", input.id)
      .eq("service_id", input.service_id)
      .select("id")
      .single(),
  );
  if (!row) throw new SupabaseQueryError("NO_ROW");
  const warning =
    current.cloudinary_public_id !== input.cloudinary_public_id
      ? await cleanupImage(current.cloudinary_public_id)
      : null;
  return { id: row.id, warning };
}

async function deleteServiceItem(
  supabase: ReturnType<typeof createAdminClient>,
  input: DeleteInput,
) {
  if (input.kind === "category") {
    const current = await findManagedCategory(supabase, input.id);
    if (current.slug === HOME_SERVICE_CATEGORY_SLUG) {
      throw new ServiceConflictError(
        "The homepage service category is shared with the homepage and cannot be deleted.",
      );
    }

    const linkedServices = await executeSupabaseQuery(
      supabase
        .from("services")
        .select("id")
        .eq("category_id", input.id)
        .limit(1),
    );
    if (!linkedServices) throw new SupabaseQueryError("NO_ROWS");
    if (linkedServices.length) {
      throw new ServiceConflictError(
        "Move or delete this category's services before deleting the category.",
      );
    }

    await executeSupabaseQuery(
      supabase
        .from("service_categories")
        .delete()
        .eq("id", input.id)
        .select("id")
        .single(),
    );
    return cleanupImage(current.cloudinary_public_id);
  }

  if (input.kind === "service") {
    const current = await findManagedService(supabase, input.id);
    const linkedImages = await executeSupabaseQuery(
      supabase
        .from("service_images")
        .select("id")
        .eq("service_id", input.id)
        .limit(1),
    );
    if (!linkedImages) throw new SupabaseQueryError("NO_ROWS");
    if (linkedImages.length) {
      throw new ServiceConflictError(
        "Delete this service's gallery images before deleting the service.",
      );
    }

    const linkedAchievements = await executeSupabaseQuery(
      supabase
        .from("achievements")
        .select("id")
        .eq("service_id", input.id)
        .limit(1),
    );
    if (!linkedAchievements) throw new SupabaseQueryError("NO_ROWS");
    if (linkedAchievements.length) {
      throw new ServiceConflictError(
        "Delete this service's achievements and their gallery images before deleting the service.",
      );
    }

    await executeSupabaseQuery(
      supabase
        .from("services")
        .delete()
        .eq("id", input.id)
        .select("id")
        .single(),
    );
    return cleanupImages([
      { publicId: current.cloudinary_public_id, folder: "services" },
      {
        publicId: current.about_cloudinary_public_id,
        folder: "services",
      },
    ]);
  }

  if (input.kind === "achievement") {
    const current = await findManagedAchievement(
      supabase,
      input.id,
      input.service_id,
    );
    const linkedImages = await executeSupabaseQuery(
      supabase
        .from("achievement_images")
        .select("id")
        .eq("achievement_id", input.id)
        .limit(1),
    );
    if (!linkedImages) throw new SupabaseQueryError("NO_ROWS");
    if (linkedImages.length) {
      throw new ServiceConflictError(
        "Delete this achievement's gallery images before deleting the achievement.",
      );
    }

    await executeSupabaseQuery(
      supabase
        .from("achievements")
        .delete()
        .eq("id", input.id)
        .eq("service_id", input.service_id)
        .select("id")
        .single(),
    );
    return cleanupImage(current.cloudinary_public_id, "achievements");
  }

  if (input.kind === "achievement_image") {
    const current = await executeSupabaseQuery(
      supabase
        .from("achievement_images")
        .select("id, achievement_id, cloudinary_public_id")
        .eq("id", input.id)
        .eq("achievement_id", input.achievement_id)
        .maybeSingle(),
    );
    if (!current) {
      throw new ServiceNotFoundError("Achievement image was not found.");
    }
    await findManagedAchievement(supabase, current.achievement_id);
    await executeSupabaseQuery(
      supabase
        .from("achievement_images")
        .delete()
        .eq("id", input.id)
        .eq("achievement_id", input.achievement_id)
        .select("id")
        .single(),
    );
    return cleanupImage(current.cloudinary_public_id, "achievements");
  }

  const current = await executeSupabaseQuery(
    supabase
      .from("service_images")
      .select("id, service_id, cloudinary_public_id")
      .eq("id", input.id)
      .eq("service_id", input.service_id)
      .maybeSingle(),
  );
  if (!current) throw new ServiceNotFoundError("Service image was not found.");
  await findManagedService(supabase, current.service_id);

  await executeSupabaseQuery(
    supabase
      .from("service_images")
      .delete()
      .eq("id", input.id)
      .eq("service_id", input.service_id)
      .select("id")
      .single(),
  );
  return cleanupImage(current.cloudinary_public_id);
}

function handleServiceError(error: unknown, operation: string) {
  if (error instanceof ServiceConflictError) {
    return apiErrorResponse("CONFLICT", error.message, 409);
  }

  if (error instanceof ServiceNotFoundError) {
    return apiErrorResponse("DATA_ACCESS_FAILED", error.message, 404);
  }

  if (error instanceof SupabaseQueryError) {
    console.error(`Admin services ${operation} failed.`, {
      code: error.code,
    });
    return apiErrorResponse(
      "DATA_ACCESS_FAILED",
      `Unable to ${operation} service content.`,
      500,
    );
  }

  throw error;
}
