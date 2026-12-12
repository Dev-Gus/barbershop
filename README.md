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

## Dependency verification — 2026-12-11

The lockfile pins the transitive build dependency `source-map-js` to 1.2.2
(previously 1.2.1), within `@tailwindcss/node`'s existing `^1.2.1` range.
[GHSA-68fv-2mgg-jv7q](https://github.com/advisories/GHSA-68fv-2mgg-jv7q)
affects versions `>=1.0.0 <1.2.2`; the
[1.2.2 release](https://github.com/7rulnik/source-map-js/releases/tag/v1.2.2)
fixes denial of service from malicious indexed source maps. Exposure here is in
Tailwind's build tooling, not the shipped browser JavaScript. No direct
dependencies or other locked packages changed.

Verification: `npm ci --no-audit --no-fund`, repeated `npm run build`,
`npm audit` (zero vulnerabilities), script syntax checks, and local Chrome smoke
checks at 390px and 1280px passed. Menu transitions, gallery keyboard/focus and
pointer interaction, reduced motion, deferred map loading, image/font loading,
and simulated preview CSP behavior were checked. Generated CSS and JavaScript
were byte-identical to the pre-patch build and across repeated builds:

- `src/output.css` SHA-256: `9f3197b0f507887bdb885cd5ea98cacb7346f10e8c939c35d5423a882961a7cf`
- `src/main.min.js` SHA-256: `bc962c6ae6b1ed776654b395e7f88de7fd7c426292d4df4391cd04e105379237`

Hosted deployment behavior was not tested. No additional Lighthouse series was
run for this build-tool-only patch. The preview CSP still blocks hCaptcha;
booking-form integration requires its separately reviewed policy change.
