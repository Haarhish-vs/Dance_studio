import { NextResponse, type NextRequest } from "next/server";
import { isSameOriginRequest } from "@/lib/auth/origin";
import { apiErrorResponse } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/parse-json";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  executeSupabaseQuery,
  SupabaseQueryError,
} from "@/lib/supabase/query";
import { contactEnquirySchema } from "@/lib/validation/enquiries";

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return apiErrorResponse("FORBIDDEN", "Request rejected.", 403);
  }

  const parsed = await parseJsonBody(request, contactEnquirySchema);

  if (!parsed.success) {
    return parsed.response;
  }

  try {
    const enquiry = await executeSupabaseQuery(
      createAdminClient()
        .from("contact_enquiries")
        .insert({
          customer_name: parsed.data.customer_name,
          email: parsed.data.email || null,
          phone_number: parsed.data.phone_number,
          subject: parsed.data.subject || null,
          message: parsed.data.message,
          status: "new",
        })
        .select("id")
        .single(),
    );

    if (!enquiry) {
      throw new SupabaseQueryError("NO_ROW");
    }

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    if (error instanceof SupabaseQueryError) {
      console.error("Contact enquiry save failed.", { code: error.code });
      return apiErrorResponse(
        "DATA_ACCESS_FAILED",
        "Unable to save your enquiry. Please try again.",
        500,
      );
    }

    throw error;
  }
}