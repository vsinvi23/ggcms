import type { MetadataRoute } from "next";
export const dynamic = "force-static";
import { clinic } from "@/lib/data/clinic";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${clinic.siteUrl.replace(/\/$/, "")}/sitemap.xml`,
  };
}
