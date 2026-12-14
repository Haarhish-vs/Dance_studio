import ServicesPageView from "@/features/services/components/ServicesPage";
import { getServicesPageData } from "@/features/services/services";
import { createPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const data = await getServicesPageData();
  const publishedNames = data.services
    .slice(0, 4)
    .map((service) => service.name);
  return createPageMetadata({
    title: "Classes and Services in Kumbakonam",
    description: publishedNames.length
      ? `Explore ${publishedNames.join(", ")} and more at Sri Abinayas in Kumbakonam.`
      : "Explore dance, music, cultural learning and celebration services at Sri Abinayas.",
    path: "/services",
    image: data.categories.find((category) => category.slug === "homepage")?.image_url,
  });
}

export default async function ServicesPage() {
  const data = await getServicesPageData();
  return <ServicesPageView data={data} />;
}