import { Container } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page-header";
import { TreatmentDirectory } from "@/components/treatments/treatment-directory";
import { BookingCTA } from "@/components/booking/booking-cta";
import { getLocations, getTreatments } from "@/lib/data";
import { buildMetadata } from "@/lib/utils/seo";

export const metadata = buildMetadata({
  title: "Ayurvedic Treatments",
  description: "Explore doctor-supervised Ayurvedic treatments including Panchakarma, Abhyanga, Shirodhara, Kizhi, Nasya and Basti.",
  path: "/treatments",
});

export default async function TreatmentsPage() {
  const [treatments, locations] = await Promise.all([getTreatments(), getLocations()]);
  return (
    <>
      <PageHeader crumbs={[{ name: "Treatments", path: "/treatments" }]} title="Treatments" description="Every therapy is planned and supervised by a qualified Ayurvedic doctor." />
      <Container className="py-10"><TreatmentDirectory treatments={treatments} locations={locations} /></Container>
      <BookingCTA />
    </>
  );
}
