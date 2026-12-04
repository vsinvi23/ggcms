import { notFound } from "next/navigation";
import { Container, Disclaimer } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page-header";
import { TreatmentCard } from "@/components/treatments/treatment-card";
import { DoctorCard } from "@/components/doctors/doctor-card";
import { ArticleCard } from "@/components/articles/article-card";
import { BookingCTA } from "@/components/booking/booking-cta";
import { getArticlesBySlugs, getCondition, getConditions, getDoctorsBySlugs, getLocations, getTreatmentsBySlugs } from "@/lib/data";
import { buildMetadata } from "@/lib/utils/seo";

type Props = { params: { slug: string } };

export async function generateStaticParams() {
  return (await getConditions()).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props) {
  const c = await getCondition(params.slug);
  if (!c) return {};
  return buildMetadata({ title: c.name, description: c.summary, path: `/conditions/${c.slug}` });
}

export default async function ConditionPage({ params }: Props) {
  const c = await getCondition(params.slug);
  if (!c) notFound();
  const [treatments, doctors, articles, locations] = await Promise.all([
    getTreatmentsBySlugs(c.treatmentSlugs), getDoctorsBySlugs(c.doctorSlugs), getArticlesBySlugs(c.articleSlugs), getLocations(),
  ]);
  return (
    <>
      <PageHeader crumbs={[{ name: "Conditions", path: "/conditions" }, { name: c.name, path: `/conditions/${c.slug}` }]} title={c.name} description={c.summary} />
      <Container className="space-y-12 py-12">
        <Disclaimer />
        <div className="grid gap-10 md:grid-cols-2">
          <section aria-labelledby="sym"><h2 id="sym" className="font-serif text-2xl text-primary">Symptoms and common concerns</h2>
            <ul className="mt-3 list-disc space-y-1 pl-5">{c.symptoms.map((s) => <li key={s}>{s}</li>)}</ul></section>
          <section aria-labelledby="app"><h2 id="app" className="font-serif text-2xl text-primary">How Ayurvedic consultation approaches this</h2>
            <p className="mt-3 text-ink/90">{c.approach}</p></section>
        </div>
        <section aria-labelledby="tr"><h2 id="tr" className="mb-4 font-serif text-2xl text-primary">Relevant treatments</h2>
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{treatments.map((t) => <li key={t.slug}><TreatmentCard treatment={t} /></li>)}</ul></section>
        <section aria-labelledby="dr"><h2 id="dr" className="mb-4 font-serif text-2xl text-primary">Relevant doctors</h2>
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{doctors.map((d) => <li key={d.slug}><DoctorCard doctor={d} location={locations.find((l) => l.id === d.locationId)} /></li>)}</ul></section>
        {articles.length > 0 && <section aria-labelledby="ar"><h2 id="ar" className="mb-4 font-serif text-2xl text-primary">Related articles</h2>
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{articles.map((a) => <li key={a.slug}><ArticleCard article={a} /></li>)}</ul></section>}
      </Container>
      <BookingCTA />
    </>
  );
}
