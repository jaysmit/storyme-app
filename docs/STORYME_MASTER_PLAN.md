# StoryMe — Practical launch and scalability plan

Version: 1.1 | Date: 2026-12-02 | Status: Proposed for owner review
Supersedes: STORYME_LAUNCH_PLAN.md v1.0 as the proposed active roadmap.
References: STORYME_MASTER_PLAN.md v0.4 (long-term reference); STORYME_PLAN_REASONING.md (Claude's original rewrite rationale).

## 0. Claude Code entry point

This is the active implementation checklist, not a greenfield architecture specification. Retain working functionality. Do not restart the original master plan's read-only audit or require its historical phase gates. Use its objectives, requirements, risks and test ideas selectively when relevant. If documents conflict on roadmap sequence, this file takes precedence after owner adoption; do not override security requirements or approved owner decisions silently.

Current task: L1.1 — Verify the actual generation lifecycle and cost evidence in the existing repository. Status: NEXT. No tests have yet been independently verified for this revision.

Read this entry point, the objectives, active task and linked checks. Read other sections on demand. Do not import the entire historical master plan on every session. Do not replace existing coding conventions or unrelated instructions in CLAUDE.md.

For each session: inspect Git status and relevant code; state the task, scope and objective IDs; implement the smallest safe change; test; record evidence, decisions, blockers and exactly one next task here. Ordinary authorised implementation does not require repeated formal approvals. Purchases, budget increases, live payment activation, production deployments/migrations, privacy-sensitive changes and material architecture/pricing decisions require explicit owner approval. An AI recommendation is not approval. Use synthetic data and mocked providers by default; real billable tests require an agreed cap. Do not expose secrets or real customer photos in logs, evidence or prompts.

Status convention: NEXT / IN PROGRESS / BLOCKED / IMPLEMENTED / VERIFIED / DEFERRED. A checked task means verified, not merely coded. Keep stable IDs; append new tasks rather than renumbering. Fix urgent bugs without resetting the roadmap. No task is automatically complete based on the description below.

## 1. Objectives and decision principles

Retain the master plan's O1–O12 IDs so Claude and the owner can cross-reference the original reasoning.

| ID | Objective | Why it matters | Evidence of success |
|---|---|---|---|
| O1 | Commercial sustainability | Free samples, retries and acquisition may cost more than sales generate. | Measured cost per sale, positive contribution at realistic conversion, capped downside. |
| O2 | Browser-independent generation | Users must be able to close the browser or log out. | Server-owned job persists and completes/recoverably fails without any active client. |
| O3 | Scale to thousands | Simultaneous requests must not overwhelm workers, AI quotas or the database. | Controlled admission and queueing; measured throughput and ETA; staged load tests. |
| O4 | Reliability and recovery | Lost or duplicated pages waste money and damage trust. | Persisted state, bounded retries, no duplicate canonical pages or lost accepted jobs in tests. |
| O5 | Cost efficiency and control | Revenue must justify AI, infrastructure and storage costs. | Cost ledger, measured unit cost, atomic budget reservation and tested pause. |
| O6 | Security and privacy | Photos and personalised books may contain children's data. | Cross-account access denial, private assets, consent, retention and deletion verified. |
| O7 | Customer experience and quality | Customers buy meaningful books, not simply generated images. | Good character consistency, clear progress/ETA, reliable previews and downloads. |
| O8 | Maintainability and portability | A solo developer cannot operate needless infrastructure. | Reuse existing code, simple interfaces, reproducible deploys and rollback. |
| O9 | Professional commercial launch | Domain, payments and dependable operations build trust. | Commercial hosting, HTTPS, email, billing, terms and support ready. |
| O10 | Development continuity | AI coding sessions need durable context. | Current task, short decision log and test evidence kept current. |
| O11 | Product integrity and responsible content | Photo rights, appropriate stories and book quality matter. | Consent and content controls, quality review, appropriate failure/support path. |
| O12 | Operational control and recovery | The owner must be able to contain incidents and recover. | Actionable alerts, spending cap, recovery/rollback and incident instructions. |

Principles: launch small; learn from paid customers; protect payment integrity, privacy and spending first; use actual evidence; scale incrementally; optimise cost per acceptable book and completed sale rather than per image alone; avoid extra AI calls for watermarking/resizing; preserve a vendor-independent record of business state where practical. Do not optimise for hypothetical enterprise scale at the expense of launch.

## 2. Reported current state — reuse before rebuilding

Source: Claude's v1.0 launch plan and its reasoning document, dated 2026-12-02. Claude reported the deployed app is 80%+ complete at storyme-app-roan.vercel.app. The percentage is a subjective estimate, not a verified readiness score. The following are reported capabilities, not independently verified production guarantees.

| Existing capability | Reported implementation | Action |
|---|---|---|
| Story creator | Wizard, crew selection, script generation | Retain; exercise end-to-end. |
| Characters | Photo upload, identity profiles, caricatures | Retain; include pre-book costs and consent. |
| V2 blueprint | Character slots and page generation | Preserve character continuity/dependencies. |
| Generation | GenerationOrchestrator, trigger-generation endpoints, generation-manager.ts, job claiming/concurrency and stuck-page cron | Inspect actual repository paths and execution semantics; prove browser independence and recovery. |
| Analytics/admin | generation_logs, cost tracking, generation monitor | Extend rather than replace; reconcile estimates against actual usage. |
| Preview and delivery | Watermarking, signed URLs, editor and regeneration | Verify access control and reuse existing approved assets. |
| Tokens/coupons | Balances, coupon redemption | Keep; verify atomic debits and integrate payments safely. |
| Storage/security | Supabase private buckets and RLS reported | Test actual policies, service-role routes, URLs and deletion. |
| Payments | Stripe integration reported missing | Implement after cost protections and pricing decision. |

Do not assume these names are exact paths or that every deployed environment contains the latest code. Identify and record only relevant differences during implementation; no lengthy standalone audit. Confirm commercial hosting eligibility and current provider account limits before exposing new paid or expanded traffic.

## 3. Active roadmap — sequential priorities, parallel independent work allowed

### L1 — Validate generation and establish actual economics (O1–O5, O7, O8, O12)

Why: the original request was to enable durable background generation at scale. Claude reports an existing solution; verify and harden it rather than purchasing or rebuilding prematurely.

- [ ] L1.1 Inspect relevant generation routes, job claiming, cron configuration, DB state, client dependencies and logs. Trace a request from acceptance to completion; identify whether browser polling, client continuation or a live user session is required. Record paths, deployed revision if available, and missing evidence.
- [ ] L1.2 Run a bounded synthetic/mocked job through browser closure, logout, re-entry, worker interruption, restart/deploy simulation, rate-limit error and stuck-job recovery. Record actual results for LT1–LT3. Make the smallest fixes needed. Before any real AI test, confirm an approved test budget and caps; before enabling new public traffic, complete L3.
- [ ] L1.3 Extract existing generation_logs and reconcile representative historical books against available provider usage. Identify exact models, quality, image dimensions, reference inputs, character/setup calls, page count, retries, timing and missing charges. Separate observed cost from estimates; avoid new paid calls just to populate a spreadsheet.
- [ ] L1.4 Establish preliminary pricing and workload assumptions using section 5. Record actual provider limits where accessible, not advertised maximums alone. Choose initial sample size/offer for owner review.
- [ ] L1.5 Document whether current orchestration passes requirements. If not, fix the existing solution first where economical. Evaluate alternatives only if there is a measured unresolved gap (section 4).

Done when: the actual lifecycle and gaps are documented, baseline durability tests are run or explicitly blocked, unit economics have real observations or clearly identified missing data, and a bounded path to reliable generation is agreed. Unresolved critical failures block paid launch, not unrelated safe work.

### L2 — Domain and commercial infrastructure (O5, O6, O8, O9, O12)

Why: a professional URL and compliant, reliable hosting are original owner priorities. Paying for Vercel alone does not create durable generation or unlimited API throughput.

- [ ] L2.1 Shortlist suitable StoryMe domains (.com, .com.au, or other appropriate options); verify availability, renewal pricing, eligibility and potential brand/trademark conflicts. Obtain owner selection before registration. Record registrar, ownership, renewal and DNS details without secrets. Domain selection may run in parallel with L1.
- [ ] L2.2 Verify current Vercel plan, commercial terms, compute duration, cron frequency, concurrency, request/response limits and usage billing. Recommend the smallest appropriate commercial plan (Pro is the likely starting candidate); obtain approval for upgrade. Configure project domain, HTTPS, canonical redirects, auth callbacks and production URLs.
- [ ] L2.3 Verify Supabase plan, project region, connection pooling, database/compute limits, storage, egress, auth and backups. Recommend paid tier when needed for acceptable launch durability/terms; check actual restore coverage for database AND stored objects, not just database backups. No migration unless justified.
- [ ] L2.4 Verify OpenAI account/project model availability, rate limits, billing, data handling and usage alerts; use server-only keys and least privilege. Separate test and live credentials/data. Confirm API costs are not covered by ChatGPT subscriptions.
- [ ] L2.5 Establish safe test isolation: local/dev or preview deployment with separate non-production data, credentials and Stripe test mode. Disable real mail and mock AI by default. A full paid staging stack is unnecessary unless evidence justifies it; preview deployments must never accidentally use live data or charge customers.
- [ ] L2.6 Configure transactional email (reuse existing provider or compare a managed option), branded sending domain, SPF/DKIM/DMARC as appropriate, completion links requiring authorised access, and support contact. Test delivery and avoid sensitive photos in mail.
- [ ] L2.7 Verify GitHub/repository ownership, reproducible deployment, environment variables, rollback, database migration compatibility and recovery. Document monthly fixed/variable costs, owner, renewal, limits and overage/spend controls for each service.

Done when: infrastructure requirements, current quotes and budget are recorded, approved domain/hosting setup works, test and production are isolated, and backup/rollback procedures are usable. No separate queue vendor or compute server purchased merely because the app is launching.

### L3 — Spending and concurrency protection (O1, O3–O5, O12)

Why: token balances protect entitlement, not the business's total AI spend. Alerts based only on completed jobs miss in-flight exposure. These controls must precede unrestricted billable traffic and live payments.

- [ ] L3.1 Add/reuse an atomic server-side admission mechanism. Reserve conservative maximum remaining cost against a global AUD-equivalent budget before accepting paid AI work; separately reserve/charge user tokens as appropriate. Prevent concurrent submissions from overspending either balance. Include all generation entry points (characters, script, pages, reruns, coupons, admin and retries).
- [ ] L3.2 Set configurable daily and monthly caps, per-book and per-user allowances, one active book per user initially (proposed), max queued jobs, global provider concurrency, request/token/image rate limits and retry limits. Bound or reject new work gracefully when caps are reached. Use fair scheduling and prevent one book/user monopolising capacity.
- [ ] L3.3 Implement a persistent, access-controlled generation pause checked on admission AND immediately before every paid provider call; include automated pause on budget threshold and manual emergency toggle. Environment flag may supplement, not replace a runtime switch. In-flight calls may still incur charges; reserve for them and show exposure. Do not stop state persistence, refunds, or status visibility during a pause.
- [ ] L3.4 Extend cost ledger: record book/task/user IDs, attempt IDs, model/settings, provider request IDs where available, estimated/reserved/settled cost, currency, timestamp and outcome. Release unused reservations; retain ambiguous outcomes conservatively until reconciled. Do not blindly retry a request that may already have been billed. Reconcile invoices/usage periodically.
- [ ] L3.5 Add daily/monthly spend, outstanding reservations, per-book and per-sale cost, backlog age, success/failed counts, rate-limit events, retry rate, and pause controls to admin. Notify owner when an approved budget reaches e.g. 80%; auto-pause at approved cap. Thresholds are proposed, not authorised dollar amounts. Define restart/reconciliation procedure.
- [ ] L3.6 Limit free samples, character generations and coupons; verify accounts as appropriate; apply account/IP/device risk controls proportionately without unnecessary personal-data collection. Rate-limit server endpoints. Document abuse response, not just UI restrictions.
- [ ] L3.7 Test concurrent budget reservations, duplicate requests, retries, day rollover, pause during active calls, and recovery (LT4/LT5). Use mocked charges first. Confirm provider dashboard limits are understood; do not assume provider notifications impose a hard cap.

Done when: all billable paths obey tested spending/admission limits, exposure is visible, pause functions without redeploy, and owner-approved caps are configured. No real-user expansion before this.

### L4 — Pricing, tokens and Stripe (O1, O5–O7, O9)

Why: revenue is essential, but charging users without robust fulfilment creates liabilities. Reuse tokens and preview logic; the business model and payment mechanism are separate decisions.

- [ ] L4.1 Decide offer, page counts, sample size, AUD pricing, token-to-action rules, failed-generation treatment, regeneration charges and refunds using measured economics. Recommended hypothesis: cover + 1–2 sample pages (test up to Claude's 2–3 only if affordable), then paid completion. Paid-upfront is fallback if free sample economics fail. Obtain owner approval.
- [ ] L4.2 Reuse watermarked previews; generate paid-quality sample assets once if economically appropriate and reuse them in the final book. Produce low-resolution/watermarked derivatives deterministically, not with a second AI call. Keep originals private and entitlement-gated. Character/blueprint dependencies must remain valid.
- [ ] L4.3 Integrate Stripe hosted Checkout in test mode. Server selects prices/SKUs and links payment to authenticated customer/order. Verify webhook signatures using raw body, expected amount/currency/payment state/order, handle asynchronous success if enabled, and fulfil from server-side webhook or reconciliation, never a client success redirect alone.
- [ ] L4.4 Make webhook and token credits idempotent using event/payment/order uniqueness and atomic transaction/ledger. Concurrent debits cannot overdraw. Duplicate/out-of-order events, abandoned checkout, failed payment, refunds and chargebacks must not grant unintended entitlements. Document policy for consumed tokens, manual support and reconciliation.
- [ ] L4.5 Ensure only eligible owners can access originals, exports and paid generation. Test customer experience (insufficient balance, purchase, return, resume, payment failure) and payment checks LT6/LT7. Use live credentials only after owner approval and L3/L5 readiness.

Done when: end-to-end test payments, idempotent credits, token reservations and fulfilment are verified; offer and refund policy are clear; actual projected contribution meets owner-approved threshold or an explicit capped learning budget exists.

### L5 — Critical reliability, privacy, quality and operations (O2–O9, O11, O12)

Why: beta testers should uncover usability issues, not data exposure, unexpected charges or lost jobs. A small high-value test set replaces heavy enterprise test bureaucracy.

- [ ] L5.1 Complete mandatory LT1–LT10 (section 6), prioritising regression tests for money, access control and job races. Repair critical/high-severity defects before inviting users. Use small focused automated checks where practical; record repeatable manual steps otherwise.
- [ ] L5.2 Confirm privacy/legal requirements for intended launch jurisdiction(s), with appropriate professional review where needed. Publish tailored privacy, terms, refund/consumer and photo-rights information; adult-account approach and lawful consent for uploaded photos, especially children. Explain AI processing, third-party providers, retention and deletion. Provide appropriate content rules, moderation and safe reporting/support. Do not assume Australian privacy exemptions or that generic templates are adequate.
- [ ] L5.3 Test Supabase RLS, private storage policies, server-side auth, signed URL expiry, cross-account isolation and original asset protection. Check admin/service-role access, upload validation, file sizes/types, rate limits and log redaction. Implement workable account/book/photo deletion procedure covering derived assets, references, logs as appropriate, backups and retention; explain exceptions honestly.
- [ ] L5.4 Validate mobile wizard/image picker, loading/progress/ETA, logout and return, generation failure messaging, recoverable page retries, watermarked preview, paid PDF/ZIP downloads where offered, completion email and support. Review a representative set for character consistency and text/image quality; avoid regressions from cheaper models.
- [ ] L5.5 Perform bounded synthetic concurrency tests and a recovery drill. Verify deployed cron/scheduler behaviour for the chosen plan, alert routing, backup and restore (DB + assets), versioned jobs and rollback. Test actual production configuration safely without real customer data or uncontrolled AI spend.

Done when: all critical checks pass with evidence, privacy/content policies and support are operational, no open critical/high-risk payment/security/spend/reliability issue remains, and owner approves capped beta. Cosmetic issues may enter backlog.

### L6 — Private beta (O1–O7, O9, O11, O12)

Why: real usage is more valuable than speculative optimisation once essentials are safe.

- [ ] L6.1 Invite approximately 10–20 adult testers; apply capped beta tokens/coupons and explicit consent. Set budget, concurrency and support expectations. No uncontrolled free access.
- [ ] L6.2 Measure signup-to-sample-to-purchase funnel where relevant, acceptable book quality, costs including failed/abandoned attempts, median/p95 completion time, support requests and failure rates. Free-token users do not establish paid conversion or willingness to pay; conduct a small genuine paid pilot when approved.
- [ ] L6.3 Fix critical problems, adjust offer or sample size, revise budget/capacity forecasts. Check unit economics against actual usage and record unresolved risks.

Done when: capped users complete the core journey, reliability and costs are acceptable, no critical issues remain, and the owner accepts pilot evidence/limits for soft launch. No calendar date guarantees.

### L7 — Controlled commercial launch (O1, O3–O7, O9, O12)

Why: earn revenue while bounding downside and preserving customer trust.

- [ ] L7.1 Verify commercial domain/hosting, live Stripe settings, webhook endpoint, production environment, support, privacy/terms, approved budgets and real-time pause. Owner explicitly authorises live payments and launch.
- [ ] L7.2 Start with 10–20 books/day as a proposed ceiling, including sample and paid work under separate cost/admission caps. Set actual limit based on measured workload and budget. Retain ability to restrict new users and priority for already-paid customers without exceeding global safety limits.
- [ ] L7.3 Monitor daily until stable: paid orders/fulfilment, AI spend/reserved exposure, error/duplicate rate, backlog ETA, customer complaints, refunds, contribution and provider usage. Pause new admissions for incidents; preserve paid obligations and communicate delays/refunds.
- [ ] L7.4 Increase caps only with owner-approved budget and evidence of capacity, reliability and positive or explicitly budgeted contribution. Move into L8 incrementally.

Done when: repeatable paid sales fulfil successfully, costs are reconciled, support is manageable, and there is an evidence-based growth decision. Maintain ongoing monitoring.

### L8 — Growth and infrastructure optimisation (O1, O3–O5, O7–O9, O12)

Why: build for the next proven bottleneck, not theoretical enterprise traffic. Use the capacity and migration triggers in section 7. Growth is ongoing, not a launch prerequisite.

- [ ] L8.1 Review 100, 1,000 and 10,000 books/day scenarios and burst demand; model request arrivals, pages, retries, reference costs, throughput, storage/egress and queue waits. Test infrastructure with mocks before limited real calls.
- [ ] L8.2 Optimise polling/Realtime subscriptions, indexes, database pooling, asset sizes, storage retention and concurrency first. Compare plan upgrades, queue/orchestration provider and dedicated workers only when data indicates benefit.
- [ ] L8.3 Maintain lightweight operational runbook, cost/quality benchmark, recovery and migration path. Keep printing, more templates, subscriptions, referrals and multilingual expansion as demand-driven backlog; review their separate economics/privacy risks before implementation.

## 4. Architecture contract and provider decision

Proposed direction: retain Next.js/Vercel + Supabase + existing generation-manager/server endpoints/cron unless L1/L5 show a material gap. The plan does not assert these currently satisfy the contract.

Text-only execution flow:
1. Authenticated browser submits immutable/versioned generation request with idempotency key. Server validates ownership, entitlements, quotas and atomically reserves cost; persists book/job state before acknowledging acceptance.
2. Server-owned durable scheduling/claiming dispatches work independently of browser/session. Any dispatch gap must be recoverable from persisted state (transactional outbox or existing reliable equivalent).
3. Script/blueprint/character dependencies complete first. Only independent page tasks run concurrently, subject to global and user limits. Persist lease/claim and attempt IDs; recover expired claims safely. Avoid holding a DB transaction open during external AI calls.
4. Worker checks runtime pause and budget, calls provider, saves private asset and marks canonical page complete idempotently. Retain existing completed pages. Use stable asset keys or a safe commit protocol to reconcile upload/DB failures. If provider outcome is unknown, reconcile where possible, flag uncertainty, and bound any approved retry; exactly-once external billing cannot be guaranteed without provider support.
5. Finalise book/preview/export only when dependencies are complete. Deterministic resizing, watermarking and assembly; no duplicate AI generation solely for previews. Notify completion through deduplicated notification; user returns to persisted state using authorised access.
6. On rate limits use bounded exponential backoff with jitter and provider retry guidance. Distinguish transient, permanent, policy and ambiguous failures. On deploy/restart, resume version-compatible jobs; do not silently lose accepted work. Provide cancel/pause and support path; already-running calls may finish and incur charges.

Keep current solution if it passes critical tests and meets cost/throughput targets. If it cannot reliably wake/resume jobs under Vercel's execution/cron limits, evaluate Vercel durable Workflow/Queues, Trigger.dev, or Supabase Queues + compatible worker. These are candidate capabilities to verify, not pre-selected purchases. A persistent queue alone does not execute work; a durable scheduler/consumer is still required. Compare only relevant options with identical representative workload, mocked first, using measured time-to-complete, cost, provider limits, operational complexity, recovery, vendor dependence and migration risk. Prefer managed services when appropriate; dedicated always-on workers only if justified. Keep business state in Supabase and isolate provider-specific orchestration where useful without overengineering.

## 5. Financial feasibility and infrastructure inventory

All business reporting in AUD. Store native USD/provider currency, FX rate/date, taxes and estimates separately. No sale price, subscription, budget or margin is approved by this document. Claude's DALL-E/GPT-4 $0.50–$0.70 example and $4.99–$9.99 pricing are unverified historical assumptions, not usable live rates. Confirm actual models/settings and current pricing.

### 5.1 Minimal cost model

Track representative cohort(s) of new requests, including pre-book character/identity generations, script, images (cover + interiors + reference inputs), retry/regeneration, moderation if charged, compute, storage/egress, email, payment fees, refunds, acquisition and applicable tax. Allocate failed/abandoned work, rather than measuring only successful books. Reconcile logs to provider bills; record uncertainty and missing cost separately. Monitor fixed monthly expenses too.

Definitions for a simple sample-then-pay cohort (all AUD; use observed means and a conservative upper estimate for reservations):
- N = unique eligible sample starts; c = paid conversion fraction; S = variable sample cost per start (including failed/abandoned samples and allocated character/setup cost).
- C = incremental cost per paid order after sample; include retries, failures, paid completion, processing, storage/egress and fulfilment where relevant. Avoid double-counting reused sample assets.
- P = average collected revenue per paid order excluding GST where applicable and net of discounts/refunds; F = average payment/chargeback fees and other per-sale costs not already in C; A = acquisition/other variable cost per start not already in S; H = monthly fixed overhead.
- Expected monthly contribution before fixed overhead = N * (c * (P - C - F) - S - A).
- After modelled fixed overhead = N * (c * (P - C - F) - S - A) - H. This is not accounting net profit; include other labour, tax and obligations separately.
- Effective variable cost per paid order = (S + A)/c + C + F, for c > 0.
- Break-even conversion at volume N = (S + A + H/N)/(P - C - F), provided the denominator and N are positive. If > 100%, the offer cannot break even at these inputs. For paid-upfront compare equivalent cohorts and include costs incurred before checkout.

Illustrative only: S=$1, C=$2, P=$9.99, F=$0.50, A=$0.50, H=$90, N=1,000. At 20% conversion, effective variable cost/sale = $10.00; after fixed overhead = -$92. At 40%, variable cost/sale = $6.25; after fixed overhead = $1,406. Break-even conversion including fixed overhead = 1.59/7.49 = 21.2%. These are invented AUD inputs, not StoryMe prices, forecasts or current provider quotes. Replace with measured data. Run one downside/base/upside comparison using actual cost distribution, plausible conversion and retry rates; avoid elaborate forecasts until paid data exists.

Owner decision: choose margin target after all relevant variable costs, including acquisition, not merely AI gross margin. Claude's suggested 70%+ after AI is a hypothesis, not a requirement. Define acceptable downside spend and when to change sample size/price or switch to paid-upfront. Free preview does not mean free generation; watermarking is asset protection, not cost protection. Tokens represent entitlements, not cash revenue earned per book; reconcile prepayments/unused tokens and refund liabilities with appropriate accounting advice.

### 5.2 Provider cost register — fill during L2

| Provider/category | Existing/proposed | Capture before commitment |
|---|---|---|
| Domain/DNS | New professional domain; registrar/DNS TBD | registration, renewal, ownership, eligibility, email DNS |
| Vercel | Existing; commercial plan candidate | seats, base fee, credits, duration/cron, compute CPU/memory, bandwidth, invocations, overages |
| Supabase | Existing | project/compute, DB/storage/egress, auth, Realtime, backups and restore costs |
| OpenAI | Existing per Claude | model pricing, input/reference/output costs, limits, retries, data handling, billing |
| Background job provider | None additional by default | concurrency, compute/waiting, queue operations, billing and migration only if needed |
| Stripe | Proposed | actual AU fees, international cards/FX, refunds/disputes, payout timing |
| Transactional email | Existing if available, otherwise managed provider | base fee, email quota/overage, domain verification |
| GitHub/monitoring/other packages | Verify existing | seats/CI, observability retention, licences, alerts and usage |

For each: record date, link/quote, actual plan, currency, tax, included quota, overage unit price, account limit, fixed/monthly expected and downside cost, owner decision, upgrade trigger. Check official current terms/prices before purchase; do not copy historic quotes as current. Review storage growth = new asset bytes per book * retained books + versions/backups; separately model delivered bytes, repeated preview downloads and egress. Budget for both storage and traffic. Verify optional services only when they materially solve a problem.

Useful official references for later verification (not newly verified quotes):
- Vercel: https://vercel.com/pricing ; https://vercel.com/docs/functions/configuring-functions/duration ; https://vercel.com/docs/limits ; https://vercel.com/docs/queues
- Supabase: https://supabase.com/pricing ; https://supabase.com/docs/guides/queues ; https://supabase.com/docs/guides/platform/billing-on-supabase
- OpenAI: https://openai.com/api/pricing/ ; https://developers.openai.com/api/docs/guides/image-generation ; https://developers.openai.com/api/docs/guides/rate-limits ; https://developers.openai.com/api/docs/guides/your-data
- Trigger.dev: https://trigger.dev/pricing
- Stripe: https://stripe.com/au/pricing ; https://docs.stripe.com/checkout/fulfillment ; https://docs.stripe.com/webhooks
- Australian privacy/consumer guidance: https://www.oaic.gov.au/ ; https://www.accc.gov.au/business/selling-products-and-services

## 6. Mandatory critical checks

These ten practical check groups consolidate the master plan's T01–T25; use prefix LT to avoid changing its original test IDs. Run focused checks when implementing and repeat relevant deployed checks before launch. Record actual command/steps, environment/revision, result, metrics and evidence path. Use synthetic assets and mocked costs; explicitly label simulations. Do not mark an unrun test passed.

| ID | Test group | Pass condition |
|---|---|---|
| LT1 | Browser independence | Submit, close browser/log out, no live client. Normal job completes without an active client; injected failures separately reach a recoverable or explicit terminal state. Authenticated return shows correct persisted status. |
| LT2 | Recovery | Simulate worker timeout, restart/deploy, queue/dispatch gap, upload/DB commit failure and stuck lease. Accepted work remains recoverable, saved pages reused, no silent loss or endless retry. |
| LT3 | Idempotency/concurrency | Duplicate submit, repeated trigger and racing claims. One logical book/request and canonical result per page; ambiguous provider outcome handled explicitly, no blind duplicate billing. |
| LT4 | Spending/token reservation | Concurrent admissions/debits/retries at remaining cap, day rollover, failure and coupon. Reservations cannot overspend configured budget or token balance; ledger reconciles. |
| LT5 | Pause and provider limits | Pause while queued/in-flight; inject rate limits and permanent failures. No new paid calls admitted after pause takes effect; account conservatively for already-authorised/in-flight calls and check immediately before dispatch; exposure visible; bounded backoff, retry and recovery. |
| LT6 | Payment integrity | Stripe test mode success/failure, duplicate/out-of-order/invalid webhook, wrong order/amount and reconciliation/refund. Exactly one legitimate entitlement credit, no credit for unpaid order. |
| LT7 | Access control | Two accounts and anonymous client attempt cross-account DB/API/storage access, token/admin abuse, unpaid originals, expired URLs. All unauthorised access denied server-side. |
| LT8 | Privacy and deletion | Synthetic photo upload with consent, invalid upload/content handling, account/book deletion and retained-data policy. Derived assets/access removed as documented; logs redacted. |
| LT9 | Customer journey and quality | Mobile/desktop sample, payment, progress/resume, failed page recovery, preview, download and email. Quality acceptable, messaging accurate, no unnecessary regeneration. |
| LT10 | Capacity and operational recovery | Bounded mocked burst at pilot target plus overload; queue limits/backpressure, no lost accepted jobs, accurate status, alerts, restore and rollback exercised. Record throughput, p95 wait/latency, errors and costs. |

No requirement to automate every check before beta; money, authorisation and concurrency regressions warrant automated coverage where feasible. A failure in a mandatory group blocks related live functionality; no beta exceptions for privacy, payment integrity or uncontrolled cost. For high-scale tests use isolated environment and mocks, not production accounts.

## 7. Scale roadmap and measurable upgrade triggers

Separate three quantities: simultaneous customer submissions, active image requests, and completed books/day. A thousand incoming requests do not require a thousand simultaneous workers. Accept only what durable capacity and budget permit; queue with honest status/ETA or reject gracefully. Do not promise instant generation at arbitrary load.

Planning example (not measured capacity): 15 interior images + 1 cover = 16 image jobs/book, before character/setup calls or retries. At 60 seconds average per image and 100 active requests, ideal throughput is 100 images/minute or 375 books/hour. A 1,000-book burst produces 16,000 image jobs; ideal queue clearance is about 160 minutes, excluding dependencies, failures, other calls and provider constraints. Effective throughput is the minimum of worker capacity, API quotas, database/storage limits and budget. Increase concurrency only with confirmed rate-limit headroom and measured costs. Measure actual provider/model request/token/image limits and latency distribution; respect all relevant dimensions. Estimate backlog ETA conservatively using observed effective throughput.

| Stage | Proposed load | Validation / decision |
|---|---|---|
| Private beta | 10–20 total invited users | Observe core flow; conservative concurrency and spend. |
| Soft launch | 10–20 books/day | Validate real sales, reliability and unit economics; mock burst above pilot cap and verify rejection/queueing. |
| Early growth | 100 books/day (~1,600 page/cover images) | Measure p95 queue and completion time, rate-limit errors, cost and connection pressure; optimise current stack. |
| Established | 1,000 books/day (~16,000 images) | Mock 1,000 simultaneous distinct submissions; verify durable acceptance up to configured capacity, overload responses, fair processing, recovery and DB/storage/egress headroom. Benchmark alternative orchestration only if needed. |
| Larger scale | 10,000 books/day (~160,000 images) | Mock staged 10,000-book backlog, recording corresponding page-task count and bounded acceptance; test sustained workload, data growth, restore and incident handling. Assess dedicated workers/queue provider and negotiated limits using TCO. |

Daily volumes and simultaneous bursts are independent scenarios, not verified throughput. Include setup tasks and retries in real projections. Synthetic load tests must not create thousands of billable AI requests. Choose owner-approved service targets before scaling: p95 acceptance latency, p95 queue/total delivery time, successful/recoverable completion rate, retry and rate-limit error rate, maximum per-book cost, budget exposure and support workload. Proposed review triggers (calibrate with baseline, not vendor guarantees): sustained queue ETA beyond agreed promise; <20% provider headroom at expected load; recurring worker timeouts or failed recovery; sustained DB connection/CPU pressure or slow queries; projected storage/egress overage; cost forecast or contribution missing target by >10%; repeated customer-visible failures. Never raise spending merely to reduce queue time without checking economics.

When trigger occurs: diagnose bottleneck; optimise existing stack; compare smallest plan upgrade vs alternative on same workload; include engineering and ongoing cost; seek approval; canary with versioned/drained in-flight jobs, data reconciliation and rollback. Pause expansion if payment/privacy/spend/reliability is unsafe. Maintain recovery/runbook and retain master plan's deeper design as reference.

## 8. Decisions and changes from Claude's v1.0 (reasoning)

This revision is a hybrid, not a rejection of Claude's approach. Claude's repository/session-history evidence makes the original greenfield-style process unnecessary. The master plan remains useful for long-term risk and architecture questions. The following changes are proposed, pending owner adoption.

| Ref | Change / decision | Reasoning and objectives | Status |
|---|---|---|---|
| D01 | Replace long read-only audit with targeted L1 verification and fixes | Existing features reported; prove durability without freezing development. O2/O4/O8/O10 | Proposed |
| D02 | Existing orchestration first; alternatives conditional | Avoid unnecessary migration, but implementation is not proof of reliability. O2/O3/O4/O5/O8 | Proposed |
| D03 | Reinstate domain and infrastructure work early | Owner explicitly wanted proper URL and commercial hosting; inspect all third-party costs. O5/O8/O9 | Proposed |
| D04 | Spending protection before live payment/expanded generation | Completed-log alerts and token checks alone miss in-flight financial exposure. O1/O5/O12 | Proposed |
| D05 | Measure real model costs and cohort economics; remove assumed DALL-E/GPT-4 prices | Cost of non-buyers, characters, retries, currency, fees and marketing may change viability. O1/O5/O7 | Proposed |
| D06 | Capped sample + paid completion using existing tokens | Preserve customer preview experience; reduce unpaid generation; vary size based on evidence. O1/O5/O7 | Hypothesis; price/sample pending |
| D07 | Ten focused mandatory test groups, not 25 formal pre-launch tests | Keep critical payment, privacy, cost and recovery assurance without bureaucratic overhead. O2–O7/O12 | Proposed |
| D08 | Consent, content controls and deletion before private beta/public collection | Personal and children's photos require responsible handling; not a post-launch optional improvement. O6/O11 | Proposed |
| D09 | Isolate test data and credentials; no mandatory duplicate paid staging stack | Prevent live charges/data exposure while maintaining low operating overhead. O5/O6/O8/O9 | Proposed |
| D10 | Capped beta/soft launch with measurable scale triggers | Learn from real users without paying for hypothetical enterprise capacity. O1/O3/O5/O7/O12 | Proposed |
| D11 | Lightweight decision log and current-task pointer; master retained | Avoid repetitive ADR/gates; preserve objective IDs and historical reasoning. O8/O10 | Proposed |
| D12 | Remove calendar promises and fixed unapproved spend thresholds | Actual implementation complexity, quotas, budget and beta results are unknown. O1/O5/O12 | Proposed |

Open owner decisions: domain/registrar; commercial plans and monthly budget; actual price and token/SKU rules; sample limit; daily/monthly spend, per-book exposure and acceptable loss; launch jurisdictions/privacy policy; beta and live launch approval; capacity/service targets. Record approvals, alternatives and evidence here or linked decision notes. Historical master-plan ADRs remain useful but are not compulsory forms. Do not overwrite their history; cross-reference when a decision supersedes one.

## 9. Operating risks and response

| Risk | Prevent / detect | Response |
|---|---|---|
| Runaway costs or free-preview abuse | Atomic reservations, caps, account limits, live spend/exposure alerts | Pause admissions and paid calls, reconcile, adjust caps only with approval. |
| Job lost/duplicated or stuck | Durable state, claims/leases, reconciliation, bounded retries | Recover existing pages, isolate uncertain outcomes, notify affected users. |
| API rate limits / provider outage | Backpressure, bounded retries, queue ETA and headroom | Reduce concurrency/admission, communicate wait, pause or refund where appropriate. |
| Payment or token corruption | Verified webhooks, idempotent transactions, entitlement checks | Stop affected checkout/credits, reconcile orders and ledger, resolve support cases. |
| Photo/data exposure or inappropriate content | Private assets, RLS, consent, moderation, deletion and monitoring | Contain, revoke access, investigate and meet applicable notification obligations. |
| Poor quality or negative contribution | Representative quality reviews, funnel/cost metrics | Improve prompts/settings, price or sample size; don't optimise cost at expense of quality. |
| Infrastructure outage or migration failure | Backups (DB + assets), safe deploy/rollback, operational alerts | Restore or rollback, reconcile in-flight jobs and paid orders. |

## 10. Session tracking — maintain this section

Current task: L1.1 (NEXT). The original Claude plan reports working functionality; all launch checklist boxes remain unverified in this rewrite. Do not mark historical completed features as needing a rebuild. No code, deployment, subscription, payment or account changes have been made by this document revision.

Evidence: attach short notes with repository file paths, commands and results. Detailed logs/test fixtures can live in docs/evidence/; use redacted or synthetic material. Relevant master-plan section/objective may be linked. Keep this file concise: archive verbose session detail instead of expanding indefinitely.

Session record template:
- Date / task ID / status / objectives:
- Changes and why (including files):
- Tests actually run and results / evidence paths:
- Costs and approved budget / reservations:
- Decisions or assumptions changed, owner approval where needed:
- Blockers and risks / independent work allowed:
- Exactly one next task and reason:

Revision history:
- 2026-12-02 v1.0: Claude rewrote roadmap around deployed functionality and fast launch. See STORYME_PLAN_REASONING.md.
- 2026-12-02 v1.1: ChatGPT combined Claude's launch strategy with the owner's original infrastructure/scalability goals; added targeted validation, cost safety, provider review, practical tests and growth thresholds. Based on supplied plans, not independent code/account inspection. No vendor prices or capacity claims newly verified; all illustrative inputs require validation.

End of active plan.
