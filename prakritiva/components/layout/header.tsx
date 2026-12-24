"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, MessageCircle, Phone, X } from "lucide-react";
import { ButtonLink, Container } from "@/components/ui/primitives";
import { clinic } from "@/lib/data/clinic";
import { asset } from "@/lib/utils/asset";

const nav = [
  { href: "/conditions", label: "Conditions" },
  { href: "/treatments", label: "Panchakarma" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQs" },
  { href: "/contact", label: "Contact" },
];

export function Header() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-clay/15 bg-cream/95 backdrop-blur">
      <div className="h-1 bg-gradient-to-r from-clay via-gold to-sage" aria-hidden />
      <Container className="flex h-20 max-w-[90rem] items-center justify-between gap-4 xl:h-24">
        <Link href="/" className="flex shrink-0 items-center" aria-label="Sundar Arogyam Clinic, home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={asset("/images/sundar-arogyam-logo.png")} alt="Sundar Arogyam Clinic: Ayurveda, Panchakarma, Diet and Lifestyle Care" width={1280} height={853} className="h-14 w-auto sm:h-16 xl:h-20" />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-6 lg:flex">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="whitespace-nowrap text-base font-semibold text-clay hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-3 lg:flex">
          <a href={clinic.phoneHref} className="flex items-center gap-2 whitespace-nowrap text-sm font-semibold text-primary 2xl:text-base">
            <Phone aria-hidden className="h-4 w-4" /> {clinic.phone}
          </a>
          <ButtonLink href={clinic.whatsappHref} variant="secondary" size="sm" aria-label="Chat on WhatsApp" className="whitespace-nowrap">
            <MessageCircle aria-hidden className="h-4 w-4" /> WhatsApp
          </ButtonLink>
          <ButtonLink href="/book" size="sm" className="whitespace-nowrap">Book Consultation</ButtonLink>
        </div>
        <button
          type="button"
          className="rounded-lg p-2 text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold lg:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-drawer"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>
      </Container>
      {open && (
        <div id="mobile-drawer" className="fixed inset-x-0 top-20 bottom-0 overflow-y-auto bg-cream p-6 lg:hidden">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {[{ href: "/", label: "Home" }, ...nav].map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="rounded-lg px-3 py-3 text-lg font-semibold text-clay hover:bg-primary-50">
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="mt-6 flex flex-col gap-3">
            <ButtonLink href="/book" onClick={() => setOpen(false)}>Book Consultation</ButtonLink>
            <ButtonLink href={clinic.phoneHref} variant="secondary"><Phone aria-hidden className="h-4 w-4" /> Call Now</ButtonLink>
            <ButtonLink href={clinic.whatsappHref} variant="secondary"><MessageCircle aria-hidden className="h-4 w-4" /> WhatsApp</ButtonLink>
          </div>
        </div>
      )}
    </header>
  );
}
