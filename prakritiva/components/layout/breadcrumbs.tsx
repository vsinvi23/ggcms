import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Container, JsonLd } from "@/components/ui/primitives";
import { breadcrumbJsonLd } from "@/lib/utils/seo";

export function Breadcrumbs({ items }: { items: { name: string; path: string }[] }) {
  const all = [{ name: "Home", path: "/" }, ...items];
  return (
    <nav aria-label="Breadcrumb" className="border-b border-primary/10 bg-white/60">
      <JsonLd data={breadcrumbJsonLd(all)} />
      <Container>
        <ol className="flex flex-wrap items-center gap-1 py-3 text-sm text-ink/80">
          {all.map((it, i) => (
            <li key={it.path} className="flex items-center gap-1">
              {i > 0 && <ChevronRight aria-hidden className="h-4 w-4" />}
              {i === all.length - 1 ? (
                <span aria-current="page" className="font-semibold text-primary">{it.name}</span>
              ) : (
                <Link href={it.path} className="underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">{it.name}</Link>
              )}
            </li>
          ))}
        </ol>
      </Container>
    </nav>
  );
}
