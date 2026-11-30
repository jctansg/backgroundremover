# Background Remover

Remove image backgrounds for free, right in your browser. Get a clean transparent PNG using an on-device AI model — no uploads, accounts, or watermarks.

**Live:** https://jctansg.github.io/backgroundremover/

## Features
- AI background removal with an on-device segmentation model
- Single-image mode with before/after result view
- Batch processing with per-file progress and result cards
- Enlarged before/after lightbox for inspecting results
- Download PNGs individually or all results as a ZIP (JSZip, local)
- Adaptive model selection (smaller quantized model on slow connections)
- Light/dark theme, share button, works offline (PWA)

## Languages
English, 中文, हिन्दी, Español, Français, Bahasa Indonesia, Português, Русский, العربية, 日本語, 한국어, Tiếng Việt — pick a language in the topbar.

## How it works
- Runs entirely in the browser; no backend, files never leave your device
- Background removal runs via `@imgly/background-removal` — the AI model downloads once (~176 MB for the full model, smaller quantized variant on slow connections), then runs locally
- No API keys required

## Run locally
Any static server from the repo root or this folder:
```bash
python3 -m http.server 8000
# → http://localhost:8000/backgroundremover/index.html
```

## Structure
```
backgroundremover/
├── index.html … vn.html   # one page per language
├── style.css              # all styles
├── app.js                 # application logic (ES module)
├── i18n.js                # dictionaries + t()/applyStaticI18n()
├── sw.js                  # service worker (PWA offline cache)
├── manifest.webmanifest   # PWA manifest
└── icon.svg / og-image.png
```

## License
MIT
