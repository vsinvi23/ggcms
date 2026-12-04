import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { Container, SectionHeading } from "@/components/ui/primitives";

export function PageHeader({
  crumbs, title, description, eyebrow,
}: { crumbs: { name: string; path: string }[]; title: string; description?: string; eyebrow?: string }) {
  return (
    <>
      <Breadcrumbs items={crumbs} />
      <div className="botanical-bg mandala-bg overflow-hidden border-b border-primary/10 pb-4 pt-12">
        <Container>
          <SectionHeading as="h1" eyebrow={eyebrow} title={title} description={description} />
        </Container>
      </div>
    </>
  );
}
