import { Container, JsonLd } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page-header";
import { FAQAccordion } from "@/components/ui/faq-accordion";
import { BookingCTA } from "@/components/booking/booking-cta";
import { getFaqs } from "@/lib/data";
import { buildMetadata } from "@/lib/utils/seo";

export const metadata = buildMetadata({
  title: "Frequently Asked Questions",
  description: "Answers about consultations, treatments, safety, booking and pricing at Sundar Arogyam.",
  path: "/faq",
});

export default async function FaqPage() {
  const faqs = await getFaqs();
  const jsonLd = {
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
  };
  return (
    <>
      <JsonLd data={jsonLd} />
      <PageHeader crumbs={[{ name: "FAQ", path: "/faq" }]} title="Frequently Asked Questions" />
      <Container className="max-w-3xl py-10"><FAQAccordion items={faqs} /></Container>
      <BookingCTA />
    </>
  );
}
