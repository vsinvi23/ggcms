import Link from "next/link";
import { Award, Leaf, MapPin, MessageCircle, Phone, ShieldCheck, Stethoscope, Clock } from "lucide-react";
import { conditionIcons as icons } from "@/components/conditions/icons";
import { ButtonLink, Card, Container, SectionHeading, SiteImage, Disclaimer } from "@/components/ui/primitives";
import { DoctorCard } from "@/components/doctors/doctor-card";
import { TreatmentCard } from "@/components/treatments/treatment-card";
import { ArticleCard } from "@/components/articles/article-card";
import { TestimonialCarousel } from "@/components/sections/testimonial-carousel";
import { BookingPanel } from "@/components/booking/booking-panel";
import { clinic, locations } from "@/lib/data/clinic";
import { getArticles, getConditions, getDoctors, getTestimonials, getTreatments } from "@/lib/data";
import { buildMetadata } from "@/lib/utils/seo";

export const metadata = buildMetadata({
  title: "Sundar Arogyam — Personalised Ayurvedic Care",
  description: "Consult experienced Ayurvedic doctors for Panchakarma, pain care, digestion, skin, stress, sleep, women's health and lifestyle disorders.",
  path: "/",
});


const approach = [
  { title: "Understand your prakriti", text: "A detailed consultation covering history, constitution, diet and routine.", image: "mortar", alt: "Mortar and pestle grinding herbs" },
  { title: "Personalised plan", text: "Diet, herbs and routine chosen for you, not a one-size-fits-all package.", image: "herbs", alt: "Tulsi, neem and turmeric herbs" },
  { title: "Supervised therapies", text: "Treatments such as Abhyanga, Shirodhara or Kizhi, guided by your doctor.", image: "therapy", alt: "Herbal poultices in a copper pan" },
  { title: "Review and balance", text: "Regular follow-ups to adjust the plan and support long-term wellbeing.", image: "lotus", alt: "Lotus flower on calm water" },
] as const;

const why = [
  { icon: Stethoscope, title: "Qualified doctors", text: "BAMS and MD Ayurveda practitioners who explain every step." },
  { icon: ShieldCheck, title: "Doctor-supervised therapies", text: "Every treatment is planned after consultation, never off the shelf." },
  { icon: Leaf, title: "Personalised plans", text: "Care is based on your constitution, routine and health history." },
  { icon: Award, title: "Honest guidance", text: "No miracle claims. Clear expectations, and results vary between people." },
];

export default async function HomePage() {
  const [conditions, treatments, doctors, testimonials, articles] = await Promise.all([
    getConditions(), getTreatments(), getDoctors(), getTestimonials(), getArticles(),
  ]);
  return (
    <>
      <section className="botanical-bg mandala-bg overflow-hidden">
        <Container className="grid items-center gap-10 py-14 md:py-20 lg:grid-cols-2">
          <div>
            <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-gold-700">Ayurvedic clinic · Varanasi</p>
            <h1 className="font-serif text-4xl font-semibold leading-tight text-primary md:text-6xl">Personalised Ayurvedic Care for Lasting Balance.</h1>
            <p className="mt-5 max-w-xl text-lg text-ink/85">
              Consult experienced Ayurvedic doctors for Panchakarma, pain care, digestion, skin, stress, sleep, women’s health, and lifestyle disorders.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/book" size="lg">Book Consultation</ButtonLink>
              <ButtonLink href="/treatments" variant="secondary" size="lg">Explore Treatments</ButtonLink>
            </div>
          </div>
          <div className="relative pb-10 pl-6 pr-2 lg:pl-10">
            <SiteImage name="herbs" alt="Illustration of fresh Ayurvedic herbs: tulsi, neem and turmeric" className="rounded-[2rem] shadow-soft" priority />
            <SiteImage name="oils" alt="Warm medicated oil in a copper vessel, as used in Shirodhara" className="absolute -bottom-0 left-0 w-40 rounded-2xl border-4 border-cream shadow-soft sm:w-48" sizes="200px" />
            <SiteImage name="lotus" alt="Lotus flower on calm water" className="absolute -right-0 top-6 hidden w-32 rounded-full border-4 border-cream shadow-soft sm:block" sizes="150px" />
          </div>
        </Container>
        <div className="border-y border-primary/10 bg-white/70">
          <Container>
            <dl className="grid grid-cols-2 gap-6 py-6 text-center md:grid-cols-4">
              {clinic.stats.map((s) => (
                <div key={s.label}><dt className="text-sm text-ink/80">{s.label}</dt><dd className="font-serif text-3xl font-semibold text-primary">{s.value}</dd></div>
              ))}
            </dl>
          </Container>
        </div>
      </section>

      <section className="py-16" aria-labelledby="approach-h">
        <Container>
          <SectionHeading eyebrow="Our Ayurvedic approach" title="How care works at Sundar Arogyam" description="A unhurried, step-by-step method rooted in classical Ayurveda." align="center" />
          <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {approach.map((s, i) => (
              <li key={s.title}>
                <Card className="h-full overflow-hidden p-0">
                  <SiteImage name={s.image} alt={s.alt} className="aspect-[3/2]" sizes="(min-width: 1024px) 25vw, 50vw" />
                  <div className="p-5">
                    <p className="text-sm font-semibold text-gold-700">Step {i + 1}</p>
                    <h3 className="font-serif text-xl font-semibold text-primary">{s.title}</h3>
                    <p className="mt-1 text-ink/85">{s.text}</p>
                  </div>
                </Card>
              </li>
            ))}
          </ol>
        </Container>
        <div className="divider mt-14" aria-hidden="true" />
      </section>

      <section className="leaf-bg py-16" aria-labelledby="conditions-h">
        <Container>
          <SectionHeading eyebrow="Conditions we support" title="Care for everyday health concerns" description="Educational overviews and doctors who can help." />
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {conditions.map((c) => {
              const Icon = icons[c.icon];
              return (
                <li key={c.slug}>
                  <Link href={`/conditions/${c.slug}`} className="block h-full">
                    <Card className="h-full transition-transform hover:-translate-y-1">
                      <Icon aria-hidden className="h-8 w-8 text-gold-700" />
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

      <section className="bg-sage-100/50 py-16">
        <Container>
          <SectionHeading eyebrow="Featured treatments" title="Therapies planned around you" />
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {treatments.slice(0, 3).map((t) => <li key={t.slug}><TreatmentCard treatment={t} /></li>)}
          </ul>
          <ButtonLink href="/treatments" variant="secondary" className="mt-8">View all treatments</ButtonLink>
        </Container>
      </section>

      <section className="py-16">
        <Container>
          <SectionHeading eyebrow="Meet our doctors" title="Experienced, approachable practitioners" />
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {doctors.slice(0, 3).map((d) => <li key={d.slug}><DoctorCard doctor={d} location={locations.find((l) => l.id === d.locationId)} /></li>)}
          </ul>
          <ButtonLink href="/doctors" variant="secondary" className="mt-8">View all doctors</ButtonLink>
        </Container>
      </section>

      <section className="leaf-bg-dark bg-primary py-16 text-white">
        <Container>
          <h2 className="font-serif text-3xl font-semibold md:text-4xl">Why choose Sundar Arogyam</h2>
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {why.map(({ icon: Icon, title, text }) => (
              <li key={title}><Icon aria-hidden className="h-8 w-8 text-gold" /><h3 className="mt-3 font-serif text-xl font-semibold">{title}</h3><p className="mt-1 text-white/85">{text}</p></li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="py-16">
        <Container className="max-w-3xl">
          <SectionHeading eyebrow="Patient experiences" title="What patients may share" align="center" />
          <TestimonialCarousel items={testimonials} />
          <p className="mt-4 text-center text-sm text-ink/75">Individual experiences differ and results vary. Reviews are not a promise of outcome.</p>
        </Container>
      </section>

      <section className="py-4">
        <Container>
          <SectionHeading eyebrow="Latest articles" title="Learn from our doctors" />
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {articles.slice(0, 3).map((a) => <li key={a.slug}><ArticleCard article={a} /></li>)}
          </ul>
        </Container>
      </section>

      <section id="book" className="py-16" aria-labelledby="book-h">
        <Container className="grid gap-10 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <h2 id="book-h" className="font-serif text-3xl font-semibold text-primary md:text-4xl">Book your consultation</h2>
            <ul className="mt-6 space-y-3 text-ink/90">
              <li><a href={clinic.phoneHref} className="flex items-center gap-2 whitespace-nowrap font-semibold"><Phone aria-hidden className="h-5 w-5" /> {clinic.phone}</a></li>
              <li><a href={clinic.whatsappHref} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 font-semibold"><MessageCircle aria-hidden className="h-5 w-5" /> Chat on WhatsApp</a></li>
              {locations.map((l) => (
                <li key={l.id} className="flex gap-2"><MapPin aria-hidden className="mt-1 h-5 w-5 shrink-0" /><span>{l.address}, {l.city}</span></li>
              ))}
              <li className="flex gap-2"><Clock aria-hidden className="mt-1 h-5 w-5 shrink-0" /><span>{locations[0]?.timings.join(" · ")}</span></li>
            </ul>
            <div className="mt-6 flex aspect-video items-center justify-center rounded-card border border-dashed border-primary/30 bg-white text-sm text-ink/70">Map placeholder — embed Google Maps here</div>
          </div>
          <div className="rounded-card border border-primary/10 bg-white p-6 shadow-soft lg:col-span-3"><BookingPanel /></div>
        </Container>
      </section>
      <Container className="pb-4"><Disclaimer /></Container>
    </>
  );
}
