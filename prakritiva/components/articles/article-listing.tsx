"use client";

import { useState } from "react";
import { ArticleCard } from "./article-card";
import { Button } from "@/components/ui/primitives";
import type { Article } from "@/types";

const PAGE = 6;
const sel =
  "mt-1 w-full rounded-xl border border-primary/25 bg-white px-3 py-2.5 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold";

export function ArticleListing({ articles, categories }: { articles: Article[]; categories: string[] }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [shown, setShown] = useState(PAGE);

  const term = q.trim().toLowerCase();
  const filtered = articles.filter(
    (a) => (!cat || a.category === cat) && (!term || `${a.title} ${a.excerpt}`.toLowerCase().includes(term)),
  );
  const featured = !term && !cat ? articles.filter((a) => a.featured) : [];
  const visible = filtered.slice(0, shown);

  return (
    <div>
      {featured.length > 0 && (
        <section aria-labelledby="featured-articles" className="mb-12">
          <h2 id="featured-articles" className="mb-4 font-serif text-2xl text-primary">Featured</h2>
          <ul className="grid gap-6 md:grid-cols-2">{featured.map((a) => <li key={a.slug}><ArticleCard article={a} /></li>)}</ul>
        </section>
      )}
      <form role="search" aria-label="Search articles" className="grid gap-4 rounded-card border border-primary/10 bg-white p-5 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
        <div><label htmlFor="a-q" className="text-sm font-semibold text-primary">Search</label>
          <input id="a-q" type="search" value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE); }} placeholder="e.g. digestion" className={sel} /></div>
        <div><label htmlFor="a-cat" className="text-sm font-semibold text-primary">Category</label>
          <select id="a-cat" className={sel} value={cat} onChange={(e) => { setCat(e.target.value); setShown(PAGE); }}>
            <option value="">All categories</option>{categories.map((c) => <option key={c}>{c}</option>)}</select></div>
      </form>
      <h2 className="mb-4 mt-10 font-serif text-2xl text-primary">All articles</h2>
      <p className="mb-4 text-sm text-ink/80" role="status" aria-live="polite">{filtered.length} article{filtered.length === 1 ? "" : "s"}</p>
      {visible.length === 0 ? (
        <p className="rounded-card bg-white p-8 text-center">No articles found. Try a different search or category.</p>
      ) : (
        <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{visible.map((a) => <li key={a.slug}><ArticleCard article={a} /></li>)}</ul>
      )}
      {shown < filtered.length && (
        <div className="mt-8 text-center"><Button variant="secondary" onClick={() => setShown((n) => n + PAGE)}>Load more</Button></div>
      )}
    </div>
  );
}
