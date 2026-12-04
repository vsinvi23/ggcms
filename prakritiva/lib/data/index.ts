/**
 * Content repository. Components and pages only call these async functions.
 * To move to a CMS (Sanity, Contentful, Strapi, DB), reimplement the bodies here
 * and keep the signatures and the types in /types unchanged.
 */
import type { Article, Condition, Doctor, FAQ, ClinicLocation, Testimonial, Treatment } from "@/types";
import { articles, articleCategories } from "./articles";
import { conditions } from "./conditions";
import { testimonials, faqs } from "./content";
import { doctors } from "./doctors";
import { locations } from "./clinic";
import { treatments } from "./treatments";

export { clinic } from "./clinic";
export { articleCategories };

const pick = <T extends { slug: string }>(list: T[], slugs: string[]): T[] =>
  slugs.map((s) => list.find((i) => i.slug === s)).filter((i): i is T => Boolean(i));

export async function getDoctors(): Promise<Doctor[]> { return doctors; }
export async function getDoctor(slug: string): Promise<Doctor | undefined> { return doctors.find((d) => d.slug === slug); }
export async function getDoctorsBySlugs(slugs: string[]): Promise<Doctor[]> { return pick(doctors, slugs); }

export async function getTreatments(): Promise<Treatment[]> { return treatments; }
export async function getTreatment(slug: string): Promise<Treatment | undefined> { return treatments.find((t) => t.slug === slug); }
export async function getTreatmentsBySlugs(slugs: string[]): Promise<Treatment[]> { return pick(treatments, slugs); }

export async function getConditions(): Promise<Condition[]> { return conditions; }
export async function getCondition(slug: string): Promise<Condition | undefined> { return conditions.find((c) => c.slug === slug); }

export async function getArticles(): Promise<Article[]> {
  return [...articles].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}
export async function getArticle(slug: string): Promise<Article | undefined> { return articles.find((a) => a.slug === slug); }
export async function getArticlesBySlugs(slugs: string[]): Promise<Article[]> { return pick(articles, slugs); }

export async function getTestimonials(): Promise<Testimonial[]> { return testimonials; }
export async function getFaqs(): Promise<FAQ[]> { return faqs; }
export async function getLocations(): Promise<ClinicLocation[]> { return locations; }
export async function getLocation(id: string): Promise<ClinicLocation | undefined> { return locations.find((l) => l.id === id); }

/** Doctors treating a condition or offering a treatment — derived relations. */
export async function getDoctorsForTreatment(slug: string): Promise<Doctor[]> {
  return doctors.filter((d) => d.treatmentSlugs.includes(slug));
}
