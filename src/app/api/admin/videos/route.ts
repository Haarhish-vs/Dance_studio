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
  videoCreateSchema,
  videoDeleteSchema,
  videoUpdateSchema,
} from "@/lib/validation/videos";
import { extractYouTubeVideoId } from "@/features/videos/youtube";

type CreateInput = ReturnType<typeof videoCreateSchema.parse>;
type UpdateInput = ReturnType<typeof videoUpdateSchema.parse>;
type DeleteInput = ReturnType<typeof videoDeleteSchema.parse>;
type AdminClient = ReturnType<typeof createAdminClient>;

class VideoNotFoundError extends Error {}
class VideoThumbnailValidationError extends Error {}
class VideoYouTubeUrlError extends Error {}

function requireRow<T>(row: T | null, message: string): T {
  if (row === null) throw new VideoNotFoundError(message);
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
  return `video-${normalized || "category"}-${randomUUID().slice(0, 8)}`;
}

function isValidVideoThumbnail(imageUrl: string, publicId: string) {
  const cloudName = requireServerEnv("CLOUDINARY_CLOUD_NAME");
  return (
    imageUrl.startsWith(
      `https://res.cloudinary.com/${cloudName}/image/upload/`,
    ) && publicId.startsWith(`${cloudinaryFolders.videos}/`)
  );
}

async function findCategory(supabase: AdminClient, id: string) {
  const row = await executeSupabaseQuery(
    supabase
      .from("video_categories")
      .select("id, name, slug")
      .eq("id", id)
      .maybeSingle(),
  );
  return requireRow(row, "Video category was not found.");
}

async function cleanupThumbnailIfUnused(
  supabase: AdminClient,
  publicId: string | null,
) {
  if (!publicId) return null;
  const references = await executeSupabaseQuery(
    supabase
      .from("videos")
      .select("id")
      .eq("thumbnail_cloudinary_public_id", publicId)
      .limit(1),
  );
  if ((references?.length ?? 0) > 0) return null;

  try {
    await deleteCloudinaryImage(publicId, "videos");
    return null;
  } catch (error) {
    console.error("Video thumbnail cleanup failed.", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return "Content was saved, but an old Cloudinary thumbnail could not be deleted.";
  }
}

async function createItem(supabase: AdminClient, input: CreateInput) {
  if (input.kind === "category") {
    const { kind: _kind, ...values } = input;
    const row = await executeSupabaseQuery(
      supabase
        .from("video_categories")
        .insert({
          ...values,
          slug: categorySlug(values.name),
          updated_at: new Date().toISOString(),
        })
        .select("id, slug")
        .single(),
    );
    const saved = requireRow(row, "Video category could not be created.");
    return { id: saved.id, slug: saved.slug, warning: null };
  }

  await findCategory(supabase, input.category_id);
  if (!isValidVideoThumbnail(input.thumbnail_url, input.thumbnail_cloudinary_public_id)) {
    throw new VideoThumbnailValidationError();
  }
  const youtubeVideoId = extractYouTubeVideoId(input.youtube_url);
  if (!youtubeVideoId) {
    throw new VideoYouTubeUrlError();
  }
  const { kind: _kind, ...values } = input;
  const row = await executeSupabaseQuery(
    supabase
      .from("videos")
      .insert({ ...values, youtube_video_id: youtubeVideoId })
      .select("id")
      .single(),
  );
  const saved = requireRow(row, "Video could not be created.");
  return { id: saved.id, warning: null };
}

async function updateItem(supabase: AdminClient, input: UpdateInput) {
  if (input.kind === "category") {
    const current = await findCategory(supabase, input.id);
    const { kind: _kind, id, ...values } = input;
    const row = await executeSupabaseQuery(
      supabase
        .from("video_categories")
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
    const saved = requireRow(row, "Video category was not found.");
    return { id: saved.id, warning: null };
  }

  if (input.category_id) await findCategory(supabase, input.category_id);
  const current = await executeSupabaseQuery(
    supabase
      .from("videos")
      .select("id, thumbnail_cloudinary_public_id")
      .eq("id", input.id)
      .maybeSingle(),
  );
  const existing = requireRow(current, "Video was not found.");
  if (!isValidVideoThumbnail(input.thumbnail_url, input.thumbnail_cloudinary_public_id)) {
    throw new VideoThumbnailValidationError();
  }
  const youtubeVideoId = extractYouTubeVideoId(input.youtube_url);
  if (!youtubeVideoId) {
    throw new VideoYouTubeUrlError();
  }
  const { kind: _kind, id, ...values } = input;
  const row = await executeSupabaseQuery(
    supabase
      .from("videos")
      .update({
        ...values,
        youtube_video_id: youtubeVideoId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("id")
      .maybeSingle(),
  );
  const saved = requireRow(row, "Video was not found.");
  const warning =
    existing.thumbnail_cloudinary_public_id !==
    input.thumbnail_cloudinary_public_id
      ? await cleanupThumbnailIfUnused(
          supabase,
          existing.thumbnail_cloudinary_public_id,
        )
      : null;
  return { id: saved.id, warning };
}

async function deleteItem(supabase: AdminClient, input: DeleteInput) {
  if (input.kind === "category") {
    await findCategory(supabase, input.id);
    await executeSupabaseQuery(
      supabase
        .from("videos")
        .update({ category_id: null, updated_at: new Date().toISOString() })
        .eq("category_id", input.id),
    );
    const deleted = await executeSupabaseQuery(
      supabase
        .from("video_categories")
        .delete()
        .eq("id", input.id)
        .select("id")
        .maybeSingle(),
    );
    requireRow(deleted, "Video category was not found.");
    return null;
  }

  const deleted = await executeSupabaseQuery(
    supabase
      .from("videos")
      .delete()
      .eq("id", input.id)
      .select("id, thumbnail_cloudinary_public_id")
      .maybeSingle(),
  );
  const video = requireRow(deleted, "Video was not found.");
  return cleanupThumbnailIfUnused(
    supabase,
    video.thumbnail_cloudinary_public_id,
  );
}

function handleVideoError(error: unknown, operation: string) {
  if (error instanceof VideoNotFoundError) {
    return apiErrorResponse("DATA_ACCESS_FAILED", error.message, 404);
  }
  if (error instanceof VideoThumbnailValidationError) {
    return apiErrorResponse(
      "VALIDATION_ERROR",
      "Select a Cloudinary thumbnail uploaded to the Sri Abinayas videos folder.",
      400,
    );
  }
  if (error instanceof VideoYouTubeUrlError) {
    return apiErrorResponse(
      "VALIDATION_ERROR",
      "Enter a supported YouTube video URL.",
      400,
    );
  }
  if (error instanceof SupabaseQueryError) {
    console.error(`Admin videos ${operation} failed.`, {
      code: error.code,
    });
    if (error.code === "23505") {
      return apiErrorResponse(
        "CONFLICT",
        "A video category with this name could not be saved.",
        409,
      );
    }
    return apiErrorResponse(
      "DATA_ACCESS_FAILED",
      `Unable to ${operation} video content.`,
      500,
    );
  }
  console.error(`Admin videos ${operation} failed unexpectedly.`, {
    errorName: error instanceof Error ? error.name : "UnknownError",
  });
  return apiErrorResponse(
    "INTERNAL_ERROR",
    `Unable to ${operation} video content.`,
    500,
  );
}

export async function POST(request: NextRequest) {
  const authorizationError = await authorize(request);
  if (authorizationError) return authorizationError;
  const parsed = await parseJsonBody(request, videoCreateSchema, {
    includeValidationIssues: true,
  });
  if (!parsed.success) return parsed.response;

  try {
    const result = await createItem(createAdminClient(), parsed.data);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return handleVideoError(error, "create");
  }
}

export async function PATCH(request: NextRequest) {
  const authorizationError = await authorize(request);
  if (authorizationError) return authorizationError;
  const parsed = await parseJsonBody(request, videoUpdateSchema, {
    includeValidationIssues: true,
  });
  if (!parsed.success) return parsed.response;

  try {
    const result = await updateItem(createAdminClient(), parsed.data);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return handleVideoError(error, "update");
  }
}

export async function DELETE(request: NextRequest) {
  const authorizationError = await authorize(request);
  if (authorizationError) return authorizationError;
  const parsed = await parseJsonBody(request, videoDeleteSchema, {
    includeValidationIssues: true,
  });
  if (!parsed.success) return parsed.response;

  try {
    const warning = await deleteItem(createAdminClient(), parsed.data);
    return NextResponse.json({ ok: true, warning });
  } catch (error) {
    return handleVideoError(error, "delete");
  }
}
