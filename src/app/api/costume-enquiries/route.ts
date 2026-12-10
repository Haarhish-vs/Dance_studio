import { NextResponse, type NextRequest } from "next/server";
import { isCostumeCollectionType } from "@/features/costumes/data";
import { calculateRentalDays } from "@/features/costumes/data";
import { isSameOriginRequest } from "@/lib/auth/origin";
import { apiErrorResponse } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/parse-json";
import { requireServerEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  executeSupabaseQuery,
  SupabaseQueryError,
} from "@/lib/supabase/query";
import { costumeEnquirySchema } from "@/lib/validation/costumes";
import {
  createWhatsAppUrl,
  normalizeWhatsAppNumber,
} from "@/lib/whatsapp/message";

class CostumeUnavailableError extends Error {}
class WhatsAppConfigurationError extends Error {}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return apiErrorResponse("FORBIDDEN", "Request rejected.", 403);
  }

  const parsed = await parseJsonBody(request, costumeEnquirySchema);
  if (!parsed.success) return parsed.response;

  const supabase = createAdminClient();
  try {
    const costume = await executeSupabaseQuery(
      supabase
        .from("costumes")
        .select(
          "id, name, category_id, availability_status, is_published",
        )
        .eq("id", parsed.data.costume_id)
        .maybeSingle(),
    );
    if (!costume || costume.is_published !== true) {
      throw new CostumeUnavailableError("This costume is no longer available.");
    }

    const category = await executeSupabaseQuery(
      supabase
        .from("costume_categories")
        .select("id, name, collection_type, is_active")
        .eq("id", costume.category_id)
        .maybeSingle(),
    );
    if (
      !category ||
      category.is_active !== true ||
      !isCostumeCollectionType(category.collection_type) ||
      costume.availability_status !== "available"
    ) {
      throw new CostumeUnavailableError("This costume is currently unavailable.");
    }

    const whatsappNumber = normalizeWhatsAppNumber(
      requireServerEnv("NEXT_PUBLIC_WHATSAPP_NUMBER"),
    );
    if (!whatsappNumber) {
      throw new WhatsAppConfigurationError();
    }

    const rentalDays = calculateRentalDays(
      parsed.data.rental_start_date,
      parsed.data.rental_end_date,
    );
    const message = [
      "Costume Rental Booking Enquiry",
      `Costume: ${costume.name}`,
      `Category: ${category.name}`,
      `Customer name: ${parsed.data.customer_name}`,
      `Age: ${parsed.data.age}`,
      `Gender: ${parsed.data.gender}`,
      `Rental start date: ${parsed.data.rental_start_date}`,
      `Rental end date: ${parsed.data.rental_end_date}`,
      `Rental days: ${rentalDays}`,
      `Customer phone: ${parsed.data.phone_number}`,
    ].join("\n");
    const whatsappUrl = createWhatsAppUrl(whatsappNumber, message);
    if (!whatsappUrl) throw new WhatsAppConfigurationError();

    const enquiry = await executeSupabaseQuery(
      supabase
        .from("costume_enquiries")
        .insert({
          costume_id: costume.id,
          customer_name: parsed.data.customer_name,
          age: parsed.data.age,
          gender: parsed.data.gender,
          phone_number: parsed.data.phone_number,
          rental_start_date: parsed.data.rental_start_date,
          rental_end_date: parsed.data.rental_end_date,
          status: "new",
        })
        .select("id")
        .single(),
    );
    if (!enquiry) throw new SupabaseQueryError("NO_ROW");

    return NextResponse.json({ ok: true, whatsappUrl });
  } catch (error) {
    if (error instanceof CostumeUnavailableError) {
      return apiErrorResponse("CONFLICT", error.message, 409);
    }
    if (error instanceof WhatsAppConfigurationError) {
      console.error("Costume booking WhatsApp destination is invalid.");
      return apiErrorResponse(
        "INTERNAL_ERROR",
        "WhatsApp booking is temporarily unavailable.",
        500,
      );
    }
    if (error instanceof SupabaseQueryError) {
      console.error("Costume booking enquiry save failed.", {
        code: error.code,
      });
      return apiErrorResponse(
        "DATA_ACCESS_FAILED",
        "Unable to save the booking enquiry. Please try again.",
        500,
      );
    }
    throw error;
  }
}
