import Link from "next/link";
import { Badge, Card, SiteImage } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";
import type { Article } from "@/types";

export function ArticleCard({ article }: { article: Article }) {
  return (
    <Card className="flex h-full flex-col overflow-hidden p-0">
      <SiteImage name={article.image} alt={`Illustration for ${article.title}`} />
      <div className="flex flex-1 flex-col p-6">
        <Badge className="w-fit">{article.category}</Badge>
        <h3 className="mt-3 font-serif text-2xl font-semibold text-primary">
          <Link href={`/articles/${article.slug}`}>{article.title}</Link>
        </h3>
        <p className="mt-2 flex-1 text-ink/85">{article.excerpt}</p>
        <p className="mt-3 text-sm text-ink/70">{formatDate(article.publishedAt)} · {article.readingMinutes} min read</p>
      </div>
    </Card>
  );
}
