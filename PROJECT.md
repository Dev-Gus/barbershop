# Project status

Snapshot: 2026-12-11, based only on this checkout, local Git refs, and the user's instructions in this thread. No fetch, push, deployment, or provider request was made for this handoff. Remote server state is **UNVERIFIED**; `origin/*` below means locally stored tracking refs.

Barbero Maykol is a Spanish landing page for a barber in Tacuarembó, Uruguay. Stack: plain HTML, Tailwind CSS v4 CLI, vanilla JavaScript, esbuild for JS minification. Netlify deploys `main` per user instruction; README records build `npm run build`, publish directory `src`.

## Branches and commits

| Ref at start of handoff | Commit | Contents |
| --- | --- | --- |
| Local `main` | `299d3b6e0bd0fab2edbc6f083dc3fe7bab043597` | Landing page plus performance/accessibility work and `source-map-js` build dependency patch; no booking form. Ahead of recorded `origin/main` by 11 commits. |
| Local `booking-request` | `b86c630b1a58824dd9d47924c2b74e3e7e5125ba` | One commit on top of `299d3b6`: booking requests with WhatsApp continuation, preview hCaptcha policy, optional mock browser checker, README instructions. Merge blocked by captcha defect. |
| Recorded `origin/main` / `origin/HEAD` | `4f833b31959ce5a11f681a6c28df3a82cffe5568` | Earlier landing page; commit title `docs: update barbershop service descriptions`. |
| Local `perf-fix` | `299d3b6e0bd0fab2edbc6f083dc3fe7bab043597` | Same application baseline as local main before this documentation commit. |
| Recorded `origin/perf-fix` | `bc2fc0b9ae457610515434203bcee4b9163f7d57` | Performance changes before the dependency patch. |

Recorded backup refs: `origin/backup/main-2026-12-11` at `299d3b6`; `origin/backup/booking-request-2026-12-11` at `b86c630`. There was no `origin/booking-request` tracking ref in the initial branch listing. This does not establish what exists on the server.

This handoff adds one documentation-only commit to local `main` after `299d3b6`; its hash is obtained with `git log -1 --format=%H` after completion and reported in the task's final response. The commit cannot contain its own hash. `booking-request` remains at `b86c630` and will not contain these docs unless carried over in a later authorized task.

## Ordered Next steps

1. Read `AGENTS.md`, check remote/branches/status and the current hashes. Keep this documentation commit on local main; do not push.
2. In a separate authorized implementation task on `booking-request`, fix captcha loading/rendering to be idempotent. Add a failing-then-passing regression test for timeout, retry, and late completion of earlier loading; prove a single widget remains usable and retries do not get stuck.
3. Run build, syntax checks, and the existing booking mock suite plus the new regression. Recheck production and preview CSP, layouts, keyboard/focus, failure recovery, and original site interactions. Measure comparable mobile Lighthouse before/after; report the original 56 baseline separately.
4. Configure verified public Web3Forms/hCaptcha values and provider settings with the client's confirmed setup. Verify hosted headers, actual captcha behavior, and delivery during an authorized configured review. Current live account, hostname configuration, and delivery are UNVERIFIED.
5. Only after the captcha blocker is resolved, review integration into main with the user. Reconcile these docs with the branch's README and keep business data unchanged. No push is authorized by this handoff; require the exact approval message in `AGENTS.md` for any future push.

## Known issues and verification limits

- **Merge blocker:** delayed hCaptcha completion after a load timeout/retry can render twice and break retries. See `docs/HANDOFF.md` for the relevant code paths and missing test scenario. Not fixed or reproduced during this documentation task.
- Booking keys are disabled placeholders. End-to-end delivery and real captcha challenges are UNVERIFIED; mock success does not prove either.
- Main's preview CSP allows only explicit site-script URLs and blocks hCaptcha. The booking commit adds the scoped hCaptcha allowance; do not integrate only the HTML/JS without the preview policy review.
- README on main records historical successful build/audit/smoke checks for the dependency patch, but says hosted behavior was not tested. These are historical results, not fresh verification of a deployment.
- Lighthouse scores vary with CPU and environment. The user-provided initial mobile Performance baseline is 56; its original report/settings are UNVERIFIED in this thread. Booking README records a separate local three-run baseline median 77 and booking median 84, both Accessibility/Best Practices 100, with host CPU warnings. Do not present this as a controlled 56-to-84 improvement.
- `.perf-investigation/` contains local ignored investigation artifacts; a fresh clone will not contain them. They are supporting observations, not committed test infrastructure or proof of current deployed code.

## Decisions already made, do not reopen

- The business data is real and barber-confirmed; never invent prices or hours.
- Keep plain HTML, Tailwind CSS, vanilla JS, current font identities, and existing business/contact content. No framework migration.
- A booking request is a preference, not a confirmed appointment. Maykol confirms availability over WhatsApp; preserve the existing WhatsApp fallback and contact.
- No automatic WhatsApp opening, automatic submission retry, or local customer-data storage in the booking implementation.
- Fix idempotent captcha loading and add the regression test before merging `booking-request` into main.
- Netlify deploys main. Local commits do not authorize deployment or pushes. Require the exact explicit push approval in `AGENTS.md`.
- Always report Lighthouse before/after and final hash/files/checks/unverified items. The original mobile Performance baseline is 56.

Operational detail and historical evidence: [docs/HANDOFF.md](docs/HANDOFF.md).
