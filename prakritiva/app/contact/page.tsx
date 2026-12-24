import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Card, Container } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page-header";
import { BookingCTA } from "@/components/booking/booking-cta";
import { clinic } from "@/lib/data/clinic";
import { buildMetadata } from "@/lib/utils/seo";

export const metadata = buildMetadata({
  title: "Contact Sundar Arogyam",
  description: "Address, phone, WhatsApp, email and timings for Sundar Arogyam, Ayurveda & Panchakarma Centre.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <>
      <PageHeader crumbs={[{ name: "Contact", path: "/contact" }]} title="Contact & Visit" />
      <Container className="grid gap-6 py-12 md:grid-cols-2">
        <Card>
          <ul className="space-y-4">
            <li className="flex gap-3"><MapPin aria-hidden className="mt-1 h-5 w-5 shrink-0 text-clay" /><span>{clinic.address}</span></li>
            <li className="flex gap-3"><Phone aria-hidden className="mt-1 h-5 w-5 shrink-0 text-clay" /><a className="whitespace-nowrap underline" href={clinic.phoneHref}>{clinic.phone}</a></li>
            <li className="flex gap-3"><MessageCircle aria-hidden className="mt-1 h-5 w-5 shrink-0 text-clay" /><a className="underline" href={clinic.whatsappHref} target="_blank" rel="noopener noreferrer">WhatsApp</a></li>
            <li className="flex gap-3"><Mail aria-hidden className="mt-1 h-5 w-5 shrink-0 text-clay" /><a className="underline" href={`mailto:${clinic.email}`}>{clinic.email}</a></li>
            <li className="flex gap-3"><Clock aria-hidden className="mt-1 h-5 w-5 shrink-0 text-clay" /><span>{clinic.hours}</span></li>
          </ul>
        </Card>
        <Card>
          <h2 className="font-serif text-2xl text-primary">Find us</h2>
          <p className="mt-3 text-ink/85">Directions and a map will appear here once the confirmed clinic address is added.</p>
        </Card>
      </Container>
      <BookingCTA />
    </>
  );
}
