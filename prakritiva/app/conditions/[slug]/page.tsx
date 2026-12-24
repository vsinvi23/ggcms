import { notFound } from "next/navigation";
import Link from "next/link";
import { Card, Container, Disclaimer } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page-header";
import { TreatmentCard } from "@/components/treatments/treatment-card";
import { BookingCTA } from "@/components/booking/booking-cta";
import { getCondition, getConditions, getTreatmentsBySlugs } from "@/lib/data";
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
  const treatments = await getTreatmentsBySlugs(c.related);
  const allConditions = await getConditions();
  const relatedConditions = allConditions.filter((o) => o.slug !== c.slug && o.related.some((r) => r === c.slug) || (c.related.includes(o.slug) && o.slug !== c.slug));
  return (
    <>
      <PageHeader crumbs={[{ name: "Conditions", path: "/conditions" }, { name: c.name, path: `/conditions/${c.slug}` }]} title={c.name} description={c.summary} />
      <Container className="space-y-12 py-12">
        <div className="grid gap-8 md:grid-cols-2">
          <Card>
            <h2 className="font-serif text-2xl text-primary">Symptoms and common concerns</h2>
            <ul className="mt-3 list-disc space-y-1 pl-5">{c.concerns.map((s) => <li key={s}>{s}</li>)}</ul>
          </Card>
          <Card>
            <h2 className="font-serif text-2xl text-primary">How an Ayurvedic consultation approaches this</h2>
            <p className="mt-3 text-ink/90">{c.approach}</p>
            {c.disclaimer && <p className="mt-4 font-semibold text-clay">{c.disclaimer}</p>}
          </Card>
        </div>
        {treatments.length > 0 && (
          <section aria-labelledby="rt">
            <h2 id="rt" className="mb-4 font-serif text-2xl text-primary">Relevant therapies</h2>
            <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{treatments.map((t) => <li key={t.slug}><TreatmentCard treatment={t} /></li>)}</ul>
          </section>
        )}
        {relatedConditions.length > 0 && (<section aria-labelledby="rc"><h2 id="rc" className="mb-3 font-serif text-2xl text-primary">Related conditions</h2><ul className="flex flex-wrap gap-3">{relatedConditions.map((o) => <li key={o.slug}><Link className="rounded-pill border border-primary/30 px-4 py-2 text-sm font-semibold text-primary hover:bg-primary-50" href={`/conditions/${o.slug}`}>{o.name}</Link></li>)}</ul></section>)}
        <p className="text-sm text-ink/80">Looking for something else? See all <Link className="underline" href="/conditions">conditions we support</Link>.</p>
        <Disclaimer />
      </Container>
      <BookingCTA title={`Talk to a physician about ${c.name.toLowerCase()}`} />
    </>
  );
}
