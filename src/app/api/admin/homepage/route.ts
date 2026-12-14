import { NextResponse, type NextRequest } from "next/server";
import { isSameOriginRequest } from "@/lib/auth/origin";
import { getAdminSession } from "@/lib/auth/session";
import { apiErrorResponse } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/parse-json";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  executeSupabaseQuery,
  SupabaseQueryError,
} from "@/lib/supabase/query";
import {
  homepageAdminSchema,
  homepageDeleteRequestSchema,
} from "@/lib/validation/homepage";

export async function PATCH(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return apiErrorResponse("FORBIDDEN", "Request rejected.", 403);
  }

  if (!(await getAdminSession())) {
    return apiErrorResponse("UNAUTHORIZED", "Unauthorized.", 401);
  }

  const parsed = await parseJsonBody(request, homepageAdminSchema, {
    includeValidationIssues: true,
  });

  if (!parsed.success) {
    return parsed.response;
  }

  const supabase = createAdminClient();

  try {
    const saved = await saveHomepageItem(supabase, parsed.data);
    return NextResponse.json({ ok: true, id: saved });
  } catch (error) {
    if (error instanceof SupabaseQueryError) {
      console.error("Admin homepage update failed.", { code: error.code });
      return apiErrorResponse(
        "DATA_ACCESS_FAILED",
        "Unable to save homepage content.",
        500,
      );
    }

    throw error;
  }
}

export async function DELETE(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return apiErrorResponse("FORBIDDEN", "Request rejected.", 403);
  }

  if (!(await getAdminSession())) {
    return apiErrorResponse("UNAUTHORIZED", "Unauthorized.", 401);
  }

  const parsed = await parseJsonBody(request, homepageDeleteRequestSchema, {
    includeValidationIssues: true,
  });

  if (!parsed.success) {
    return parsed.response;
  }

  const supabase = createAdminClient();

  try {
    await deleteHomepageItem(supabase, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof HomepageConflictError) {
      return apiErrorResponse("CONFLICT", error.message, 409);
    }

    if (error instanceof SupabaseQueryError) {
      console.error("Admin homepage delete failed.", { code: error.code });
      return apiErrorResponse(
        "DATA_ACCESS_FAILED",
        "Unable to delete homepage content.",
        500,
      );
    }

    throw error;
  }
}

async function saveHomepageItem(
  supabase: ReturnType<typeof createAdminClient>,
  input: ReturnType<typeof homepageAdminSchema.parse>,
) {
  if (input.kind === "hero") {
    const values = {
      title: input.title,
      subtitle: input.subtitle || null,
      description: input.description || null,
      seo_title: input.seo_title || null,
      seo_description: input.seo_description || null,
      image_alt_text: input.image_alt_text || null,
      button_text: input.button_text,
      button_link: input.button_link,
      image_url: input.image_url,
      cloudinary_public_id: input.cloudinary_public_id,
      is_active: input.is_active,
      sort_order: 0,
    };
    const result = input.id
      ? await executeSupabaseQuery(
          supabase
            .from("homepage_banners")
            .update(values)
            .eq("id", input.id)
            .select("id")
            .single(),
        )
      : await executeSupabaseQuery(
          supabase.from("homepage_banners").insert(values).select("id").single(),
        );

    return requireSavedId(result);
  }

  if (input.kind === "about") {
    const values = {
      section_key: "about",
      title: input.title,
      subtitle: input.subtitle || null,
      description: input.description,
      seo_title: input.seo_title || null,
      seo_description: input.seo_description || null,
      image_alt_text: input.image_alt_text || null,
      image_url: input.image_url,
      cloudinary_public_id: input.cloudinary_public_id,
      is_visible: input.is_visible,
      sort_order: 0,
    };
    const result = input.id
      ? await executeSupabaseQuery(
          supabase
            .from("homepage_sections")
            .update(values)
            .eq("id", input.id)
            .eq("section_key", "about")
            .select("id")
            .single(),
        )
      : await executeSupabaseQuery(
          supabase
            .from("homepage_sections")
            .insert(values)
            .select("id")
            .single(),
        );

    return requireSavedId(result);
  }

  if (input.kind === "leader") {
    const values = {
      full_name: input.full_name,
      designation: input.designation,
      image_url: input.image_url,
      cloudinary_public_id: input.cloudinary_public_id,
      is_active: input.is_active,
      sort_order: input.sort_order,
    };
    const result = input.id
      ? await executeSupabaseQuery(
          supabase
            .from("leadership_profiles")
            .update(values)
            .eq("id", input.id)
            .in("designation", ["Director", "Managing Director"])
            .select("id")
            .single(),
        )
      : await executeSupabaseQuery(
          supabase
            .from("leadership_profiles")
            .insert(values)
            .select("id")
            .single(),
        );

    return requireSavedId(result);
  }

  const category = await executeSupabaseQuery(
    supabase
      .from("service_categories")
      .select("id")
      .eq("slug", "homepage")
      .maybeSingle(),
  );
  const categoryId = category?.id
    ? category.id
    : requireSavedId(
        await executeSupabaseQuery(
        supabase
          .from("service_categories")
          .insert({
            name: "Homepage",
            slug: "homepage",
            description: "Core services shown on the homepage.",
            is_active: true,
            sort_order: 0,
          })
          .select("id")
          .single(),
        ),
      );

  const values = {
    category_id: categoryId,
    name: input.name,
    slug: input.slug,
    short_description: input.short_description || null,
    cover_image_url: input.cover_image_url,
    cover_image_alt: input.cover_image_alt || null,
    cloudinary_public_id: input.cloudinary_public_id,
    is_featured: true,
    is_published: input.is_published,
    sort_order: input.sort_order,
  };
  const existing = input.id
    ? { id: input.id }
    : await executeSupabaseQuery(
        supabase
          .from("services")
          .select("id")
          .eq("slug", input.slug)
          .eq("category_id", categoryId)
          .maybeSingle(),
      );
  const result = existing?.id
    ? await executeSupabaseQuery(
        supabase
          .from("services")
          .update(values)
          .eq("id", existing.id)
          .eq("category_id", categoryId)
          .eq("slug", input.slug)
          .select("id")
          .single(),
      )
    : await executeSupabaseQuery(
        supabase.from("services").insert(values).select("id").single(),
      );

  return requireSavedId(result);
}

async function deleteHomepageItem(
  supabase: ReturnType<typeof createAdminClient>,
  input: ReturnType<typeof homepageDeleteRequestSchema.parse>,
) {
  if (input.kind === "hero") {
    const result = await executeSupabaseQuery(
      supabase
        .from("homepage_banners")
        .delete()
        .eq("id", input.id)
        .select("id")
        .single(),
    );
    requireSavedId(result);
    return;
  }

  if (input.kind === "about") {
    const result = await executeSupabaseQuery(
      supabase
        .from("homepage_sections")
        .delete()
        .eq("id", input.id)
        .eq("section_key", "about")
        .select("id")
        .single(),
    );
    requireSavedId(result);
    return;
  }

  if (input.kind === "leader") {
    const result = await executeSupabaseQuery(
      supabase
        .from("leadership_profiles")
        .delete()
        .eq("id", input.id)
        .in("designation", ["Director", "Managing Director"])
        .select("id")
        .single(),
    );
    requireSavedId(result);
    return;
  }

  const category = await executeSupabaseQuery(
    supabase
      .from("service_categories")
      .select("id")
      .eq("slug", "homepage")
      .maybeSingle(),
  );
  if (!category) {
    throw new SupabaseQueryError("NO_ROW");
  }

  const linkedImages = await executeSupabaseQuery(
    supabase
      .from("service_images")
      .select("id")
      .eq("service_id", input.id)
      .limit(1),
  );
  if (!linkedImages) {
    throw new SupabaseQueryError("NO_ROWS");
  }
  if (linkedImages.length > 0) {
    throw new HomepageConflictError(
      "This service has linked images. Unpublish it instead of deleting it.",
    );
  }

  const result = await executeSupabaseQuery(
    supabase
      .from("services")
      .delete()
      .eq("id", input.id)
      .eq("category_id", category.id)
      .eq("slug", input.slug)
      .select("id")
      .single(),
  );
  requireSavedId(result);
}

class HomepageConflictError extends Error {}

function requireSavedId(record: { id: string } | null): string {
  if (!record?.id) {
    throw new SupabaseQueryError("NO_ROW");
  }

  return record.id;
}
