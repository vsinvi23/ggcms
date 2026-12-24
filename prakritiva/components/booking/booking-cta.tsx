import { Phone } from "lucide-react";
import { ButtonLink, Container } from "@/components/ui/primitives";
import { clinic } from "@/lib/data/clinic";

export function BookingCTA({
  title = "Book a consultation with an Ayurvedic physician",
  description = "Share your concern. Our team will help you arrange an assessment and explain the next steps.",
  href = "/book",
}: { title?: string; description?: string; href?: string }) {
  return (
    <section aria-labelledby="booking-cta" className="py-12">
      <Container>
        <div className="leaf-bg-dark relative overflow-hidden rounded-card bg-primary p-8 text-white md:p-12">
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
