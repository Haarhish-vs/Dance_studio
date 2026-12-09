import HomePage from "@/features/home/components/HomePage";
import { getHomepageData } from "@/features/home/services/homepage";

export const metadata = {
  title: "Sri Abinayas | Dance, Culture & Arts",
  description:
    "A complete destination for dance, music, cultural learning, celebrations and costume services.",
};
export const dynamic = "force-dynamic";

export default async function WebsiteHomePage() {
  const homepage = await getHomepageData();

  return <HomePage data={homepage} />;
}