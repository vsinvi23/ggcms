import { notFound } from "next/navigation";
import { AlertTriangle, Clock, ShieldCheck } from "lucide-react";
import { ButtonLink, Card, Container, JsonLd } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page-header";
import { DoctorCard } from "@/components/doctors/doctor-card";
import { ArticleCard } from "@/components/articles/article-card";
import { BookingCTA } from "@/components/booking/booking-cta";
import { getArticlesBySlugs, getDoctorsForTreatment, getLocations, getTreatment, getTreatments } from "@/lib/data";
import { clinic } from "@/lib/data/clinic";
import { absoluteUrl } from "@/lib/utils";
import { buildMetadata } from "@/lib/utils/seo";

type Props = { params: { slug: string } };

export async function generateStaticParams() {
  return (await getTreatments()).map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: Props) {
  const t = await getTreatment(params.slug);
  if (!t) return {};
  return buildMetadata({ title: `${t.name} (${t.sanskritName})`, description: t.summary, path: `/treatments/${t.slug}` });
}

const List = ({ items }: { items: string[] }) => <ul className="mt-3 list-disc space-y-1 pl-5">{items.map((i) => <li key={i}>{i}</li>)}</ul>;

export default async function TreatmentPage({ params }: Props) {
  const t = await getTreatment(params.slug);
  if (!t) notFound();
  const [doctors, articles, locations] = await Promise.all([getDoctorsForTreatment(t.slug), getArticlesBySlugs(t.articleSlugs), getLocations()]);
  const jsonLd = {
    "@context": "https://schema.org", "@type": "MedicalTherapy", name: t.name, alternateName: t.sanskritName,
    description: t.summary, url: absoluteUrl(`/treatments/${t.slug}`, clinic.siteUrl),
  };
  return (
    <>
      <JsonLd data={jsonLd} />
      <PageHeader crumbs={[{ name: "Treatments", path: "/treatments" }, { name: t.name, path: `/treatments/${t.slug}` }]} title={t.name} eyebrow={t.sanskritName} description={t.summary} />
      <Container className="grid gap-8 py-12 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <p role="note" className="flex items-start gap-3 rounded-xl border border-trust/30 bg-trust/10 p-4"><ShieldCheck aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-trust" /> <span><strong>Doctor-supervised treatment.</strong> This therapy is offered only after consultation with a qualified Ayurvedic doctor.</span></p>
          <section aria-labelledby="who"><h2 id="who" className="font-serif text-2xl text-primary">Who it may suit</h2><List items={t.suitableFor} /></section>
          <section aria-labelledby="what"><h2 id="what" className="font-serif text-2xl text-primary">What happens during the session</h2>
            <ol className="mt-3 list-decimal space-y-1 pl-5">{t.sessionSteps.map((s) => <li key={s}>{s}</li>)}</ol></section>
          <section aria-labelledby="prep"><h2 id="prep" className="font-serif text-2xl text-primary">Preparation</h2><List items={t.preparation} /></section>
          <section aria-labelledby="safe"><h2 id="safe" className="flex items-center gap-2 font-serif text-2xl text-primary"><AlertTriangle aria-hidden className="h-6 w-6 text-clay" /> Safety and contraindications</h2><List items={t.safety} /></section>
        </div>
        <aside className="space-y-4">
          <Card>
            <h2 className="flex items-center gap-2 font-serif text-xl text-primary"><Clock aria-hidden className="h-5 w-5" /> Duration and course</h2>
            <p className="mt-2"><strong>Session:</strong> {t.duration}</p>
            <p className="mt-1"><strong>Typical course:</strong> {t.course}</p>
            <p className="mt-3"><strong>Pricing:</strong> {t.price ?? "Request pricing"}</p>
            <p className="mt-3 text-sm text-ink/80">Available at: {locations.filter((l) => t.locationIds.includes(l.id)).map((l) => l.city).join(", ")}</p>
            <ButtonLink href={`/book?treatment=${t.slug}`} className="mt-4 w-full">{t.price ? "Book this treatment" : "Request pricing & book"}</ButtonLink>
          </Card>
        </aside>
      </Container>
      <Container className="space-y-12 pb-8">
        {doctors.length > 0 && <section aria-labelledby="rd"><h2 id="rd" className="mb-4 font-serif text-2xl text-primary">Related doctors</h2>
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{doctors.map((d) => <li key={d.slug}><DoctorCard doctor={d} location={locations.find((l) => l.id === d.locationId)} /></li>)}</ul></section>}
        {articles.length > 0 && <section aria-labelledby="ra"><h2 id="ra" className="mb-4 font-serif text-2xl text-primary">Related articles</h2>
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{articles.map((a) => <li key={a.slug}><ArticleCard article={a} /></li>)}</ul></section>}
      </Container>
      <BookingCTA href={`/book?treatment=${t.slug}`} />
    </>
  );
}
