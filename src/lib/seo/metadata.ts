import type { Metadata } from "next";

export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME?.trim() || "Sri Abinayas";
export const PRODUCTION_SITE_ORIGIN = new URL("https://sri-abinayas.vercel.app");
const fallbackSiteUrl = new URL("https://abinayas.vercel.app");
const configuredSiteUrl = new URL(
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || fallbackSiteUrl.toString(),
);
const useFallbackInProduction =
  process.env.NODE_ENV === "production" &&
  ["localhost", "127.0.0.1", "::1"].includes(configuredSiteUrl.hostname);
export const SITE_ORIGIN = new URL(configuredSiteUrl.origin);
if (useFallbackInProduction) {
  SITE_ORIGIN.hostname = fallbackSiteUrl.hostname;
  SITE_ORIGIN.protocol = fallbackSiteUrl.protocol;
  SITE_ORIGIN.port = fallbackSiteUrl.port;
}
export const DEFAULT_SOCIAL_IMAGE = "/images/brand/Dance_logo.jpg";

export function absoluteSiteUrl(path: string) {
  return new URL(path, SITE_ORIGIN);
}

function fullTitle(title: string) {
  const normalizedTitle = title.trim();
  return normalizedTitle.toLowerCase().includes(SITE_NAME.toLowerCase())
    ? normalizedTitle
    : `${normalizedTitle} | ${SITE_NAME}`;
}

export function createPageMetadata({
  title,
  description,
  path,
  image,
  imageAlt,
}: {
  title: string;
  description: string;
  path: string;
  image?: string | null;
  imageAlt?: string | null;
}): Metadata {
  const pageTitle = fullTitle(title);
  const pageUrl = absoluteSiteUrl(path);
  const imageUrl = absoluteSiteUrl(image || DEFAULT_SOCIAL_IMAGE);
  const socialImageAlt = imageAlt?.trim() || pageTitle;

  return {
    title: pageTitle,
    description,
    alternates: { canonical: pageUrl },
    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: SITE_NAME,
      title: pageTitle,
      description,
      url: pageUrl,
      images: [{ url: imageUrl, alt: socialImageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: pageTitle,
      description,
      images: [{ url: imageUrl, alt: socialImageAlt }],
    },
  };
}
