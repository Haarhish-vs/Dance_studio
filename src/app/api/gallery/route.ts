import { NextResponse, type NextRequest } from "next/server";
import { apiErrorResponse } from "@/lib/api/response";
import { SupabaseQueryError } from "@/lib/supabase/query";
import { getGalleryData } from "@/features/gallery/data";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const page = Number(params.get("page") ?? "1");
  const pageSize = Number(params.get("pageSize") ?? "20");
  const categoryId = params.get("categoryId") ?? undefined;
  const search = (params.get("search") ?? "").trim();

  if (
    !Number.isInteger(page) ||
    page < 1 ||
    ![10, 20, 50].includes(pageSize) ||
    (categoryId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(categoryId)) ||
    search.length > 100
  ) {
    return apiErrorResponse("VALIDATION_ERROR", "Invalid gallery page request.", 400);
  }

  try {
    const data = await getGalleryData(false, {
      page,
      pageSize: pageSize as 10 | 20 | 50,
      ...(categoryId ? { categoryId } : {}),
      ...(search ? { search } : {}),
    });
    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof SupabaseQueryError) {
      console.error("Public gallery query failed.", { code: error.code });
      return apiErrorResponse(
        "DATA_ACCESS_FAILED",
        "Unable to load gallery photographs.",
        500,
      );
    }
    throw error;
  }
}
