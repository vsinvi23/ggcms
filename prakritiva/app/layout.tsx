import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { WhatsAppButton } from "@/components/layout/whatsapp-button";
import { JsonLd } from "@/components/ui/primitives";
import { clinic } from "@/lib/data/clinic";
import { asset } from "@/lib/utils/asset";
import { localBusinessJsonLd } from "@/lib/utils/seo";

// CSS background images need the deployment base path, so expose them as variables.
const cssAssets = `:root{--img-leaf:url(${asset("/images/leaf-pattern.svg")});--img-leaf-light:url(${asset("/images/leaf-pattern-light.svg")});--img-mandala:url(${asset("/images/mandala.svg")});--img-divider:url(${asset("/images/divider.svg")});}`;

export const metadata: Metadata = {
  ...(process.env.NEXT_PUBLIC_NOINDEX === "true" ? { robots: { index: false, follow: false } } : {}),
  metadataBase: new URL(clinic.siteUrl),
  title: { default: "Sundar Arogyam: Ayurveda & Panchakarma Centre", template: "%s | Sundar Arogyam" },
  description: "Sundar Arogyam, Ayurveda & Panchakarma Centre: individualised Ayurvedic consultation, Panchakarma and supportive therapies, diet and lifestyle care.",
  icons: { icon: asset("/icon.png") },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head><style dangerouslySetInnerHTML={{ __html: cssAssets }} /></head>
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
