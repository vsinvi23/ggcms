import { Container } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page-header";
import { clinic } from "@/lib/data/clinic";
import { buildMetadata } from "@/lib/utils/seo";

export const metadata = buildMetadata({ title: "Terms of Use", description: "Terms for using the Sundar Arogyam website.", path: "/terms" });

export default function TermsPage() {
  return (
    <>
      <PageHeader crumbs={[{ name: "Terms", path: "/terms" }]} title="Terms of Use" />
      <Container className="max-w-3xl space-y-4 py-10 text-lg">
        <p><strong>Draft template.</strong> Have this reviewed by a qualified legal professional before launch.</p>
        <h2 className="font-serif text-2xl text-primary">Medical disclaimer</h2>
        <p>{clinic.disclaimer}</p>
        <h2 className="font-serif text-2xl text-primary">Appointments</h2>
        <p>Appointment requests submitted through this website are not confirmed until our team contacts you.</p>
        <h2 className="font-serif text-2xl text-primary">Emergencies</h2>
        <p>This website is not for emergencies. In an emergency, contact local emergency services or your nearest hospital.</p>
      </Container>
    </>
  );
}
