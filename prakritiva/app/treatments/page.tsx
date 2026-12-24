import { Container, Disclaimer } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page-header";
import { TreatmentCard } from "@/components/treatments/treatment-card";
import { BookingCTA } from "@/components/booking/booking-cta";
import { getTreatments } from "@/lib/data";
import { buildMetadata } from "@/lib/utils/seo";

export const metadata = buildMetadata({
  title: "Panchakarma & Supportive Therapies",
  description: "Panchakarma and supportive Ayurvedic therapies, each planned only after an in-person assessment by a qualified physician.",
  path: "/treatments",
});

export default async function TreatmentsPage() {
  const treatments = await getTreatments();
  const groups = ["Panchakarma", "Supportive therapy"];
  return (
    <>
      <PageHeader crumbs={[{ name: "Panchakarma", path: "/treatments" }]} title="Panchakarma & Supportive Therapies" description="Every therapy is planned and supervised by a qualified Ayurvedic physician. Suitability differs for each person." />
      <Container className="space-y-12 py-10">
        {groups.map((g) => (
          <section key={g} aria-labelledby={`g-${g}`}>
            <h2 id={`g-${g}`} className="mb-5 font-serif text-2xl text-primary">{g}</h2>
            <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {treatments.filter((t) => t.category === g).map((t) => <li key={t.slug}><TreatmentCard treatment={t} /></li>)}
            </ul>
          </section>
        ))}
        <Disclaimer />
      </Container>
      <BookingCTA title="Ask whether a therapy suits you" description="Book an assessment first. Therapies are only offered when clinically suitable." />
    </>
  );
}
