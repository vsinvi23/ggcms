import Link from "next/link";
import { Container } from "@/components/ui/primitives";
import { clinic } from "@/lib/data/clinic";
import { asset } from "@/lib/utils/asset";

const cols = [
  { title: "Care", links: [["Conditions we support", "/conditions"], ["Panchakarma & therapies", "/treatments"], ["Book consultation", "/book"]] },
  { title: "Learn", links: [["About the centre", "/about"], ["FAQs", "/faq"], ["Contact", "/contact"]] },
  { title: "Legal", links: [["Privacy Policy", "/privacy-policy"], ["Terms of Use", "/terms"]] },
] as const;

export function Footer() {
  return (
    <footer className="leaf-bg-dark mt-20 bg-primary text-white">
      <div className="bg-cream">
        <Container className="flex justify-center py-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={asset("/images/sundar-arogyam-logo.png")} alt="Sundar Arogyam Clinic: Ayurveda, Panchakarma, Diet and Lifestyle Care" width={1280} height={853} className="h-auto w-72 max-w-full" />
        </Container>
      </div>
      <Container className="grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-1">
          <p className="max-w-xs text-white/90">{clinic.tagline}</p>
          <p className="mt-4 text-sm text-white/85">{clinic.address}</p>
          <p className="mt-2 text-sm text-white/85">{clinic.hours}</p>
          <p className="mt-4 text-sm"><a href={clinic.phoneHref} className="whitespace-nowrap underline">{clinic.phone}</a></p>
          <p className="mt-1 text-sm"><a href={`mailto:${clinic.email}`} className="underline">{clinic.email}</a></p>
        </div>
        {cols.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <p className="font-semibold text-gold">{c.title}</p>
            <ul className="mt-3 space-y-2 text-sm">
              {c.links.map(([label, href]) => (
                <li key={href}><Link href={href} className="text-white/90 hover:underline">{label}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
      </Container>
      <div className="border-t border-white/15">
        <Container className="py-6 text-xs text-white/85">
          <p role="note"><strong>Medical disclaimer:</strong> {clinic.disclaimer}</p>
          <p className="mt-2">© {new Date().getFullYear()} Sundar Arogyam. All rights reserved.</p>
        </Container>
      </div>
    </footer>
  );
}
