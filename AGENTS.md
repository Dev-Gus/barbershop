# Agent instructions

- Work only in the confirmed `Dev-Gus/barbershop` repository. Start by checking `git remote -v`, `git branch -a`, and `git status`; stop and report an unexpected remote or dirty tree before changing anything.
- Read `PROJECT.md` and `docs/HANDOFF.md` before continuing. Check the current branch and hashes; the handoff describes a snapshot, not live remote state.
- Business data is real and confirmed with the barber (user instruction). Never invent prices, opening hours, services, contact details, or availability. Preserve the confirmed source content; ask the user if a change needs new business information. Mark uncertain facts `UNVERIFIED`.
- Do not merge `booking-request` into `main` until the known captcha retry defect is fixed: delayed completion can render the captcha widget twice and break retries. Loading/rendering must be idempotent, with a regression test covering delayed completion, timeout, and retry.
- Netlify deploys `main`. Never push `main` without the user's explicit approval.
- Never push any branch without an explicit user message in this exact form: `Approved: push commit <hash> to origin <branch> (<repo>)`. Match the approved commit, branch, and repository. A request to commit locally is not push approval.
- Keep plain HTML, Tailwind CSS, and vanilla JavaScript. No framework migration.
- Baseline mobile Lighthouse Performance was **56** (user-provided baseline). Always report before and after Lighthouse results with measurement context. When a measurement was not run or cannot be verified, say so; never substitute a historical result for a fresh run.
- Finish every task with a report containing commit hash (or no commit), files changed, checks and their results, Lighthouse before/after, and what could NOT be verified.
- For this handoff task: documentation only, exactly one commit on local `main`, no push. Do not fix the captcha defect as part of writing the handoff.
