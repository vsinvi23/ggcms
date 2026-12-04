import type { MetadataRoute } from "next";
export const dynamic = "force-static";
import { clinic } from "@/lib/data/clinic";
import { getArticles, getConditions, getDoctors, getTreatments } from "@/lib/data";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [doctors, treatments, conditions, articles] = await Promise.all([getDoctors(), getTreatments(), getConditions(), getArticles()]);
  const base = clinic.siteUrl.replace(/\/$/, "");
  const statics = ["", "/about", "/doctors", "/treatments", "/conditions", "/articles", "/book", "/contact", "/faq", "/privacy-policy", "/terms"];
  return [
    ...statics.map((p) => ({ url: `${base}${p}` })),
    ...doctors.map((d) => ({ url: `${base}/doctors/${d.slug}` })),
    ...treatments.map((t) => ({ url: `${base}/treatments/${t.slug}` })),
    ...conditions.map((c) => ({ url: `${base}/conditions/${c.slug}` })),
    ...articles.map((a) => ({ url: `${base}/articles/${a.slug}`, lastModified: a.updatedAt })),
  ];
}
