import type { MetadataRoute } from "next";
import { PRODUCTION_SITE_ORIGIN } from "@/lib/seo/metadata";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin/", "/api/"],
    },
    sitemap: new URL("/sitemap.xml", PRODUCTION_SITE_ORIGIN).toString(),
    host: PRODUCTION_SITE_ORIGIN.host,
  };
}
