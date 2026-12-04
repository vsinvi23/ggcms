import Link from "next/link";
import { Clock } from "lucide-react";
import { Badge, ButtonLink, Card, SiteImage } from "@/components/ui/primitives";
import type { Treatment } from "@/types";

export function TreatmentCard({ treatment }: { treatment: Treatment }) {
  return (
    <Card className="flex h-full flex-col overflow-hidden p-0">
      <SiteImage name={treatment.image} alt={`${treatment.name} treatment illustration`} />
      <div className="flex flex-1 flex-col p-6">
        <Badge className="w-fit">{treatment.category}</Badge>
        <h3 className="mt-3 font-serif text-2xl font-semibold text-primary">
          <Link href={`/treatments/${treatment.slug}`}>{treatment.name}</Link>
        </h3>
        <p className="text-sm text-clay">{treatment.sanskritName}</p>
        <p className="mt-2 flex-1 text-ink/85">{treatment.summary}</p>
        <p className="mt-3 flex items-center gap-2 text-sm text-ink/80"><Clock aria-hidden className="h-4 w-4" /> {treatment.duration}</p>
        <ButtonLink href={`/treatments/${treatment.slug}`} variant="secondary" size="sm" className="mt-4 w-fit">Learn more</ButtonLink>
      </div>
    </Card>
  );
}
