import { Container } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page-header";
import { buildMetadata } from "@/lib/utils/seo";

export const metadata = buildMetadata({ title: "Privacy Policy", description: "How Sundar Arogyam handles your personal information.", path: "/privacy-policy" });

export default function PrivacyPage() {
  return (
    <>
      <PageHeader crumbs={[{ name: "Privacy Policy", path: "/privacy-policy" }]} title="Privacy Policy" />
      <Container className="max-w-3xl space-y-4 py-10 text-lg">
        <p><strong>Draft template.</strong> Have this reviewed by a qualified legal professional before launch, including compliance with India’s Digital Personal Data Protection Act, 2023.</p>
        <h2 className="font-serif text-2xl text-primary">Information we collect</h2>
        <p>When you request an appointment we collect your name, phone number, email address, preferences and any message you choose to share.</p>
        <h2 className="font-serif text-2xl text-primary">How we use it</h2>
        <p>We use this information only to respond to your request, schedule appointments and provide care. We do not sell personal data.</p>
        <h2 className="font-serif text-2xl text-primary">Your choices</h2>
        <p>You may ask us to access, correct or delete your information by contacting us at the email listed on the Contact page.</p>
      </Container>
    </>
  );
}
