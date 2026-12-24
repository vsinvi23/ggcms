import Link from "next/link";
import { Card, Container, Disclaimer } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page-header";
import { BookingCTA } from "@/components/booking/booking-cta";
import { conditionIcons } from "@/components/conditions/icons";
import { getConditions } from "@/lib/data";
import { buildMetadata } from "@/lib/utils/seo";

export const metadata = buildMetadata({
  title: "Conditions We Support",
  description: "Educational overviews of health concerns where Ayurvedic consultation may help: infertility support, digestion, joints, skin, metabolic health, women's and men's health, respiratory and sleep.",
  path: "/conditions",
});

export default async function ConditionsPage() {
  const conditions = await getConditions();
  return (
    <>
      <PageHeader crumbs={[{ name: "Conditions", path: "/conditions" }]} title="Conditions We Support" description="Learn how an Ayurvedic consultation approaches common health concerns." />
      <Container className="py-10">
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {conditions.map((c) => {
            const Icon = conditionIcons[c.icon];
            return (
              <li key={c.slug}>
                <Link href={`/conditions/${c.slug}`} className="block h-full rounded-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
                  <Card className="h-full transition-transform hover:-translate-y-1">
                    <Icon aria-hidden className="h-8 w-8 text-clay" />
                    <h2 className="mt-3 font-serif text-xl font-semibold text-primary">{c.name}</h2>
                    <p className="mt-1 text-sm text-ink/80">{c.summary}</p>
                  </Card>
                </Link>
              </li>
            );
          })}
        </ul>
        <Disclaimer className="mt-10" />
      </Container>
      <BookingCTA />
    </>
  );
}
