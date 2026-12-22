import { Container, SiteImage } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page-header";
import { BookingCTA } from "@/components/booking/booking-cta";
import { buildMetadata } from "@/lib/utils/seo";

export const metadata = buildMetadata({
  title: "About Sundar Arogyam",
  description: "Sundar Arogyam is an Ayurvedic clinic offering doctor consultations and supervised treatments in Varanasi.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <>
      <PageHeader crumbs={[{ name: "About", path: "/about" }]} title="About Sundar Arogyam" description="Prakriti means one’s natural constitution. Our care begins there." />
      <Container className="grid items-center gap-10 py-12 md:grid-cols-2">
        <div className="space-y-4 text-lg text-ink/90">
          <p>Sundar Arogyam is an Ayurvedic clinic built around unhurried consultations and personalised plans. Our doctors combine classical Ayurvedic knowledge with clear communication and respect for your existing medical care.</p>
          <p>We do not promise cures. We aim to support your health through diet, routine, medicines and supervised therapies, and to be honest about what to expect.</p>
          <p>Placeholder content: replace this page with your clinic’s own story, accreditation and facilities.</p>
        </div>
        <SiteImage name="room" alt="Treatment room placeholder illustration" className="rounded-card shadow-soft" />
      </Container>
      <section className="leaf-bg py-14" aria-labelledby="values-h">
        <Container>
          <h2 id="values-h" className="mb-8 text-center font-serif text-3xl font-semibold text-primary">Rooted in classical practice</h2>
          <ul className="grid gap-6 md:grid-cols-3">
            {[
              { image: "mortar", alt: "Mortar and pestle with herbs", title: "Herbs, prepared with care", text: "Medicines and preparations selected and explained by your doctor." },
              { image: "oils", alt: "Copper vessel pouring warm oil", title: "Therapies with purpose", text: "Oil-based and cleansing therapies planned around your constitution." },
              { image: "diya", alt: "Lit diya lamp", title: "A calm, unhurried setting", text: "Quiet rooms and time to talk, so you feel heard." },
            ].map((v) => (
              <li key={v.title} className="overflow-hidden rounded-card border border-primary/10 bg-white shadow-soft">
                <SiteImage name={v.image as "mortar" | "oils" | "diya"} alt={v.alt} className="aspect-[3/2]" />
                <div className="p-5"><h3 className="font-serif text-xl font-semibold text-primary">{v.title}</h3><p className="mt-1 text-ink/85">{v.text}</p></div>
              </li>
            ))}
          </ul>
        </Container>
      </section>
      <BookingCTA />
    </>
  );
}
