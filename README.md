# Barbero Maykol
Landing page — Barbero Maykol, Tacuarembó, Uruguay.

**Stack:** HTML + Tailwind CSS v4 (CLI) + Vanilla JS.

## Setup
npm install
npm run dev    # watch CSS and JavaScript (no preview server)
npm run build  # one-shot build

> `src/output.css` and `src/main.min.js` are generated and gitignored. Run `npm run build` after cloning before opening the site. Netlify builds with `npm run build` and publishes `src`.

Deploy Previews use `scripts/build-preview.mjs` to copy the build to
`.netlify-preview` and add a script policy allowing only `main.min.js` at the
preview and deploy permalink URLs. This prevents Netlify's injected review drawer
from forcing synchronous layout and loading its third-party app. Production and
ordinary local builds retain the existing `src` output and headers.

The fonts used in the first viewport are preloaded together to avoid repeated
late font swaps and layout passes. Their original files and face mappings remain
unchanged.
