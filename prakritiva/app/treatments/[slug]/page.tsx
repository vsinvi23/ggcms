import { notFound } from "next/navigation";
import { AlertTriangle, ShieldCheck } from "lucide-react";
import { ButtonLink, Card, Container, Disclaimer, JsonLd, SiteImage } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page-header";
import { BookingCTA } from "@/components/booking/booking-cta";
import { getTreatment, getTreatments } from "@/lib/data";
import { clinic } from "@/lib/data/clinic";
import { absoluteUrl } from "@/lib/utils";
import { asset } from "@/lib/utils/asset";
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

export default async function TreatmentPage({ params }: Props) {
  const t = await getTreatment(params.slug);
  if (!t) notFound();
  const jsonLd = {
    "@context": "https://schema.org", "@type": "MedicalTherapy", name: t.name, alternateName: t.sanskritName,
    description: t.summary, url: absoluteUrl(`/treatments/${t.slug}`, clinic.siteUrl),
  };
  return (
    <>
      <JsonLd data={jsonLd} />
      <PageHeader crumbs={[{ name: "Panchakarma", path: "/treatments" }, { name: t.name, path: `/treatments/${t.slug}` }]} title={t.name} eyebrow={t.sanskritName} description={t.summary} />
      <Container className="grid gap-8 py-12 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          {t.photo ? (
            <div className="overflow-hidden rounded-card shadow-soft">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={asset(t.photo)} alt={`Illustrative image: ${t.name}`} width={352} height={262} className="h-auto w-full" />
            </div>
          ) : (
            <SiteImage name={t.image} alt={`Illustration for ${t.name}`} className="rounded-card shadow-soft" />
          )}
          <p className="-mt-6 text-xs text-ink/70">Photos are illustrative and do not show a specific procedure at this clinic.</p>
          <p role="note" className="flex items-start gap-3 rounded-xl border border-trust/30 bg-trust/10 p-4">
            <ShieldCheck aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-trust" />
            <span><strong>Doctor-supervised treatment.</strong> This therapy is offered only after assessment by a qualified Ayurvedic physician.</span>
          </p>
          <section aria-labelledby="safe">
            <h2 id="safe" className="flex items-center gap-2 font-serif text-2xl text-primary"><AlertTriangle aria-hidden className="h-6 w-6 text-clay" /> Safety and suitability</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-ink/90">{t.safety.map((s) => <li key={s}>{s}</li>)}</ul>
          </section>
        </div>
        <aside>
          <Card>
            <h2 className="font-serif text-xl text-primary">At a glance</h2>
            <p className="mt-3"><strong>Category:</strong> {t.category}</p>
            <p className="mt-1"><strong>Typical duration:</strong> {t.duration}</p>
            <p className="mt-1 text-sm text-ink/80">Pricing is shared after assessment.</p>
            <ButtonLink href={`/book?treatment=${t.slug}`} className="mt-4 w-full">Request assessment</ButtonLink>
          </Card>
        </aside>
      </Container>
      <Container className="pb-8"><Disclaimer /></Container>
      <BookingCTA href={`/book?treatment=${t.slug}`} />
    </>
  );
}
