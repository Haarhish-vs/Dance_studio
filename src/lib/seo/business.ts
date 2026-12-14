import "server-only";

import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { executeSupabaseQuery } from "@/lib/supabase/query";
import { absoluteSiteUrl, SITE_NAME } from "@/lib/seo/metadata";
import type { Database } from "@/types/database.types";

type SiteSettingsRow = Pick<
  Database["public"]["Tables"]["site_settings"]["Row"],
  | "site_name"
  | "address"
  | "email"
  | "phone_number"
  | "logo_url"
  | "facebook_url"
  | "instagram_url"
  | "youtube_url"
>;

const loadBusinessSettings = cache(async (): Promise<SiteSettingsRow | null> => {
  const supabase = createAdminClient();
  return executeSupabaseQuery(
    supabase
      .from("site_settings")
      .select(
        "site_name, address, email, phone_number, logo_url, facebook_url, instagram_url, youtube_url",
      )
      .limit(1)
      .maybeSingle(),
  );
});

export async function getBusinessIdentity() {
  const settings = await loadBusinessSettings();
  return {
    name: settings?.site_name?.trim() || SITE_NAME,
    url: absoluteSiteUrl("/").toString(),
    address: settings?.address?.trim() || null,
    email: settings?.email?.trim() || null,
    telephone: settings?.phone_number?.trim() || null,
    logo: settings?.logo_url?.trim() || absoluteSiteUrl("/images/brand/Dance_logo.jpg").toString(),
    sameAs: [
      settings?.facebook_url,
      settings?.instagram_url,
      settings?.youtube_url,
    ].filter((value): value is string => Boolean(value?.trim())),
  };
}
