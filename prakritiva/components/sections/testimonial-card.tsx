import { Quote } from "lucide-react";
import { Card } from "@/components/ui/primitives";
import type { Testimonial } from "@/types";

export function TestimonialCard({ testimonial }: { testimonial: Testimonial }) {
  return (
    <Card className="h-full">
      <Quote aria-hidden className="h-6 w-6 text-gold" />
      <blockquote className="mt-3 text-lg text-ink">{testimonial.quote}</blockquote>
      <p className="mt-4 font-semibold text-primary">{testimonial.name}</p>
      <p className="text-sm text-ink/70">{testimonial.location} · {testimonial.context}</p>
      {testimonial.isPlaceholder && <p className="mt-2 text-xs font-semibold text-clay">Sample content. Replace with a consented review.</p>}
    </Card>
  );
}
