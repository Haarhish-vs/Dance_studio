import ContactPage from "@/features/contact/components/ContactPage";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata({
  title: "Contact",
  description:
    "Get in touch with Sri Abinayas to ask about classes, costumes and event services.",
  path: "/contact",
});

export default function ContactRoute() {
  return <ContactPage />;
}
