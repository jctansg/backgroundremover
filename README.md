# Background Remover

Remove image backgrounds for free, right in your browser. Get a clean transparent PNG using an on-device AI model — no uploads, accounts, or watermarks.

**Live:** https://jctansg.github.io/backgroundremover/

## Requirements
- Node.js `>=22.23.4`
- npm

## Commands
Run these from the project root:

```sh
npm install
npm run dev       # local dev server at localhost:4321/backgroundremover/
npm run build     # production build into dist/
npm run preview   # preview dist/ locally
npm run astro ... # run Astro CLI commands
```

The deployable site is the `dist/` directory. It is deployed at `https://jctansg.github.io/backgroundremover/`, so `astro.config.mjs` sets `site` and `base`.

## Features
- AI background removal with an on-device segmentation model
- Single-image mode with before/after result view
- Batch processing with per-file progress and result cards
- Enlarged before/after lightbox for inspecting results
- Download PNGs individually or all results as a ZIP (JSZip, local)
- Adaptive model selection (smaller quantized model on slow connections)
- Light/dark theme, share button, works offline (PWA)

## Languages
English lives at `/`; the other eleven languages get their own routes (`/zh/`, `/hi/`, `/es/`, `/fr/`, `/id/`, `/pt/`, `/ru/`, `/ar/`, `/ja/`, `/ko/`, `/vi/`). `vn` is the internal code; it maps to the ISO `vi` prefix. Pick a language from the language menu to switch. Arabic renders right-to-left. The list of languages is English, 中文, हिन्दी, Español, Français, Bahasa Indonesia, Português, Русский, العربية, 日本語, 한국어, Tiếng Việt.

- Runs entirely in the browser; no backend, files never leave your device
- Background removal runs via `@imgly/background-removal` — the AI model downloads once (~176 MB for the full model, smaller quantized variant on slow connections), then runs locally
- No API keys required

## Project structure
```text
src/
├── pageComponents/   Page body (BackgroundRemover.astro) and its CDN script tag
├── layouts/          Base HTML document and head metadata
├── lib/              i18n dictionaries, locale helpers, SEO, sitemap
├── pages/            Routes (/, /[locale]/), 404 and sitemap.xml endpoint
├── scripts/          Application logic (app.js)
├── styles/           Global CSS
├── data/             Per-language head copy and metadata (seo.js)
└── content.js        Site identity and canonical URL
public/
├── icon.svg
├── og-image.png
├── manifest.webmanifest
└── sw.js             Service worker (PWA offline cache)
```

All twelve routes share one page component, one stylesheet and the same application code; changing tool logic or a translation is a single-file edit that takes effect on every language. The page component keeps the JSZip CDN `<script>` tag in the head of the body markup.

## Updating content
- Site identity and canonical URL: `SITE` in `src/content.js`
- Languages and URL prefixes: `src/lib/locales.js`
- Translations: dictionaries in `src/lib/i18n.js`
- Per-language head copy and JSON-LD metadata: `SEO` and `JSONLD` in `src/data/seo.js`
- Page copy and markup: `src/pageComponents/BackgroundRemover.astro`
- Application logic: `src/scripts/app.js`
- Styles: `src/styles/global.css`
- Static files (icons, manifest, service worker, download payloads): `public/`

## Deployment
1. Run `npm run build`.
2. Upload the contents of `dist/` to the static host.
3. Confirm `SITE.url` in `src/content.js` and `base` in `astro.config.mjs` match the final public URL.

## License
MIT
