import { Container, SiteImage, Disclaimer } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page-header";
import { BookingCTA } from "@/components/booking/booking-cta";
import { clinic } from "@/lib/data/clinic";
import { buildMetadata } from "@/lib/utils/seo";

export const metadata = buildMetadata({
  title: "About Sundar Arogyam",
  description: "Sundar Arogyam, an Ayurveda & Panchakarma Centre focused on individualised assessment, healthy routines and patient education.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <>
      <PageHeader crumbs={[{ name: "About", path: "/about" }]} title="About Sundar Arogyam" eyebrow="Ayurveda & Panchakarma Centre" description={clinic.intro} />
      <Container className="grid items-center gap-10 py-12 md:grid-cols-2">
        <div className="space-y-4 text-lg text-ink/90">
          <p>{clinic.philosophy}</p>
          <p>{clinic.safeCare}</p>
        </div>
        <SiteImage name="room" alt="Illustration of a calm Ayurvedic treatment room" className="rounded-card shadow-soft" />
      </Container>
      <Container className="grid gap-6 pb-12 md:grid-cols-3">
        {[
          { image: "mortar" as const, alt: "Mortar and pestle with herbs", title: "Herbs, used with care", text: "Preparations are explained by your physician and used judiciously when clinically indicated." },
          { image: "oils" as const, alt: "Copper vessel pouring warm oil", title: "Therapies with purpose", text: "Panchakarma and supportive therapies are planned around your assessment." },
          { image: "diya" as const, alt: "Lit diya lamp", title: "A calm, unhurried setting", text: "Time to talk, ask questions and understand each step of your plan." },
        ].map((v) => (
          <div key={v.title} className="overflow-hidden rounded-card border border-primary/10 bg-white shadow-soft">
            <SiteImage name={v.image} alt={v.alt} className="aspect-[3/2]" />
            <div className="p-5"><h2 className="font-serif text-xl font-semibold text-primary">{v.title}</h2><p className="mt-1 text-ink/85">{v.text}</p></div>
          </div>
        ))}
      </Container>
      <Container className="pb-8"><Disclaimer /></Container>
      <BookingCTA />
    </>
  );
}
