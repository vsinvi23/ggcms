import { Container } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page-header";
import { DoctorDirectory } from "@/components/doctors/doctor-directory";
import { BookingCTA } from "@/components/booking/booking-cta";
import { getDoctors, getLocations } from "@/lib/data";
import { buildMetadata } from "@/lib/utils/seo";

export const metadata = buildMetadata({
  title: "Our Ayurvedic Doctors",
  description: "Find a qualified Ayurvedic doctor by specialization, location, language and consultation type.",
  path: "/doctors",
});

export default async function DoctorsPage() {
  const [doctors, locations] = await Promise.all([getDoctors(), getLocations()]);
  return (
    <>
      <PageHeader crumbs={[{ name: "Doctors", path: "/doctors" }]} title="Our Doctors" description="Experienced Ayurvedic practitioners for in-clinic and online consultations." />
      <Container className="py-10"><DoctorDirectory doctors={doctors} locations={locations} /></Container>
      <BookingCTA />
    </>
  );
}
