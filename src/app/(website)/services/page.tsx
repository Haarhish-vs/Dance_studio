import ServicesPageView from "@/features/services/components/ServicesPage";
import { getServicesPageData } from "@/features/services/services";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Our Services | Sri Abinayas",
  description:
    "Explore dance, music, activities, wedding planning and costume services at Sri Abinayas.",
};

export default async function ServicesPage() {
  const data = await getServicesPageData();
  return <ServicesPageView data={data} />;
}