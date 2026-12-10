"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronDown, Menu, MessageCircle, X } from "lucide-react";
import { useState } from "react";
import { createWhatsAppUrl } from "@/lib/whatsapp/message";

const serviceLinks = [
  { href: "/services", label: "Dance & Music Classes" },
  { href: "/wedding-planner", label: "Wedding Planner" },
  { href: "/fancy-dress", label: "Fancy Dress Rental" },
  { href: "/bharatham-costumes", label: "Bharatham Costumes" },
];

const galleryLinks = [
  { href: "/gallery", label: "Photo Gallery" },
  { href: "/videos", label: "Videos" },
];

export default function Navbar({
  activePage = "home",
}: {
  activePage?:
    | "home"
    | "about"
    | "services"
    | "achievements"
    | "gallery"
    | "videos"
    | "contact";
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const whatsappUrl =
    createWhatsAppUrl(
      process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
      "Hello Sri Abinayas, I would like to enquire.",
    ) ?? "/contact";

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link
          aria-label="Sri Abinayas home"
          className="site-brand"
          href="/"
          onClick={() => setMenuOpen(false)}
        >
          <Image
            alt=""
            className="site-brand__logo"
            height={48}
            priority
            src="/images/brand/Dance_logo.jpg"
            width={48}
          />
          <span className="site-brand__name">
            <strong>Sri Abinayas</strong>
            <small>Dance Studio</small>
          </span>
        </Link>

        <button
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          className="site-header__menu-button"
          onClick={() => setMenuOpen((open) => !open)}
          type="button"
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>

        <nav
          aria-label="Main navigation"
          className={`site-nav${menuOpen ? " site-nav--open" : ""}`}
        >
          <Link
            aria-current={activePage === "home" ? "page" : undefined}
            className={`site-nav__link${activePage === "home" ? " site-nav__link--active" : ""}`}
            href="/"
          >
            Home
          </Link>
          <Link
            aria-current={activePage === "about" ? "page" : undefined}
            className={`site-nav__link${activePage === "about" ? " site-nav__link--active" : ""}`}
            href="/about"
            onClick={() => setMenuOpen(false)}
          >
            About Us
          </Link>
          <div className="site-nav__dropdown">
            <button
              aria-expanded={servicesOpen}
              className={`site-nav__link site-nav__dropdown-toggle${activePage === "services" ? " site-nav__link--active" : ""}`}
              onClick={() => setServicesOpen((open) => !open)}
              type="button"
            >
              Services <ChevronDown aria-hidden="true" size={14} />
            </button>
            <div
              className={`site-nav__dropdown-menu${servicesOpen ? " site-nav__dropdown-menu--open" : ""}`}
            >
              {serviceLinks.map((item) => (
                <Link
                  href={item.href}
                  key={item.href}
                  onClick={() => {
                    setMenuOpen(false);
                    setServicesOpen(false);
                  }}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
          <Link
            aria-current={activePage === "achievements" ? "page" : undefined}
            className={`site-nav__link${activePage === "achievements" ? " site-nav__link--active" : ""}`}
            href="/achievements"
            onClick={() => setMenuOpen(false)}
          >
            Achievements
          </Link>
          <div className="site-nav__dropdown">
            <button
              aria-expanded={galleryOpen}
              className={`site-nav__link site-nav__dropdown-toggle${activePage === "gallery" || activePage === "videos" ? " site-nav__link--active" : ""}`}
              onClick={() => setGalleryOpen((open) => !open)}
              type="button"
            >
              Gallery <ChevronDown aria-hidden="true" size={14} />
            </button>
            <div
              className={`site-nav__dropdown-menu${galleryOpen ? " site-nav__dropdown-menu--open" : ""}`}
            >
              {galleryLinks.map((item) => (
                <Link
                  href={item.href}
                  key={item.href}
                  onClick={() => {
                    setMenuOpen(false);
                    setGalleryOpen(false);
                  }}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
          <Link
            aria-current={activePage === "contact" ? "page" : undefined}
            className={`site-nav__link${activePage === "contact" ? " site-nav__link--active" : ""}`}
            href="/contact"
            onClick={() => setMenuOpen(false)}
          >
            Contact
          </Link>
          <a
            className="site-nav__enquire"
            href={whatsappUrl}
            onClick={() => setMenuOpen(false)}
            rel={
              whatsappUrl.startsWith("https://wa.me/")
                ? "noreferrer"
                : undefined
            }
            target={
              whatsappUrl.startsWith("https://wa.me/") ? "_blank" : undefined
            }
          >
            <MessageCircle aria-hidden="true" size={16} />
            Enquire Now
          </a>
        </nav>
      </div>
    </header>
  );
}
