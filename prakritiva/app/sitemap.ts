import type { MetadataRoute } from "next";
import { clinic } from "@/lib/data/clinic";
import { getConditions, getTreatments } from "@/lib/data";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [treatments, conditions] = await Promise.all([getTreatments(), getConditions()]);
  const base = clinic.siteUrl.replace(/\/$/, "");
  const statics = ["", "/about", "/conditions", "/treatments", "/book", "/contact", "/faq", "/privacy-policy", "/terms"];
  return [
    ...statics.map((p) => ({ url: `${base}${p}` })),
    ...conditions.map((c) => ({ url: `${base}/conditions/${c.slug}` })),
    ...treatments.map((t) => ({ url: `${base}/treatments/${t.slug}` })),
  ];
}
