# Project status

## Status — 2026-12-12

Captcha retry defect fixed on local `booking-request`, based on
`b86c630b1a58824dd9d47924c2b74e3e7e5125ba`. No merge or deployment performed.
Local `main` remains at `bb3876a2e044f4ffc8fe4e495f47b7feae60ed8a`.

Captcha rendering now preserves one widget per form, including widget ID zero.
Repeated ready callbacks and interaction events cannot render another widget.
Script failures/timeouts belong to their own load attempt, so stale events cannot
invalidate a newer attempt or an existing widget. A failed submission resets the
existing widget and requires a fresh token. Widget ownership is retained if reset
throws. Form fields, flow, design, business content and Web3Forms key setup are
unchanged. No dependencies added.

## Verification

- Added a regression to `scripts/check-booking.mjs`: simulate load timeout, retry,
  late/repeated ready callbacks, stale script errors and stale timeout callbacks;
  assert exactly one render and successful failed-submit recovery with a fresh
  token. Before the fix, the regression failed with 4 renders instead of 1.
  After the fix, the full existing browser suite plus regression passed all
  12 groups, including production/preview policy, validation, failure recovery,
  duplicate submits, layouts, keyboard navigation and existing site interactions.
- `npm run build`, syntax checks for `src/main.js`, `scripts/check-booking.mjs`,
  `scripts/build-js.mjs`, `scripts/build-preview.mjs`, preview build and
  `git diff --check` passed. No `npm test` script exists; the browser checker is
  the existing test suite. Build emits a Node module.register deprecation warning.
- Browser checks use mocked captcha and submissions; no real submission sent.
  Browser tools required elevated execution after sandbox Chrome connection
  failures. They use existing external tooling, without project dependencies.

## Fresh mobile Lighthouse

Three sequential runs per version on the same local production build URL,
`http://127.0.0.1:4185/`, Lighthouse 13.6.0 / headless Chrome 158. Mobile
412 × 823, DPR 1.75, simulated network (150 ms RTT / 1638.4 Kbps), 4× CPU
slowdown, performance category only. Captcha keys remain placeholders; this
measures initial page load, not a real captcha challenge. Browser verification
overlapped the early runs in each series, so host load may affect comparisons.

| Version | Performance runs | Median |
| --- | --- | --- |
| Before (`b86c630`) | 83 / 85 / 86 | 85 |
| After (captcha fix) | 82 / 84 / 93 | 84 |

Before runs had no Lighthouse warnings. After run 1 warned that the host CPU was
slower than expected; runs 2–3 had no warnings. The spread does not establish an
intrinsic performance change. Raw reports are local ignored artifacts at
`.perf-investigation/captcha-before-{1,2,3}.json` and
`.perf-investigation/captcha-after-{1,2,3}.json`.
The user-provided original baseline of 56 is historical, not this fresh baseline.

## Unverified and next steps

Real hCaptcha challenges, provider hostname/account settings, real Web3Forms
delivery, live Netlify headers/deployment, and remote server refs are UNVERIFIED.
No keys changed, no merge performed, and no push performed for this fix.
Any backup push requires approval naming the resulting commit, target branch
and repository in the exact format required by the supplied agent instructions.
