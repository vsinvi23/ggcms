import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, Globe, GraduationCap, IdCard, IndianRupee, MapPin, Video } from "lucide-react";
import { Badge, ButtonLink, Card, Container, JsonLd, SiteImage } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page-header";
import { TreatmentCard } from "@/components/treatments/treatment-card";
import { ArticleCard } from "@/components/articles/article-card";
import { TestimonialCard } from "@/components/sections/testimonial-card";
import { BookingCTA } from "@/components/booking/booking-cta";
import { getArticlesBySlugs, getConditions, getDoctor, getDoctors, getLocation, getTreatmentsBySlugs } from "@/lib/data";
import { clinic } from "@/lib/data/clinic";
import { absoluteUrl } from "@/lib/utils";
import { buildMetadata } from "@/lib/utils/seo";

type Props = { params: { slug: string } };

export async function generateStaticParams() {
  return (await getDoctors()).map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: Props) {
  const d = await getDoctor(params.slug);
  if (!d) return {};
  return buildMetadata({ title: `${d.name} — ${d.specializations[0]}`, description: d.bio, path: `/doctors/${d.slug}` });
}

export default async function DoctorPage({ params }: Props) {
  const d = await getDoctor(params.slug);
  if (!d) notFound();
  const [location, treatments, articles, allConditions] = await Promise.all([
    getLocation(d.locationId), getTreatmentsBySlugs(d.treatmentSlugs), getArticlesBySlugs(d.articleSlugs), getConditions(),
  ]);
  const conditions = allConditions.filter((c) => d.conditionSlugs.includes(c.slug));
  const physician = {
    "@context": "https://schema.org", "@type": "Physician", name: d.name, medicalSpecialty: d.specializations,
    description: d.bio, url: absoluteUrl(`/doctors/${d.slug}`, clinic.siteUrl),
    knowsLanguage: d.languages, ...(location ? { address: { "@type": "PostalAddress", streetAddress: location.address, addressLocality: location.city, addressCountry: "IN" } } : {}),
  };
  return (
    <>
      <JsonLd data={physician} />
      <PageHeader crumbs={[{ name: "Doctors", path: "/doctors" }, { name: d.name, path: `/doctors/${d.slug}` }]} title={d.name} description={d.qualification} />
      <Container className="grid gap-10 py-12 lg:grid-cols-3">
        <div><SiteImage name={d.image} alt={`Portrait placeholder of ${d.name}`} className="rounded-card shadow-soft" priority />
          <div className="mt-5 flex flex-wrap gap-2"><ButtonLink href={`/book?doctor=${d.slug}`}>Book with {d.name}</ButtonLink></div></div>
        <div className="space-y-8 lg:col-span-2">
          <p className="text-lg text-ink/90">{d.bio}</p>
          <Card>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div className="flex gap-2"><IdCard aria-hidden className="mt-1 h-5 w-5 text-gold-700" /><div><dt className="text-sm text-ink/70">Registration number</dt><dd>{d.registrationNumber}</dd></div></div>
              <div className="flex gap-2"><Calendar aria-hidden className="mt-1 h-5 w-5 text-gold-700" /><div><dt className="text-sm text-ink/70">Experience</dt><dd>{d.yearsExperience} years</dd></div></div>
              <div className="flex gap-2"><IndianRupee aria-hidden className="mt-1 h-5 w-5 text-gold-700" /><div><dt className="text-sm text-ink/70">Consultation fee</dt><dd>{d.consultationFee}</dd></div></div>
              <div className="flex gap-2"><Globe aria-hidden className="mt-1 h-5 w-5 text-gold-700" /><div><dt className="text-sm text-ink/70">Languages</dt><dd>{d.languages.join(", ")}</dd></div></div>
              <div className="flex gap-2"><Video aria-hidden className="mt-1 h-5 w-5 text-gold-700" /><div><dt className="text-sm text-ink/70">Consultation</dt><dd>{d.modes.includes("online") ? "In-clinic and online consultation available" : "In-clinic only"}</dd></div></div>
              {location && <div className="flex gap-2"><MapPin aria-hidden className="mt-1 h-5 w-5 text-gold-700" /><div><dt className="text-sm text-ink/70">Clinic</dt><dd>{location.name}, {location.address}, {location.city}</dd></div></div>}
            </dl>
          </Card>
          <section aria-labelledby="spec-h"><h2 id="spec-h" className="font-serif text-2xl text-primary">Specializations</h2>
            <div className="mt-3 flex flex-wrap gap-2">{d.specializations.map((s) => <Badge key={s}>{s}</Badge>)}</div></section>
          <section aria-labelledby="cond-h"><h2 id="cond-h" className="font-serif text-2xl text-primary">Conditions treated</h2>
            <ul className="mt-3 list-disc space-y-1 pl-5">{conditions.map((c) => <li key={c.slug}><Link className="underline" href={`/conditions/${c.slug}`}>{c.name}</Link></li>)}</ul></section>
          <section aria-labelledby="edu-h"><h2 id="edu-h" className="flex items-center gap-2 font-serif text-2xl text-primary"><GraduationCap aria-hidden /> Education</h2>
            <ul className="mt-3 list-disc space-y-1 pl-5">{d.education.map((e) => <li key={e}>{e}</li>)}</ul></section>
          <section aria-labelledby="avail-h"><h2 id="avail-h" className="font-serif text-2xl text-primary">Availability</h2>
            <ul className="mt-3 list-disc space-y-1 pl-5">{d.availability.map((a) => <li key={a}>{a}</li>)}</ul></section>
          <section aria-labelledby="rev-h"><h2 id="rev-h" className="font-serif text-2xl text-primary">Patient reviews</h2>
            {d.reviews.length ? <div className="mt-3 grid gap-4">{d.reviews.map((r) => <TestimonialCard key={r.id} testimonial={r} />)}</div> : <p className="mt-3 text-ink/80">No reviews published yet.</p>}
            <p className="mt-2 text-sm text-ink/70">Individual experiences differ; results vary.</p></section>
        </div>
      </Container>
      <Container className="space-y-12 pb-8">
        {treatments.length > 0 && <section aria-labelledby="rt-h"><h2 id="rt-h" className="mb-4 font-serif text-2xl text-primary">Related treatments</h2>
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{treatments.map((t) => <li key={t.slug}><TreatmentCard treatment={t} /></li>)}</ul></section>}
        {articles.length > 0 && <section aria-labelledby="ra-h"><h2 id="ra-h" className="mb-4 font-serif text-2xl text-primary">Related articles</h2>
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{articles.map((a) => <li key={a.slug}><ArticleCard article={a} /></li>)}</ul></section>}
      </Container>
      <BookingCTA href={`/book?doctor=${d.slug}`} title={`Book with ${d.name}`} />
    </>
  );
}
