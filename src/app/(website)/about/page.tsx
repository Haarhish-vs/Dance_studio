import AboutPageView from "@/features/about/components/AboutPage";
import { getAboutPageData } from "@/features/about/services/about";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "About Sri Abinayas | A Legacy of Art, Culture & Excellence",
  description:
    "Discover Sri Abinayas, its journey since 1989, leadership, vision and mission.",
};

export default async function AboutRoute() {
  const data = await getAboutPageData();

  return <AboutPageView data={data} />;
}