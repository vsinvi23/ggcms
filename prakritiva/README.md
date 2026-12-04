# Prakritiva — Ayurvedic Clinic Website

A standalone Next.js 14 (App Router) + TypeScript + Tailwind CSS site. It is fully self-contained: its own `package.json`, dependencies and content, with no dependency on any other project.

## Run

```bash
npm install
cp .env.example .env.local   # set NEXT_PUBLIC_SITE_URL
npm run dev                  # http://localhost:3000
npm run build && npm start   # production
npm run typecheck
```

## Structure

- `app/` — routes (pages, `sitemap.ts`, `robots.ts`, `api/appointments`)
- `components/` — `ui/`, `layout/`, `sections/`, `booking/`, `doctors/`, `treatments/`, `articles/`, `conditions/`
- `lib/data/` — mock content (TS) and the repository in `index.ts`
- `lib/utils/` — helpers and SEO/JSON-LD builders
- `types/` — shared TypeScript types
- `public/images/` — placeholder SVG artwork

## Replace mock data

All content lives in `lib/data/*.ts`. Pages never import those files directly; they call async functions in `lib/data/index.ts` (`getDoctors`, `getTreatment`, …). Edit the data files, or replace them as below.

Placeholders to replace before launch: doctor names, registration numbers, fees, phone/WhatsApp numbers, addresses, map embeds, imagery (swap `/images/*.svg` for real photos), sample testimonials (flagged `isPlaceholder`), and the draft Privacy/Terms text (needs legal review).

## Connect a CMS later (Sanity, Contentful, Strapi, DB)

1. Keep the types in `types/index.ts` as the contract (or map CMS responses into them).
2. Reimplement the functions in `lib/data/index.ts` to fetch from your CMS or database. Signatures stay the same, so no page or component changes.
3. Use `revalidate` or on-demand revalidation for fresh content.
4. Replace `SiteImage` internals with the CMS image URL, and allow its host in `next.config.mjs`.

## Booking form

`components/booking/booking-form.tsx` validates with Zod and React Hook Form. The server endpoint `app/api/appointments/route.ts` re-validates and is a stub. Add your CRM, email or database call where marked TODO. Add rate limiting and spam protection before launch.

## Notes

- No guaranteed-cure claims; medical disclaimer in the footer and on condition and article pages.
- Testimonials are sample placeholders. Use only real, consented reviews.
