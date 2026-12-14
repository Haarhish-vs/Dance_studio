import { Inter, Playfair_Display } from "next/font/google";
import type { Metadata } from "next";
import InteractionLoadingIndicator from "@/components/shared/InteractionLoadingIndicator";
import {
  absoluteSiteUrl,
  DEFAULT_SOCIAL_IMAGE,
  SITE_NAME,
  SITE_ORIGIN,
} from "@/lib/seo/metadata";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
});

export const metadata: Metadata = {
  metadataBase: SITE_ORIGIN,
  title: `${SITE_NAME} | Dance, Culture & Arts`,
  description:
    "Explore dance, music, cultural learning, costume services and celebrations at Sri Abinayas.",
  applicationName: SITE_NAME,
  openGraph: {
    siteName: SITE_NAME,
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: absoluteSiteUrl(DEFAULT_SOCIAL_IMAGE),
        alt: `${SITE_NAME} logo`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: [absoluteSiteUrl(DEFAULT_SOCIAL_IMAGE)],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${playfairDisplay.variable}`}>
        <InteractionLoadingIndicator />
        {children}
      </body>
    </html>
  );
}