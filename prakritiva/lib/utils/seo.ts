import type { Metadata } from "next";
import { clinic } from "@/lib/data/clinic";
import { absoluteUrl } from "./index";

export function buildMetadata(opts: { title: string; description: string; path: string }): Metadata {
  const url = absoluteUrl(opts.path, clinic.siteUrl);
  return {
    title: opts.title,
    description: opts.description,
    alternates: { canonical: url },
    openGraph: { title: opts.title, description: opts.description, url, siteName: clinic.name, type: "website", locale: "en_IN" },
    twitter: { card: "summary_large_image", title: opts.title, description: opts.description },
  };
}

export const localBusinessJsonLd = () => ({
  "@context": "https://schema.org",
  "@type": "MedicalBusiness",
  name: clinic.name,
  url: clinic.siteUrl,
  telephone: clinic.phone,
  email: clinic.email,
  medicalSpecialty: "Ayurveda",
  areaServed: "Varanasi",
  address: { "@type": "PostalAddress", addressLocality: "Varanasi", addressRegion: "Uttar Pradesh", addressCountry: "IN" },
});

export const breadcrumbJsonLd = (items: { name: string; path: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((it, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: it.name,
    item: absoluteUrl(it.path, clinic.siteUrl),
  })),
});
