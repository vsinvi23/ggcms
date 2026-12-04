import { Phone } from "lucide-react";
import { ButtonLink, Container, SiteImage } from "@/components/ui/primitives";
import { clinic } from "@/lib/data/clinic";

export function BookingCTA({
  title = "Speak to an Ayurvedic Doctor",
  description = "Share your concern and our team will help you choose the right doctor and time.",
  href = "/book",
}: { title?: string; description?: string; href?: string }) {
  return (
    <section aria-labelledby="booking-cta" className="py-12">
      <Container>
        <div className="leaf-bg-dark relative overflow-hidden rounded-card bg-primary p-8 text-white md:p-12">
          <SiteImage name="diya" alt="Lit diya lamp" className="absolute inset-y-0 right-0 hidden aspect-auto w-1/3 opacity-60 [mask-image:linear-gradient(to_left,black,transparent)] md:block" sizes="33vw" />
          <h2 id="booking-cta" className="relative font-serif text-3xl font-semibold">{title}</h2>
          <p className="relative mt-2 max-w-xl text-white/90">{description}</p>
          <div className="relative mt-6 flex flex-wrap gap-3">
            <ButtonLink href={href} variant="gold">Book Consultation</ButtonLink>
            <ButtonLink href={clinic.phoneHref} variant="secondary"><Phone aria-hidden className="h-4 w-4" /> Call Now</ButtonLink>
          </div>
        </div>
      </Container>
    </section>
  );
}
