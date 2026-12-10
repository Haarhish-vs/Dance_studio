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
  enquiryUpdateSchema,
  enquiryDeleteSchema,
} from "@/lib/validation/enquiries";

class EnquiryNotFoundError extends Error {}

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

async function findEnquiry(
  supabase: ReturnType<typeof createAdminClient>,
  id: string,
) {
  const enquiry = await executeSupabaseQuery(
    supabase
      .from("contact_enquiries")
      .select(
        "id, customer_name, email, phone_number, subject, message, status, admin_notes, created_at, updated_at",
      )
      .eq("id", id)
      .maybeSingle(),
  );
  if (!enquiry) throw new EnquiryNotFoundError("Enquiry was not found.");
  return enquiry;
}

export async function GET(request: NextRequest) {
  const authorizationError = await authorize(request, false);
  if (authorizationError) return authorizationError;

  const supabase = createAdminClient();
  try {
    const { data, error } = await supabase
      .from("contact_enquiries")
      .select(
        "id, customer_name, email, phone_number, subject, message, status, admin_notes, created_at, updated_at",
      )
      .order("created_at", { ascending: false });

    if (error) throw new SupabaseQueryError(error.code);

    return NextResponse.json({ enquiries: data ?? [] });
  } catch (error) {
    if (error instanceof SupabaseQueryError) {
      console.error("Admin enquiries fetch failed.", { code: error.code });
      return apiErrorResponse(
        "DATA_ACCESS_FAILED",
        "Unable to load enquiries.",
        500,
      );
    }
    throw error;
  }
}

export async function PATCH(request: NextRequest) {
  const authorizationError = await authorize(request);
  if (authorizationError) return authorizationError;

  const parsed = await parseJsonBody(request, enquiryUpdateSchema);
  if (!parsed.success) return parsed.response;

  const supabase = createAdminClient();
  try {
    await findEnquiry(supabase, parsed.data.id);

    const { data, error } = await supabase
      .from("contact_enquiries")
      .update({
        status: parsed.data.status,
        admin_notes: parsed.data.admin_notes ?? null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", parsed.data.id)
      .select("id")
      .single();

    if (error || !data) throw new SupabaseQueryError(error?.code ?? "NO_ROW");

    return NextResponse.json({ ok: true, id: data.id });
  } catch (error) {
    if (error instanceof EnquiryNotFoundError) {
      return apiErrorResponse("DATA_ACCESS_FAILED", error.message, 404);
    }
    if (error instanceof SupabaseQueryError) {
      console.error("Admin enquiry update failed.", { code: error.code });
      return apiErrorResponse(
        "DATA_ACCESS_FAILED",
        "Unable to update enquiry.",
        500,
      );
    }
    throw error;
  }
}

export async function DELETE(request: NextRequest) {
  const authorizationError = await authorize(request);
  if (authorizationError) return authorizationError;

  const parsed = await parseJsonBody(request, enquiryDeleteSchema);
  if (!parsed.success) return parsed.response;

  const supabase = createAdminClient();
  try {
    await findEnquiry(supabase, parsed.data.id);

    const { error } = await supabase
      .from("contact_enquiries")
      .delete()
      .eq("id", parsed.data.id);

    if (error) throw new SupabaseQueryError(error.code);

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof EnquiryNotFoundError) {
      return apiErrorResponse("DATA_ACCESS_FAILED", error.message, 404);
    }
    if (error instanceof SupabaseQueryError) {
      console.error("Admin enquiry delete failed.", { code: error.code });
      return apiErrorResponse(
        "DATA_ACCESS_FAILED",
        "Unable to delete enquiry.",
        500,
      );
    }
    throw error;
  }
}