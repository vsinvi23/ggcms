# Sundar Arogyam — Ayurvedic Clinic Website

A standalone Next.js 14 (App Router) + TypeScript + Tailwind CSS site. It is fully self-contained: its own `package.json`, dependencies and content, with no dependency on any other project.

## Run

```bash
npm install
cp .env.example .env.local   # set NEXT_PUBLIC_SITE_URL
npm run dev                  # http://localhost:3000
npm run build              # static site written to out/
npm run typecheck
```

## Structure

- `app/` — routes (pages, `sitemap.ts`, `robots.ts`)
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

The site is fully static (no server). On submit, the validated request opens WhatsApp with the details prefilled. To post to a form service instead (Formspree, Getform, …), set `NEXT_PUBLIC_FORM_ENDPOINT` at build time.

## Deploy to GitHub Pages

The workflow `.github/workflows/deploy-prakritiva-pages.yml` builds `prakritiva/` as a static export and publishes it.

1. Repo **Settings → Pages → Source: GitHub Actions**.
2. Settings → Environments → github-pages: allow the `prakriti` branch to deploy.
3. Push to `prakriti` (or run the workflow manually). The site is served at `https://<owner>.github.io/<repo>/`.

Local test with the same sub-path:

```bash
NEXT_PUBLIC_BASE_PATH=/ggcms NEXT_PUBLIC_SITE_URL=http://localhost:8080/ggcms npm run build
npx serve out -l 8080   # then open /ggcms/ via a path-mapped server
```

The preview build sets `NEXT_PUBLIC_NOINDEX=true`. Remove it when you launch for real.

## Notes

- No guaranteed-cure claims; medical disclaimer in the footer and on condition and article pages.
- Testimonials are sample placeholders. Use only real, consented reviews.
