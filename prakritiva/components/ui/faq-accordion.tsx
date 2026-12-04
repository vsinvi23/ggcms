import { ChevronDown } from "lucide-react";
import type { FAQ } from "@/types";

export function FAQAccordion({ items }: { items: FAQ[] }) {
  return (
    <div className="divide-y divide-primary/10 rounded-card border border-primary/10 bg-surface">
      {items.map((f) => (
        <details key={f.id} className="group p-5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded font-semibold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
            {f.question}
            <ChevronDown aria-hidden className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <p className="mt-3 text-ink/85">{f.answer}</p>
        </details>
      ))}
    </div>
  );
}
