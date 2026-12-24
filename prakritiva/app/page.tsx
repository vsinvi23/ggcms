import { Leaf, Phone, ShieldCheck, Sparkles } from "lucide-react";
import { ButtonLink, Card, Container, Disclaimer, SectionHeading, SiteImage } from "@/components/ui/primitives";
import { conditionIcons } from "@/components/conditions/icons";
import { TreatmentCard } from "@/components/treatments/treatment-card";
import { BookingCTA } from "@/components/booking/booking-cta";
import { BookingPanel } from "@/components/booking/booking-panel";
import { getConditions, getTreatments } from "@/lib/data";
import { clinic } from "@/lib/data/clinic";
import { buildMetadata } from "@/lib/utils/seo";
import Link from "next/link";

export const metadata = buildMetadata({
  title: "Sundar Arogyam: Ayurveda & Panchakarma Centre",
  description: "Individualised Ayurvedic consultation, Panchakarma and supportive therapies, and diet and lifestyle care for digestion, joints, skin, women's and men's health, fertility support, stress and sleep.",
  path: "/",
});

export default async function HomePage() {
  const [conditions, treatments] = await Promise.all([getConditions(), getTreatments()]);
  return (
    <>
      <section className="botanical-bg mandala-bg overflow-hidden">
        <Container className="grid items-center gap-10 py-14 md:py-20 lg:grid-cols-2">
          <div>
            <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-clay">Ayurveda & Panchakarma Centre</p>
            <h1 className="font-serif text-4xl font-semibold leading-tight text-primary md:text-6xl">Personalised Ayurvedic Care for Lasting Balance</h1>
            <p className="mt-5 max-w-xl text-lg text-ink/85">
              Individualised Ayurvedic consultation and traditional wellness therapies, with a focus on holistic assessment, healthy daily routines and patient education.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/book" size="lg">Book Consultation</ButtonLink>
              <ButtonLink href="/treatments" variant="secondary" size="lg">Explore Panchakarma</ButtonLink>
            </div>
            <p className="mt-6 flex items-center gap-2 text-sm text-ink/80"><Phone aria-hidden className="h-4 w-4 text-primary" /> Call <a className="whitespace-nowrap font-semibold underline" href={clinic.phoneHref}>{clinic.phone}</a></p>
          </div>
          <div className="relative">
            <SiteImage name="herbs" alt="Illustration of Ayurvedic herbs" className="rounded-[2rem] shadow-soft" priority />
            <SiteImage name="mortar" alt="Illustration of a mortar and pestle with herbs" className="absolute -bottom-6 -left-4 w-44 rounded-2xl border-4 border-cream shadow-soft sm:w-56" sizes="220px" />
          </div>
        </Container>
      </section>

      <section className="py-16" aria-labelledby="intro-h">
        <Container className="grid gap-10 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="Our approach" title="Healthy lifestyle first, with care tailored to you" />
            <p className="text-lg text-ink/90">{clinic.philosophy}</p>
          </div>
          <div className="space-y-5">
            <Card className="border-clay/20">
              <h3 className="flex items-center gap-2 font-serif text-xl font-semibold text-primary"><ShieldCheck aria-hidden className="h-5 w-5 text-trust" /> Our commitment to safe care</h3>
              <p className="mt-2 text-ink/85">{clinic.safeCare}</p>
            </Card>
            <Disclaimer />
          </div>
        </Container>
      </section>

      <section className="leaf-bg bg-sage-100/40 py-16" aria-labelledby="conditions-h">
        <Container>
          <SectionHeading eyebrow="Conditions we support" title="Care for common health concerns" description="Educational overviews and how a consultation may help. Select a condition to learn more." />
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {conditions.map((c) => {
              const Icon = conditionIcons[c.icon];
              return (
                <li key={c.slug}>
                  <Link href={`/conditions/${c.slug}`} className="block h-full rounded-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
                    <Card className="h-full transition-transform hover:-translate-y-1">
                      <Icon aria-hidden className="h-8 w-8 text-clay" />
                      <h3 className="mt-3 font-serif text-xl font-semibold text-primary">{c.name}</h3>
                      <p className="mt-1 text-sm text-ink/80">{c.summary}</p>
                    </Card>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Container>
      </section>

      <section className="py-16" aria-labelledby="therapy-h">
        <Container>
          <SectionHeading eyebrow="Panchakarma & supportive therapies" title="Therapies chosen after assessment" description="Each therapy is planned by a physician. Suitability and preparation vary, and not every therapy suits every person." />
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {treatments.slice(0, 6).map((t) => <li key={t.slug}><TreatmentCard treatment={t} /></li>)}
          </ul>
          <ButtonLink href="/treatments" variant="secondary" className="mt-8">View all {treatments.length} therapies</ButtonLink>
        </Container>
      </section>

      <section className="leaf-bg-dark bg-primary py-16 text-white" aria-labelledby="why-h">
        <Container>
          <h2 id="why-h" className="font-serif text-3xl font-semibold md:text-4xl">How your care works</h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Leaf, title: "Assessment", text: "An in-person review of your history, symptoms, routine and current medicines." },
              { icon: Sparkles, title: "Personal plan", text: "Diet, routine and, where suitable, therapies chosen for you." },
              { icon: ShieldCheck, title: "Supervised care", text: "Procedures are planned, monitored and explained by a qualified physician." },
              { icon: Leaf, title: "Review", text: "Follow-ups to see how you are doing and adjust the plan." },
            ].map(({ icon: Icon, title, text }, i) => (
              <li key={title}>
                <Icon aria-hidden className="h-8 w-8 text-gold" />
                <h3 className="mt-3 font-serif text-xl font-semibold">{i + 1}. {title}</h3>
                <p className="mt-1 text-white/85">{text}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section id="book" className="py-16" aria-labelledby="book-h">
        <Container className="grid gap-10 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <h2 id="book-h" className="font-serif text-3xl font-semibold text-primary md:text-4xl">Request an appointment</h2>
            <p className="mt-4 text-ink/85">Tell us a little about your concern and we will confirm a time with you.</p>
            <ul className="mt-6 space-y-3 text-ink/90">
              <li><a href={clinic.phoneHref} className="flex items-center gap-2 font-semibold"><Phone aria-hidden className="h-5 w-5" /> {clinic.phone}</a></li>
              <li>{clinic.address}</li>
              <li>{clinic.hours}</li>
            </ul>
          </div>
          <div className="rounded-card border border-primary/10 bg-white p-6 shadow-soft lg:col-span-3"><BookingPanel /></div>
        </Container>
      </section>
      <BookingCTA />
    </>
  );
}
