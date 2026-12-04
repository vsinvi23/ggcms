import { notFound } from "next/navigation";
import { Badge, Container, Disclaimer, JsonLd, SiteImage } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page-header";
import { TreatmentCard } from "@/components/treatments/treatment-card";
import { DoctorCard } from "@/components/doctors/doctor-card";
import { BookingCTA } from "@/components/booking/booking-cta";
import { getArticle, getArticles, getDoctorsBySlugs, getLocations, getTreatmentsBySlugs } from "@/lib/data";
import { clinic } from "@/lib/data/clinic";
import { absoluteUrl, formatDate } from "@/lib/utils";
import { buildMetadata } from "@/lib/utils/seo";

type Props = { params: { slug: string } };

export async function generateStaticParams() {
  return (await getArticles()).map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: Props) {
  const a = await getArticle(params.slug);
  if (!a) return {};
  return buildMetadata({ title: a.title, description: a.excerpt, path: `/articles/${a.slug}` });
}

export default async function ArticlePage({ params }: Props) {
  const a = await getArticle(params.slug);
  if (!a) notFound();
  const [treatments, doctors, locations] = await Promise.all([getTreatmentsBySlugs(a.treatmentSlugs), getDoctorsBySlugs(a.doctorSlugs), getLocations()]);
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Article", headline: a.title, description: a.excerpt,
    datePublished: a.publishedAt, dateModified: a.updatedAt, author: { "@type": "Person", name: a.authorName },
    publisher: { "@type": "Organization", name: clinic.name }, mainEntityOfPage: absoluteUrl(`/articles/${a.slug}`, clinic.siteUrl),
  };
  return (
    <>
      <JsonLd data={jsonLd} />
      <PageHeader crumbs={[{ name: "Articles", path: "/articles" }, { name: a.title, path: `/articles/${a.slug}` }]} title={a.title} description={a.excerpt} />
      <Container className="grid gap-10 py-12 lg:grid-cols-4">
        <article className="lg:col-span-3">
          <SiteImage name={a.image} alt={`Featured illustration for ${a.title}`} className="rounded-card" priority />
          <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-ink/80">
            <Badge>{a.category}</Badge>
            <span>By {a.authorName}, {a.authorCredentials}</span>
            <span>Medically reviewed by {a.reviewedBy}</span>
          </div>
          <p className="mt-2 text-sm text-ink/70">Published {formatDate(a.publishedAt)} · Updated {formatDate(a.updatedAt)} · {a.readingMinutes} min read</p>
          <nav aria-label="Table of contents" className="mt-8 rounded-card border border-primary/10 bg-white p-5">
            <p className="font-serif text-xl text-primary">Contents</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5">{a.sections.map((s) => <li key={s.id}><a className="underline" href={`#${s.id}`}>{s.heading}</a></li>)}</ol>
          </nav>
          <div className="mt-8 space-y-8 text-lg leading-relaxed">
            {a.sections.map((s) => (
              <section key={s.id} id={s.id}><h2 className="font-serif text-2xl text-primary">{s.heading}</h2>
                {s.paragraphs.map((p) => <p key={p} className="mt-3">{p}</p>)}</section>
            ))}
          </div>
          <section aria-labelledby="refs" className="mt-10"><h2 id="refs" className="font-serif text-2xl text-primary">References</h2>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-base">{a.references.map((r) => <li key={r.label}>{r.url ? <a className="underline" href={r.url} target="_blank" rel="noopener noreferrer">{r.label}</a> : r.label}</li>)}</ul></section>
          <Disclaimer className="mt-8" />
        </article>
        <aside className="lg:col-span-1" />
      </Container>
      <Container className="space-y-12 pb-8">
        {treatments.length > 0 && <section aria-labelledby="rt"><h2 id="rt" className="mb-4 font-serif text-2xl text-primary">Related treatments</h2>
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{treatments.map((t) => <li key={t.slug}><TreatmentCard treatment={t} /></li>)}</ul></section>}
        {doctors.length > 0 && <section aria-labelledby="rd"><h2 id="rd" className="mb-4 font-serif text-2xl text-primary">Related doctors</h2>
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{doctors.map((d) => <li key={d.slug}><DoctorCard doctor={d} location={locations.find((l) => l.id === d.locationId)} /></li>)}</ul></section>}
      </Container>
      <BookingCTA title="Speak to an Ayurvedic Doctor" />
    </>
  );
}
