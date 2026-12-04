"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { TestimonialCard } from "./testimonial-card";
import type { Testimonial } from "@/types";

export function TestimonialCarousel({ items }: { items: Testimonial[] }) {
  const [i, setI] = useState(0);
  const go = (d: number) => setI((v) => (v + d + items.length) % items.length);
  const current = items[i];
  if (!current) return null;
  return (
    <div role="region" aria-roledescription="carousel" aria-label="Patient testimonials">
      <div aria-live="polite"><TestimonialCard testimonial={current} /></div>
      <div className="mt-4 flex items-center justify-between">
        <p className="text-sm text-ink/70">{i + 1} of {items.length}</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => go(-1)} aria-label="Previous testimonial" className="rounded-full border border-primary/30 bg-white p-2 text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"><ChevronLeft aria-hidden /></button>
          <button type="button" onClick={() => go(1)} aria-label="Next testimonial" className="rounded-full border border-primary/30 bg-white p-2 text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"><ChevronRight aria-hidden /></button>
        </div>
      </div>
    </div>
  );
}
