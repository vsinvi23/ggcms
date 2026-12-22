import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Card, Container } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page-header";
import { BookingCTA } from "@/components/booking/booking-cta";
import { getLocations } from "@/lib/data";
import { buildMetadata } from "@/lib/utils/seo";

export const metadata = buildMetadata({
  title: "Contact & Clinic Locations",
  description: "Find Sundar Arogyam clinic addresses, timings, phone and WhatsApp details.",
  path: "/contact",
});

export default async function ContactPage() {
  const locations = await getLocations();
  return (
    <>
      <PageHeader crumbs={[{ name: "Contact", path: "/contact" }]} title="Contact & Locations" />
      <Container className="grid gap-6 py-12 md:grid-cols-2">
        {locations.map((l) => (
          <Card key={l.id}>
            <h2 className="font-serif text-2xl text-primary">{l.name}</h2>
            <ul className="mt-4 space-y-3">
              <li className="flex gap-2"><MapPin aria-hidden className="mt-1 h-5 w-5 shrink-0" />{l.address}, {l.city}</li>
              <li className="flex gap-2"><Phone aria-hidden className="mt-1 h-5 w-5 shrink-0" /><a className="whitespace-nowrap underline" href={`tel:${l.phone.replace(/\s/g, "")}`}>{l.phone}</a></li>
              <li className="flex gap-2"><MessageCircle aria-hidden className="mt-1 h-5 w-5 shrink-0" /><a className="underline" href={`https://wa.me/${l.whatsapp}`} target="_blank" rel="noopener noreferrer">WhatsApp</a></li>
              <li className="flex gap-2"><Mail aria-hidden className="mt-1 h-5 w-5 shrink-0" /><a className="underline" href={`mailto:${l.email}`}>{l.email}</a></li>
              <li className="flex gap-2"><Clock aria-hidden className="mt-1 h-5 w-5 shrink-0" /><span>{l.timings.join(" · ")}</span></li>
            </ul>
            <div className="mt-4 flex aspect-video items-center justify-center rounded-xl border border-dashed border-primary/30 text-sm text-ink/70">Map placeholder</div>
          </Card>
        ))}
      </Container>
      <BookingCTA />
    </>
  );
}
