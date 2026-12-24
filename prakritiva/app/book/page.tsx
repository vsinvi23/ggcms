import { Container } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page-header";
import { BookingPanel } from "@/components/booking/booking-panel";
import { clinic } from "@/lib/data/clinic";
import { buildMetadata } from "@/lib/utils/seo";

export const metadata = buildMetadata({
  title: "Book a Consultation",
  description: "Request an in-clinic or online consultation with a qualified Ayurvedic physician at Sundar Arogyam.",
  path: "/book",
});

export default function BookPage() {
  return (
    <>
      <PageHeader crumbs={[{ name: "Book", path: "/book" }]} title="Book a Consultation" description="Tell us a little about your concern and we will confirm your appointment." />
      <Container className="grid gap-10 py-12 lg:grid-cols-3">
        <div className="rounded-card border border-primary/10 bg-white p-6 shadow-soft lg:col-span-2"><BookingPanel /></div>
        <aside className="space-y-3 text-ink/90">
          <h2 className="font-serif text-2xl text-primary">Prefer to talk?</h2>
          <p>Call <a className="whitespace-nowrap font-semibold underline" href={clinic.phoneHref}>{clinic.phone}</a> or message us on <a className="font-semibold underline" href={clinic.whatsappHref} target="_blank" rel="noopener noreferrer">WhatsApp</a>.</p>
          <p className="text-sm">For a medical emergency, contact your nearest hospital or emergency services. Do not use this form for emergencies.</p>
        </aside>
      </Container>
    </>
  );
}
