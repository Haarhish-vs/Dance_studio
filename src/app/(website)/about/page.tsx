import AboutPageView from "@/features/about/components/AboutPage";
import { getAboutPageData } from "@/features/about/services/about";
import { createPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const data = await getAboutPageData();
  const hero = data.sections.find((section) => section.section_key === "about-hero");
  return createPageMetadata({
    title:
      hero?.seo_title ||
      hero?.title ||
      "About Sri Abinayas",
    description:
      hero?.seo_description ||
      hero?.description ||
      "Discover Sri Abinayas, its journey, leadership, vision and mission.",
    path: "/about",
    image: hero?.image_url,
    imageAlt: hero?.image_alt_text,
  });
}

export default async function AboutRoute() {
  const data = await getAboutPageData();

  return <AboutPageView data={data} />;
}