# Continuing from a fresh checkout

Read [AGENTS.md](../AGENTS.md) and [PROJECT.md](../PROJECT.md) first. Source of truth for this handoff is the repository, its local history/artifacts, and the user's instructions in this thread. No prior agent conversation beyond this thread is available. Anything not supported here is **UNVERIFIED**.

## Run and build

Run from the repository root with Node.js and npm available. A required Node version is UNVERIFIED: `package.json` does not specify an engines constraint.

```powershell
npm ci --no-audit --no-fund
npm run build
npm run dev
```

`npm run dev` starts Tailwind and JS watchers; it does **not** serve HTTP. Stop it with Ctrl+C. Build compiles `src/input.css` (including the source CSS files) into `src/output.css` and minifies `src/main.js` into `src/main.min.js` using esbuild's ES2020 target. Both outputs are ignored and must be built after cloning or switching branches. Serve `src` with an available static HTTP server; there is no committed general-purpose server command. For example, if Python is already available, `python -m http.server 4173 --directory src` serves `http://localhost:4173/`. Python availability is UNVERIFIED.

Main source map: `src/index.html` for content, `src/input.css` and imported CSS for styling, `src/main.js` for navigation/gallery/map behavior; assets and font licenses are under `src/assets/`. Do not edit generated outputs as source.

README records Netlify's production build as `npm run build`, publishing `src`. `netlify.toml` defines a deploy-preview override: `npm run build && node scripts/build-preview.mjs`, publishing `.netlify-preview`. Production settings in the live Netlify account are UNVERIFIED. The preview builder needs `DEPLOY_PRIME_URL` and/or `DEPLOY_URL`; without any URL it throws. It copies `src` and appends a preview-only script CSP to the copied `_headers`. `src/_headers` also sets the manifest MIME type. A basic static server does not apply Netlify `_headers` automatically.

## Checks

There is no `npm test` script in `package.json`. Basic checks on either branch:

```powershell
npm run build
node --check src/main.js
node --check scripts/build-js.mjs
node --check scripts/build-preview.mjs
git diff --check
```

For UI changes, check mobile and desktop layout, menu open/close/Escape, gallery pointer and keyboard interaction, focus trap/restoration, reduced motion, deferred map, and image/font loading. Main README records historical successful smoke checks at 390px/1280px and a zero-vulnerability audit for the dependency patch; these were not rerun for writing this handoff. A current audit result is UNVERIFIED.

The following optional checker exists **only on `booking-request` at `b86c630`**, not on main. Rebuild after switching. It uses externally available Puppeteer and Chrome, without a project dependency; do not assume an absolute module path from another machine.

```powershell
npm run build
node --check src/main.js
node --check scripts/build-preview.mjs
node --check scripts/check-booking.mjs
$env:DEPLOY_PRIME_URL = 'http://127.0.0.1:4187/preview/'
$env:DEPLOY_URL = 'http://127.0.0.1:4187/preview/'
node scripts/build-preview.mjs
$env:PUPPETEER_MODULE = '<file URL of an existing puppeteer-core module>'
# Optional: set CHROME_PATH to an available Chrome executable.
node scripts/check-booking.mjs
```

Replace the module placeholder before running. The default Chrome path in the checker is `C:/Program Files/Google/Chrome/Application/chrome.exe`. The checker serves production and preview paths on port 4187, applies the generated preview CSP, intercepts external requests, and mocks captcha and Web3Forms. It sends no real submissions. It checks validation, Montevideo midnight/leap dates, missing keys, honeypot, immediate captcha load failure/retry, token expiration, provider/JSON/network/timeout failures, fresh-token retry, duplicate prevention, success focus, multipart data/WhatsApp encoding, preview policy, menu/gallery/map, 320/390/768/1280 layouts, keyboard order, and no-JS fallback. README records 11 passing groups historically. That suite does not cover the delayed captcha completion race below.

## Performance work and evidence

Local main at `299d3b6` contains these changes on top of recorded origin main `4f833b3`:

| Commit | Work preserved on main |
| --- | --- |
| `40c9552` | Self-host existing Latin fonts. |
| `52382f5` | Show hero text immediately; defer the existing map. |
| `f666b4a` | Lossless gallery PNG-to-WebP conversion and reserved image dimensions. |
| `5139118` | Keyboard-accessible navigation and gallery. |
| `82dd9da` | Correct manifest content type. |
| `3bab1df` | Avoid navbar startup forced layout. |
| `619dc7d`, `e12d17f` | Font license whitespace and transparent Maykol M favicon. |
| `7599d3e` | Block Netlify preview drawer scripts; initially add offscreen containment. |
| `bc2fc0b` | Preload existing first-viewport fonts and remove the extra containment layouts. |
| `299d3b6` | Pin transitive `source-map-js` from 1.2.1 to 1.2.2; README records identical generated assets before/after this dependency-only patch. |

Do not restore offscreen containment just because an earlier commit added it: the later commit removed it. Preview policy allows explicit URLs for `main.min.js` at both preview and immutable deploy URLs, avoiding injected review drawer layout/third-party work. This is preview-specific; production headers retain their existing behavior.

The initial mobile Lighthouse Performance baseline was **56**, supplied by the user. Its original report/settings and a directly comparable final performance-series result are **UNVERIFIED** here. Ignored `.perf-investigation/` contains multiple experimental/local/deployed series with different URLs and variants; a high score there does not prove what currently runs on production.

Booking branch README records a separate paired local production-build measurement, Lighthouse 13.6.0 / Chrome 158, same URL, simulated network and 4x CPU slowdown:

| Series | Performance runs | Median Performance | Median Accessibility / Best Practices |
| --- | --- | --- | --- |
| Integrated `299d3b6` baseline | 70 / 93 / 77 | 77 | 100 / 100 |
| Booking form | 78 / 84 / 86 | 84 | 100 / 100 |

Host CPU warnings occurred in all baseline runs and two booking runs. The README says this does not establish an intrinsic speed improvement. Local reports/captures are under ignored `.perf-investigation/task5/`, unavailable in a fresh clone. For future changes, run comparable before/after mobile measurements and report settings, run scores, medians, warnings, and unverified limits. For this documentation task, fresh Lighthouse before/after was not run; application source is unchanged.

## Booking flow (branch only)

`b86c630` changes README, `scripts/build-preview.mjs`, adds `scripts/check-booking.mjs`, and updates `src/components.css`, `src/index.html`, and `src/main.js`. Main has none of the booking implementation.

1. The Spanish `#solicitud` section collects name, phone, service, preferred date/time, and optional message. Prices mirror the existing service cards and variation note. The date uses `America/Montevideo`, including revalidation across midnight; it does not promise availability.
2. `#booking-form` has `access_key=REPLACE_WITH_WEB3FORMS_KEY`; `#booking-captcha` has `data-sitekey=REPLACE_WITH_HCAPTCHA_SITE_KEY`. Both are deliberately disabled placeholders. Configure verified public values and provider-side enforcement/hostname settings; never commit provider secrets. Current provider setup is UNVERIFIED. The branch README contains setup guidance; provider-specific current requirements need verification before configuration.
3. No provider traffic occurs at initial load. With configured values, form focus/pointer interaction loads hCaptcha. Missing/malformed configuration blocks loading and submission and offers WhatsApp fallback. Without JS, fields remain disabled and existing WhatsApp links remain available.
4. Validation requires name, phone with 7–15 digits, an existing service option, a nonpast valid date, and time preference; optional message is limited to 1,000 characters. A honeypot blocks submission. A captcha token is required.
5. Submit snapshots trimmed values and a request summary in multipart FormData, disables controls, and sends to `https://api.web3forms.com/submit` with a 20-second timeout. Only HTTP success plus JSON `success: true` displays success. Duplicate submission is guarded while sending and after completion.
6. Success reveals a manually opened WhatsApp continuation containing the same snapshot and focuses its heading. It does not confirm an appointment. Failure retains fields, restores controls, clears/resets the token, and advises checking WhatsApp before retrying because delivery may be uncertain. A new captcha token is required; no automatic retry, WhatsApp launch, or local storage is used.

The booking preview builder adds only the hCaptcha apex/subdomain HTTPS allowance to `script-src-elem`, while retaining explicit site script URLs and blocking the review drawer. Do not broaden that to unrestricted scripts. If later restricting frames, styles, or connections, account for the providers and map. Live headers, real challenge behavior, and email delivery remain UNVERIFIED by mocks.

## Gotchas learned from repository evidence

- **Captcha merge blocker:** `loadCaptcha()` sets a global `bookingCaptchaReady` callback; its 15-second timeout calls `captchaFailure()`, removes the script element, and clears its reference. Removing a script element does not establish cancellation of delayed completion. The callback calls `renderCaptcha()` without an existing-widget or stale-load guard, and that function calls `hcaptcha.render` unconditionally. A retry and late completion can therefore render twice and break retries (known defect supplied by the user, consistent with inspected code). Make loading/rendering idempotent and add a delayed-completion regression test before merge. The current immediate-abort mock retry test does not establish race safety. Runtime reproduction was not performed in this handoff.
- Generated assets are ignored and can be stale after branch switches. Build before checking a branch; do not commit those assets.
- `npm run dev` does not start a web server. Preview CSP needs correct URLs, a rebuilt preview copy, and a server that applies headers; opening HTML alone does not verify it.
- Netlify's injected drawer can affect preview performance; local production and preview measurements have different script behavior. Do not mix experimental series or equate tracking refs with deployed commits.
- Original business content is confirmed by the barber per user instruction. Preserve contact strings and WhatsApp targets exactly; do not normalize them based on assumptions. Reuse existing service values rather than inventing prices/hours.
- Historical README checks are evidence of earlier verification, not proof of current provider delivery, deployment, or of the missing captcha race test.
- These handoff files live on main. When continuing on booking-request, ensure the agent still has and follows these instructions. Do not merge the booking implementation merely to access its documentation or tests.

Finish each task with hash, files, checks, Lighthouse before/after, and what could NOT be verified. Never push without the exact explicit approval required by `AGENTS.md`.
