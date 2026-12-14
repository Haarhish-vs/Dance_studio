import StructuredData from "@/components/seo/StructuredData";
import HomePage from "@/features/home/components/HomePage";
import { getHomepageData } from "@/features/home/services/homepage";
import { getBusinessIdentity } from "@/lib/seo/business";
import { createPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const data = await getHomepageData();
  return createPageMetadata({
    title: data.hero.seo_title || "Dance, Music & Arts at Sri Abinayas",
    description:
      data.hero.seo_description ||
      data.hero.description ||
      "Explore dance, music, cultural learning, celebrations and costume services at Sri Abinayas.",
    path: "/",
    image: data.hero.image_url,
    imageAlt: data.hero.image_alt_text,
  });
}

export default async function WebsiteHomePage() {
  const [homepage, business] = await Promise.all([
    getHomepageData(),
    getBusinessIdentity(),
  ]);

  return (
    <>
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": ["LocalBusiness", "EducationalOrganization"],
          "@id": `${business.url}#organization`,
          name: business.name,
          url: business.url,
          image: business.logo,
          logo: business.logo,
          ...(business.address
            ? {
                address: {
                  "@type": "PostalAddress",
                  streetAddress: business.address,
                },
              }
            : {}),
          ...(business.telephone ? { telephone: business.telephone } : {}),
          ...(business.email ? { email: business.email } : {}),
          ...(business.sameAs.length ? { sameAs: business.sameAs } : {}),
        }}
      />
      <HomePage data={homepage} />
    </>
  );
}