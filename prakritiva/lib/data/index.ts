/**
 * Content repository. Pages and components only call these functions.
 * To move to a CMS (Sanity, Contentful, Strapi, DB), reimplement the bodies here
 * and keep the signatures and the types in /types unchanged.
 */
import type { Condition, FAQ, Treatment } from "@/types";
import { conditions } from "./conditions";
import { treatments } from "./treatments";
import { faqs } from "./clinic";

export { clinic } from "./clinic";

export async function getConditions(): Promise<Condition[]> { return conditions; }
export async function getCondition(slug: string): Promise<Condition | undefined> { return conditions.find((c) => c.slug === slug); }
export async function getTreatments(): Promise<Treatment[]> { return treatments; }
export async function getTreatment(slug: string): Promise<Treatment | undefined> { return treatments.find((t) => t.slug === slug); }
export async function getTreatmentsBySlugs(slugs: string[]): Promise<Treatment[]> {
  return slugs.map((s) => treatments.find((t) => t.slug === s)).filter((t): t is Treatment => Boolean(t));
}
export async function getFaqs(): Promise<FAQ[]> { return faqs; }
