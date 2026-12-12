# Barbero Maykol
Landing page — Barbero Maykol, Tacuarembó, Uruguay.

**Stack:** HTML + Tailwind CSS v4 (CLI) + Vanilla JS.

## Setup
npm install
npm run dev    # watch CSS and JavaScript (no preview server)
npm run build  # one-shot build

> `src/output.css` and `src/main.min.js` are generated and gitignored. Run `npm run build` after cloning before opening the site. Netlify builds with `npm run build` and publishes `src`.

Deploy Previews use `scripts/build-preview.mjs` to copy the build to
`.netlify-preview` and add a script policy allowing `main.min.js` at the
preview and deploy permalink URLs, plus hCaptcha's HTTPS origins. This prevents Netlify's injected review drawer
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
run for this build-tool-only patch. The subsequent booking-form change adds the
scoped hCaptcha script allowance described below.

## Booking request configuration

The Spanish request form is in `src/index.html`, section `#solicitud`, before the
closing WhatsApp call to action. It requests a preference, never confirms an
appointment. Existing WhatsApp links and contacts are preserved.

Both public configuration values are deliberately disabled placeholders:

1. In **`src/index.html` → `#booking-form` → `input[name="access_key"]`**, replace
   **`REPLACE_WITH_WEB3FORMS_KEY`** with the client's verified Web3Forms public
   access key (the client's destination email is configured with Web3Forms).
2. In **`src/index.html` → `#booking-captcha` → `data-sitekey`**, replace
   **`REPLACE_WITH_HCAPTCHA_SITE_KEY`** with a Web3Forms-compatible public hCaptcha
   sitekey. For the free plan, use the shared sitekey in the
   [official manual-setup instructions](https://docs.web3forms.com/getting-started/customizations/spam-protection/hcaptcha).
   A custom sitekey requires Web3Forms' supported paid setup. Configure any
   corresponding secret with the provider, **never in this repository**.
3. Enable hCaptcha enforcement in the client's Web3Forms form settings. Configure
   allowed hostnames for the selected provider setup before testing delivery.
   Web3Forms' own domain restriction feature is paid.

Empty, placeholder, or malformed keys block both captcha loading and submission.
No provider request occurs on initial page load. hCaptcha loads on first form
interaction only when both values are configured. Submission uses multipart
FormData and requires an HTTP success response with `success: true` before showing
success. Fields survive failures; a retry requires a fresh captcha. There is no
automatic retry, local storage, or automatic WhatsApp opening. An uncertain network
result directs visitors to check on WhatsApp before retrying.

Required fields are name, phone (7–15 digits), service, preferred day and time;
message is optional (1,000 characters). Prices match the existing services, with
the same price-variation note. Preferred dates use `America/Montevideo`, including
when the visitor is elsewhere or the page stays open across midnight. Availability
is still confirmed by Maykol. Without JavaScript the form stays disabled and the
existing WhatsApp links remain available.

The preview policy in **`scripts/build-preview.mjs`** keeps explicit site-script
URLs and adds only `https://hcaptcha.com https://*.hcaptcha.com` to
`script-src-elem`, following [official hCaptcha guidance](https://docs.hcaptcha.com/#content-security-policy-settings).
It still blocks the injected review drawer, without `unsafe-inline`, `unsafe-eval`,
or a blanket wildcard. Frames, styles and connections are unrestricted by the
existing policy, so no additional directives are required. If those directives
are restricted later, accommodate hCaptcha's documented origins, the Web3Forms
submission endpoint (`https://api.web3forms.com/submit`), and the existing map.
Ordinary production headers remain unchanged.

### Local booking verification

Run `npm run build`, `node --check src/main.js`, and
`node --check scripts/build-preview.mjs`. The optional browser check uses an
externally available Puppeteer module and Chrome; it adds no project dependency:

```powershell
$env:DEPLOY_PRIME_URL = 'http://127.0.0.1:4187/preview/'
$env:DEPLOY_URL = 'http://127.0.0.1:4187/preview/'
node scripts/build-preview.mjs
# Set to your existing puppeteer-core module's file URL; do not install into this project.
$env:PUPPETEER_MODULE = '<file URL of an existing puppeteer-core module>'
# Optional: CHROME_PATH overrides the default Windows Chrome executable.
node scripts/check-booking.mjs
```

The checker starts its own local production/preview server on port 4187 and
intercepts all external requests. Captcha and Web3Forms replies are mocks; no real
submission is sent. It covers validation, missing configuration, Uruguay midnight,
leap dates, honeypot, captcha loading/retries/expiration, submission errors/timeouts,
fresh-token retries, duplicates, success focus, WhatsApp snapshot/encoding,
four-width layout, keyboard order, no-JavaScript fallback, existing interactions,
and generated preview CSP behavior. Hosted headers, real captcha challenges,
account/hostname setup and email delivery require a separate configured review.

Task 5 verification on the integrated `299d3b6` baseline: build, script checks,
all 11 mock browser check groups, four-width overflow checks, and repeated-build
asset hash comparisons passed. No dependency or existing contact changes.

Fresh local production-build mobile Lighthouse 13.6.0 / Chrome 158, same URL,
simulated network throttling and 4× CPU slowdown for both series:

| Series | Performance runs | Accessibility runs | Best Practices runs | Medians (P/A/BP) |
| --- | --- | --- | --- | --- |
| Integrated baseline | 70 / 93 / 77 | 100 / 100 / 100 | 100 / 100 / 100 | 77 / 100 / 100 |
| Booking form | 78 / 84 / 86 | 100 / 100 / 100 | 100 / 100 / 100 | 84 / 100 / 100 |

Measured medians did not regress. Lighthouse warned about a slower-than-expected
host CPU in all baseline runs and two after runs; Performance varies substantially,
so this does not establish an intrinsic speed improvement. These measurements are
separate from the older optimization investigation artifacts. JSON reports and
layout captures are local, ignored artifacts in `.perf-investigation/task5/`.
