"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, MessageCircle, Phone, X } from "lucide-react";
import { ButtonLink, Container } from "@/components/ui/primitives";
import { clinic } from "@/lib/data/clinic";
import { asset } from "@/lib/utils/asset";

const nav = [
  { href: "/doctors", label: "Doctors" },
  { href: "/treatments", label: "Treatments" },
  { href: "/conditions", label: "Conditions" },
  { href: "/articles", label: "Articles" },
  { href: "/about", label: "About" },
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
    <header className="sticky top-0 z-40 border-b border-primary/10 bg-cream/95 backdrop-blur">
      <Container className="flex h-16 max-w-[90rem] items-center justify-between gap-4">
        <Link href="/" className="mr-4 flex shrink-0 items-center gap-3 font-serif text-xl font-semibold text-primary" aria-label="Sundar Arogyam home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={asset("/images/sundar-arogyam-logo.png")} alt="" width={804} height={775} className="h-12 w-auto sm:h-14" />
          <span className="flex flex-col leading-tight">
            <span className="whitespace-nowrap">Sundar Arogyam</span>
            <span className="whitespace-nowrap font-sans text-xs font-medium italic tracking-wide text-clay">Ayurveda for a Healthy Life</span>
          </span>
        </Link>
        <nav aria-label="Main" className="hidden flex-1 items-center justify-center gap-6 xl:flex">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="whitespace-nowrap text-base font-medium text-ink hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="hidden shrink-0 items-center gap-4 xl:flex">
          <a href={clinic.phoneHref} className="hidden items-center gap-2 whitespace-nowrap text-base font-semibold text-primary 2xl:flex">
            <Phone aria-hidden className="h-4 w-4" /> {clinic.phone}
          </a>
          <ButtonLink href={clinic.whatsappHref} variant="secondary" size="sm" aria-label="Chat on WhatsApp" className="whitespace-nowrap px-5">
            <MessageCircle aria-hidden className="h-4 w-4" /> WhatsApp
          </ButtonLink>
          <ButtonLink href="/book" size="sm" className="whitespace-nowrap px-5">Book Consultation</ButtonLink>
        </div>
        <button
          type="button"
          className="rounded-lg p-2 text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold xl:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-drawer"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>
      </Container>
      {open && (
        <div id="mobile-drawer" className="fixed inset-x-0 top-16 bottom-0 overflow-y-auto bg-cream p-6 xl:hidden">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="rounded-lg px-3 py-3 text-lg font-medium text-ink hover:bg-primary-50">
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="mt-6 flex flex-col gap-3">
            <ButtonLink href="/book" onClick={() => setOpen(false)}>Book Consultation</ButtonLink>
            <ButtonLink href={clinic.phoneHref} variant="secondary">
              <Phone aria-hidden className="h-4 w-4" /> Call Now
            </ButtonLink>
            <ButtonLink href={clinic.whatsappHref} variant="secondary">
              <MessageCircle aria-hidden className="h-4 w-4" /> WhatsApp
            </ButtonLink>
          </div>
        </div>
      )}
    </header>
  );
}
