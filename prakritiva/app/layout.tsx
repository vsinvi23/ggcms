import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { WhatsAppButton } from "@/components/layout/whatsapp-button";
import { JsonLd } from "@/components/ui/primitives";
import { clinic } from "@/lib/data/clinic";
import { localBusinessJsonLd } from "@/lib/utils/seo";

export const metadata: Metadata = {
  metadataBase: new URL(clinic.siteUrl),
  title: { default: "Prakritiva — Ayurvedic Clinic & Doctor Consultations", template: "%s | Prakritiva" },
  description: "Personalised Ayurvedic care with experienced doctors: Panchakarma, pain care, digestion, skin, stress, sleep and women's health.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:p-3">
          Skip to content
        </a>
        <JsonLd data={localBusinessJsonLd()} />
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <WhatsAppButton />
      </body>
    </html>
  );
}
