import Link from "next/link";
import { Container } from "@/components/ui/primitives";
import { clinic, locations } from "@/lib/data/clinic";
import { asset } from "@/lib/utils/asset";

const cols = [
  { title: "Care", links: [["Doctors", "/doctors"], ["Treatments", "/treatments"], ["Conditions", "/conditions"], ["Book Consultation", "/book"]] },
  { title: "Learn", links: [["Articles", "/articles"], ["FAQs", "/faq"], ["About", "/about"], ["Contact", "/contact"]] },
  { title: "Legal", links: [["Privacy Policy", "/privacy-policy"], ["Terms", "/terms"]] },
] as const;

export function Footer() {
  return (
    <footer className="leaf-bg-dark mt-20 bg-primary text-white">
      <div className="bg-cream">
        <Container className="flex justify-center py-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={asset("/images/sundar-arogyam-logo.png")} alt="Sundar Arogyam, Ayurveda for a Healthy Life" width={2103} height={748} className="h-auto w-72 max-w-full" />
        </Container>
      </div>
      <Container className="grid gap-10 py-14 md:grid-cols-5">
        <div className="md:col-span-2">
          <p className="max-w-sm text-white/85">{clinic.tagline}.</p>
          <ul className="mt-4 space-y-3 text-sm text-white/85">
            {locations.map((l) => (
              <li key={l.id}>
                <strong className="text-white">{l.name}</strong>
                <br />
                {l.address}, {l.city}
              </li>
            ))}
            <li><a href={clinic.phoneHref} className="whitespace-nowrap underline">{clinic.phone}</a> · <a href={`mailto:${clinic.email}`} className="underline">{clinic.email}</a></li>
          </ul>
          <ul className="mt-4 flex gap-4 text-sm">
            {clinic.social.map((s) => (
              <li key={s.label}><a href={s.href} target="_blank" rel="noopener noreferrer" className="underline">{s.label}</a></li>
            ))}
          </ul>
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
        <Container className="py-6 text-xs text-white/80">
          <p role="note"><strong>Medical disclaimer:</strong> {clinic.disclaimer}</p>
          <p className="mt-2">© {new Date().getFullYear()} Sundar Arogyam. All rights reserved.</p>
        </Container>
      </div>
    </footer>
  );
}
