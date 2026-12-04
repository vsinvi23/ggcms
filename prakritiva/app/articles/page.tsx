import { Container } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page-header";
import { ArticleListing } from "@/components/articles/article-listing";
import { BookingCTA } from "@/components/booking/booking-cta";
import { articleCategories, getArticles } from "@/lib/data";
import { buildMetadata } from "@/lib/utils/seo";

export const metadata = buildMetadata({
  title: "Ayurveda Articles",
  description: "Doctor-reviewed articles on digestion, sleep, skin, joint care, seasonal wellness and Panchakarma.",
  path: "/articles",
});

export default async function ArticlesPage() {
  const articles = await getArticles();
  return (
    <>
      <PageHeader crumbs={[{ name: "Articles", path: "/articles" }]} title="Articles" description="Educational reading from our Ayurvedic doctors." />
      <Container className="py-10"><ArticleListing articles={articles} categories={articleCategories} /></Container>
      <BookingCTA />
    </>
  );
}
