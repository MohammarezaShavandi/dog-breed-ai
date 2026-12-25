# PawLens frontend

React 18 + TypeScript + Tailwind CSS 3 + Framer Motion + React Router + Lucide, built with Vite.

## Run
Requires Node.js (current LTS).
```powershell
cd frontend
copy .env.example .env        # VITE_API_BASE_URL=http://localhost:8000
npm install
npm run dev                   # http://localhost:5173  (the backend must be running on :8000)
npm run build                 # type-checks, then builds to dist/
```
Status: the original code and the second-round changes (breed pages, animations, About me, SEO) have been type-checked against stub declarations but **never built or opened in a browser**; if `npm install`, `npm run build`
or a page fails, send me the full error. Dependency versions in `package.json` were written from memory and are not verified.

## Languages (English / Persian)
* English lives at `/`, Persian at `/fa/` (same paths, `/fa` prefix). The navbar toggle opens the same page in the other language and remembers the choice; a first-time visitor whose browser is Persian sees a small banner (in Persian) instead of a forced redirect.
* **UI text:** `src/i18n/en.json` and `src/i18n/fa.json`. Both files must have identical keys and identical `{placeholders}`. Add a string to both files and TypeScript will then accept `t('your.key')`; a typo in a key is a compile error. `npm run check:i18n` (also run by `npm run build`) fails on a missing key, a placeholder mismatch or an untranslated Persian value.
* **Breed text:** `ai_model/breed_data/breeds.psv` (English) and `breeds_fa.psv` (Persian), built into `src/data/breeds.json` by `python -m breed_data.build_breeds`.
* **Layout in right-to-left:** use logical Tailwind classes (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`) and `rtl:` variants, never `ml-`, `mr-`, `left-`, `right-`. Arrow icons get `rtl:-scale-x-100`.
* The Persian was written by the project assistant, not by a native editor: have a Persian speaker review tone and terminology before publishing.

## Make it yours
* **Breed photos (all 120) and home-page photos:** run the picker once (see `../ai_model/README.md`, "Breed photos"). It chooses a photo per breed
  from your local Stanford Dogs copy and writes `public/breeds/<slug>.jpg` and `public/images/hero-dog.jpg`, `dog-2.jpg`, `dog-3.jpg`.
  Until you do, tiles show the breed name instead of a photo. Replace any single photo by dropping a file with the same name.
* **Breed profiles:** `ai_model/breed_data/breeds.psv` (origin, size, temperament, looks, living with one, description) is the source;
  `python -m breed_data.build_breeds` regenerates `src/data/breeds.json` and fails if the list differs from the model's labels.
* **About me page:** fill in `src/config/profile.ts`. Empty fields are hidden; Persian text is supported. Add your photo to `public/images/`.
* `src/config/site.ts`: GitHub URL and image paths.

## SEO
* Per-page `<title>`, description, canonical, `hreflang` and Open Graph/Twitter tags are set at runtime for each language (`src/seo/pages.json` is the single source).
* `npm run build` also runs `scripts/generate-seo.mjs`, which writes a static HTML shell for all 252 routes (6 pages + 120 breeds, in English and in Persian with `lang="fa" dir="rtl"`) with real text
  for crawlers that do not run JavaScript, plus `sitemap.xml` (with language alternates) and `robots.txt`. `public/og-default.png` is the default share image: replace it with your own design. **Set `VITE_SITE_URL`** (for example in Vercel's environment
  variables) or canonical links and the sitemap are skipped.
* Breed pages (`/breeds/<slug>`) are the long-tail pages: unique title, description and breadcrumb data each.
* Rankings cannot be promised. After deploying, submit `sitemap.xml` in Google Search Console and check the result with a rich-result/URL inspection test.

## Animations
Framer Motion: staggered hero headline, hero photo parallax, page transitions, scroll progress bar, count-up statistics, animated confidence ring,
spring nav indicator, breed photo marquee (CSS). Everything respects "reduce motion" (`MotionConfig reducedMotion="user"` plus a CSS fallback).

## Structure
```
src/pages/        Home, Detect, Breeds, BreedDetail, Model, About, AboutMe, NotFound (lazy-loaded)
src/components/   Navbar, Footer, DropZone, ResultPanel, ConfidenceBars, LineChart, ArchitectureFlow, ... and ui/ primitives
src/hooks/        usePrediction (state machine), useApiResource (+cache), useApi (health/breeds/report), usePageMeta
src/services/     api.ts (the only place that calls fetch)
src/types/api.ts  TypeScript mirror of the backend schemas and of model_report.json
```
Where the numbers come from: the Model page and the home page highlights read `GET /api/model/report`; nothing on the site is hardcoded
except qualitative explanations. Missing values render as "Not provided".

## Deploy (Vercel)
Import the repo, set the root directory to `frontend`, set `VITE_API_BASE_URL` to your deployed backend URL, and add that Vercel origin to the
backend's `DOGAI_CORS_ORIGINS`. `vercel.json` already rewrites all routes to `index.html`.

`npm run build` = type-check, `vite build`, then the SEO step. The SEO script was tested on a synthetic `dist`, not on a real Vite build. Right-to-left layout and all animations were never viewed in a browser by the author of this code.
