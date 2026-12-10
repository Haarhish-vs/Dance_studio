import Image from "next/image";
import Link from "next/link";
import { MapPin, MessageCircle } from "lucide-react";
import {
  createWhatsAppUrl,
  normalizeWhatsAppNumber,
} from "@/lib/whatsapp/message";

const quickLinks = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/services", label: "Services" },
  { href: "/achievements", label: "Achievements" },
  { href: "/gallery", label: "Gallery" },
  { href: "/videos", label: "Videos" },
  { href: "/contact", label: "Contact" },
];

const serviceLinks = [
  { href: "/services", label: "Dance Classes" },
  { href: "/services", label: "Music Classes" },
  { href: "/wedding-planner", label: "Wedding Planner" },
  { href: "/fancy-dress", label: "Fancy Dress Rental" },
  { href: "/bharatham-costumes", label: "Bharatham Costumes" },
];

export default function Footer() {
  const phone = normalizeWhatsAppNumber(
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
  );
  const whatsappUrl = createWhatsAppUrl(phone);
  const displayPhone =
    phone && phone.startsWith("91") && phone.length === 12
      ? `+91 ${phone.slice(2)}`
      : phone
        ? `+${phone}`
        : "";
  const siteName = process.env.NEXT_PUBLIC_SITE_NAME ?? "Sri Abinayas";

  return (
    <footer className="site-footer">
      <div className="site-footer__grid">
        <div className="site-footer__brand">
          <Link aria-label={`${siteName} home`} href="/">
            <Image
              alt=""
              height={72}
              src="/images/brand/Dance_logo.jpg"
              width={72}
            />
            <span>
              <strong>{siteName}</strong>
              <small>Dance Studio</small>
            </span>
          </Link>
          <p>Art · Culture · Education · Celebration</p>
        </div>

        <nav aria-label="Quick links" className="site-footer__column">
          <h2>Quick Links</h2>
          <div className="site-footer__links site-footer__links--two">
            {quickLinks.map((item) => (
              <Link href={item.href} key={item.label}>
                <span aria-hidden="true">›</span> {item.label}
              </Link>
            ))}
          </div>
        </nav>

        <nav aria-label="Our services" className="site-footer__column">
          <h2>Our Services</h2>
          <div className="site-footer__links">
            {serviceLinks.map((item) => (
              <Link href={item.href} key={item.label}>
                <span aria-hidden="true">›</span> {item.label}
              </Link>
            ))}
          </div>
        </nav>

        <div className="site-footer__column">
          <h2>Contact Us</h2>
          {phone && whatsappUrl ? (
            <a
              className="site-footer__contact"
              href={whatsappUrl}
              rel="noreferrer"
              target="_blank"
            >
              <MessageCircle aria-hidden="true" size={17} />
              {displayPhone}
            </a>
          ) : (
            <Link className="site-footer__contact" href="/contact">
              <MessageCircle aria-hidden="true" size={17} />
              Send an enquiry
            </Link>
          )}
          <Link className="site-footer__contact" href="/contact">
            <MapPin aria-hidden="true" size={17} />
            Contact details
          </Link>
        </div>
      </div>
      <p className="site-footer__copyright">
        © {new Date().getFullYear()} {siteName} Dance Studio. All Rights
        Reserved.
      </p>
    </footer>
  );
}