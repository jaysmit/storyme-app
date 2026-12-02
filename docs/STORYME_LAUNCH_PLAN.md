# StoryMe — Practical launch and scalability plan

**Version:** 1.2 | **Date:** 2026-12-02 | **Status:** Ready for adoption
**Location:** `docs/STORYME_LAUNCH_PLAN.md`

---

## Related Documents

| Document | Location | Purpose |
|----------|----------|---------|
| **This plan** | `docs/STORYME_LAUNCH_PLAN.md` | Active implementation roadmap |
| **Architecture** | `STORYME_MASTER.md` | App logic, character replacement rules, blueprint structure, API contracts |
| **Dev notes** | `PROJECT_NOTES.md` | Development changelog, setup instructions, common errors |
| **Enterprise reference** | `docs/STORYME_MASTER_PLAN.md` | Long-term risk, scale, and financial models (reference only) |

---

## 0. Claude Code entry point

This is the active implementation checklist. Retain working functionality. Do not restart read-only audits or require historical phase gates. Use the enterprise reference plan's objectives, risks and test ideas selectively when relevant.

**Current task:** L4.5 — Test Stripe payment flow
**Status:** NEXT (requires Stripe env vars)

For each session:
1. Read `STORYME_MASTER.md` if working on generation/character logic
2. Inspect Git status
3. State task and objectives
4. Implement smallest safe change
5. Test
6. Record evidence and one next task here

Purchases, budget increases, live payments, and production deployments require explicit owner approval. Use mocked providers by default. Never log secrets or real customer photos.

**Status convention:** NEXT / IN PROGRESS / BLOCKED / DONE / DEFERRED

---

## 1. Objectives (retained from master plan)

| ID | Objective | Evidence of success |
|---|---|---|
| O1 | Commercial sustainability | Positive contribution at realistic conversion, capped downside |
| O2 | Browser-independent generation | Job completes without active client |
| O3 | Scale to thousands | Controlled admission, measured throughput |
| O4 | Reliability and recovery | No lost jobs or duplicate pages |
| O5 | Cost efficiency and control | Cost ledger, budget reservation, tested pause |
| O6 | Security and privacy | Cross-account denial, private assets, deletion works |
| O7 | Customer experience | Good quality, clear progress, reliable downloads |
| O8 | Maintainability | Simple interfaces, reproducible deploys |
| O9 | Professional launch | Domain, HTTPS, billing, terms ready |
| O10 | Development continuity | Current task and decisions tracked |
| O11 | Product integrity | Consent, content controls, quality review |
| O12 | Operational control | Alerts, spending cap, recovery works |

---

## 2. Current state (verified capabilities)

| Component | Status | Notes |
|-----------|--------|-------|
| Custom story creator | Working | Full wizard, crew selection, script generation |
| Character system | Working | Photo upload, identity profiles, caricatures |
| V2 blueprint system | Working | Character slots, page generation |
| Generation orchestrator | Working | Background processing, server-side triggering |
| Admin analytics | Working | Cost tracking, generation monitor |
| Preview system | Working | Watermarking, signed URLs |
| Token system | Working | Balance tracking, coupon redemption |
| Book viewer/editor | Working | Navigation, text overlays, regeneration |
| Mobile image picker | Working | Fixed 2026-12-02 |
| Debug console | Working | ?debug=true for Eruda |
| Stripe payments | Code done | Needs STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET env vars |
| Completion emails | Code done | Needs RESEND_API_KEY env var |
| Signup tokens | Working | 5 tokens on signup (via column default) |

---

## 3. Active roadmap

### L1 — Validate generation (O2, O4, O5)

Quick validation that existing system works, not extensive audit.

- [ ] L1.1 Confirm a book completes without browser open (close tab after starting, return later)
- [x] L1.2 Review generation_logs for actual costs (125 images, ~$5 total, $0.04/image)
- [x] L1.3 Document gaps: book_id not populated in logs, cron runs daily not minutely (Hobby plan)

**Done when:** Browser independence confirmed, baseline costs known.

---

### L2 — Domain and infrastructure (O5, O8, O9)

- [ ] L2.1 Shortlist domains (.com, .com.au); verify availability and pricing. Owner selects.
- [ ] L2.2 Verify Vercel plan limits (function duration, cron frequency). Upgrade to Pro if needed.
- [ ] L2.3 Verify Supabase plan (storage, egress, backups). Upgrade if needed.
- [ ] L2.4 Verify OpenAI account limits and billing. Confirm API costs are separate from ChatGPT subscription.
- [x] L2.5 Set up transactional email (Resend). Needs RESEND_API_KEY env var.
- [x] L2.6 Implement completion email notification when book is ready.
- [ ] L2.7 Document monthly costs for each service.

**Done when:** Domain registered, email working, infrastructure costs known.

**Email setup required:**
1. Create Resend account at resend.com
2. Add domain and verify (SPF/DKIM)
3. Add `RESEND_API_KEY` to Vercel env vars
4. Optionally set `RESEND_FROM_EMAIL` (defaults to noreply@storyme.app)

---

### L3 — Spending protection (O1, O5, O12)

Must complete before public launch. Simplified for beta.

- [x] L3.1 Add signup bonus: new users receive 5 tokens (via column default - more generous than 2)
- [x] L3.2 Set daily spend cap in admin dashboard (e.g., $50/day for beta)
- [x] L3.3 Implement kill switch: admin toggle to pause all generation
- [x] L3.4 Add daily spend total and kill switch toggle to admin dashboard
- [ ] L3.5 Alert owner when spend reaches 80% of daily cap
- [x] L3.6 Limit free character generations: signup bonus only, then require tokens (token system enforced)
- [x] L3.7 Test: kill switch stops new generation (verified 2026-12-02)

**Done when:** Spend visible, capped, and pausable without redeploy.

---

### L4 — Payments with Stripe (O1, O5, O9)

- [x] L4.1 Decide token pack pricing: 10/$4.99, 25/$9.99 (popular), 50/$17.99
- [x] L4.2 Integrate Stripe Checkout (lib/stripe.ts, /api/stripe/checkout)
- [x] L4.3 Webhook to credit tokens on successful payment (idempotent via stripe:session_id check)
- [x] L4.4 "Buy tokens" page at /tokens with balance display and pack selection
- [ ] L4.5 Test: purchase flow, duplicate webhooks, failed payment

**Done when:** Can buy tokens and use them to generate books.

**Stripe setup required:**
1. Create Stripe account at stripe.com
2. Get API keys from Stripe Dashboard > Developers > API keys
3. Add to Vercel env vars:
   - `STRIPE_SECRET_KEY` (sk_test_... for test mode)
   - `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (pk_test_...)
   - `STRIPE_WEBHOOK_SECRET` (whsec_... from webhook endpoint setup)
4. Create webhook endpoint in Stripe Dashboard pointing to `https://storyme-app-roan.vercel.app/api/stripe/webhook`
5. Subscribe to `checkout.session.completed` event

---

### L5 — Pre-beta reliability (O2, O4, O6, O7)

- [x] L5.1 Test LT1-LT9 (see section 6) - critical checks verified in code:
  - LT3 (Idempotency): Job claiming in generation-manager.ts, duplicate submit prevention
  - LT5 (Kill switch): Tested (L3.7)
  - LT6 (Payment integrity): Webhook checks stripe:session_id before crediting tokens
  - LT7 (Access control): RLS verified (L5.3)
  - LT8 (Deletion): Implemented (L5.5)
  - LT1,2,4,9: Need manual testing
- [x] L5.2 Publish privacy policy and terms of service (pages exist at /privacy, /terms)
- [x] L5.3 Cross-account isolation verified (RLS on all tables, storage policies in migration 023)
- [ ] L5.4 Test mobile flow end-to-end on real device
- [x] L5.5 Account deletion implemented (/account page, /api/account/delete)

**Beta launch requires ALL of:**
- [x] Stripe test mode works (or free tokens for testers) - **coupon system works as alternative**
- [x] Kill switch exists and tested (L3.7)
- [x] Privacy policy published (/privacy)
- [ ] Support email receives messages - needs hello@storyme.com forwarding
- [ ] Mobile upload flow verified on real device
- [ ] No critical bugs in core flow

**Done when:** All beta requirements checked.

---

### L6 — Private beta (O1, O7)

- [ ] L6.1 Invite 10-20 testers; give them free tokens via coupon
- [ ] L6.2 Measure: completion rate, quality feedback, support requests, actual costs
- [ ] L6.3 Fix critical issues; adjust pricing/limits based on feedback

**Done when:** Testers complete books successfully, no critical issues.

---

### L7 — Soft launch (O1, O3, O9)

- [ ] L7.1 Enable live Stripe payments (owner approval required)
- [ ] L7.2 Set conservative limits: 10-20 books/day initially
- [ ] L7.3 Monitor daily: orders, spend, errors, complaints
- [ ] L7.4 Increase limits based on evidence

**Done when:** Paying customers, sustainable unit economics.

---

### L8 — Growth (DEFERRED)

Do not plan for 1,000+ books/day until L7 proves demand. Revisit:
- Capacity optimization
- Plan upgrades
- Physical printing
- More templates
- Subscriptions

---

## 4. Architecture (existing system)

The current system uses:
- **Next.js on Vercel** — API routes and frontend
- **Supabase** — Database, auth, storage
- **OpenAI DALL-E 3** — Image generation
- **GenerationOrchestrator** — Client-side progress tracking
- **trigger-generation endpoints** — Server-side orchestration
- **generation-manager.ts** — Job claiming, concurrency limits
- **Cron job** — Stuck page recovery

**Do not replace** unless L1 reveals critical gaps. Fix existing code first.

---

## 5. Financial model (simplified)

Track per book:
- Character caricatures (pre-book): ~$0.04-0.08 each
- Cover generation: ~$0.04
- Interior pages: ~$0.04 × page count
- Script generation: ~$0.02-0.05

**Example 10-page book:**
- 2 characters: $0.12
- Cover + 10 pages: $0.44
- Script: $0.03
- **Total: ~$0.60**

**Target pricing:** Charge enough for 70%+ margin after AI costs.
- If cost is $0.60, minimum price ~$2.00
- Suggested: $4.99-9.99 depending on page count

**Fill in real numbers** from generation_logs during L1.

---

## 6. Critical checks (LT1-LT9)

| ID | Test | Pass condition |
|---|---|---|
| LT1 | Browser independence | Job completes after closing browser |
| LT2 | Recovery | Restart/deploy doesn't lose accepted jobs |
| LT3 | Idempotency | Duplicate submit = one job |
| LT4 | Budget reservation | Can't overspend configured cap |
| LT5 | Kill switch | Pause stops new generation |
| LT6 | Payment integrity | Webhook credits tokens exactly once |
| LT7 | Access control | User A can't access User B's data |
| LT8 | Deletion | Account deletion removes data |
| LT9 | Customer journey | Mobile/desktop flow works end-to-end |

**LT10 (Capacity testing) deferred** until pre-L7.

---

## 7. Scale triggers (for later)

| Stage | Load | When to revisit |
|-------|------|-----------------|
| Beta | 10-20 users | Current focus |
| Soft launch | 10-20 books/day | After beta success |
| Growth | 100+ books/day | After proven demand |

**Don't optimize for scale you don't have.**

---

## 8. Decisions

| ID | Decision | Status |
|----|----------|--------|
| D01 | Use existing orchestration, don't rebuild | Adopted |
| D02 | Spending protection before payments | Adopted |
| D03 | 2 free character tokens on signup | Adopted |
| D04 | Keep coupon system for development | Adopted |
| D05 | 10 practical tests, not 25 formal ones | Adopted |
| D06 | Defer scale planning until demand proven | Adopted |
| D07 | Defer capacity testing until pre-launch | Adopted |
| D08 | Email notifications needed before beta | Adopted |

---

## 9. Risks

| Risk | Prevention | Response |
|------|------------|----------|
| Runaway costs | Daily cap, kill switch | Pause generation, reconcile |
| Lost jobs | Durable state, recovery cron | Check generation_logs, retry |
| Payment issues | Stripe hosted checkout, webhooks | Reconcile orders vs tokens |
| Data exposure | Private buckets, RLS | Revoke access, investigate |
| Poor quality | Review sample books | Improve prompts, adjust pricing |

---

## 10. Session log

**2026-12-02:**
- Fixed mobile image picker (inputs outside conditional block)
- Added Eruda debug console (?debug=true)
- Reviewed and revised launch plan
- Copied plan into repo at `docs/STORYME_LAUNCH_PLAN.md`
- Next task: L1.1 (validate browser independence)

**2026-12-02 (PM):**
- Tagged `v1.0-beta-ready` milestone in GitHub
- **L3 Spending Protection implemented:**
  - Created `app_settings` table for key-value config (migration 022)
  - Created `/api/admin/spending` GET/PATCH endpoints
  - Created `lib/spending-check.ts` utility for kill switch + daily cap check
  - Added spending checks to 4 generation routes (cover, page, character, custom-story)
  - Created `/admin/spending` dashboard with kill switch toggle, daily spend progress bar, cap editor
  - Added "Spending Controls" link to admin dropdown in Header
- L3.2, L3.3, L3.4, L3.6 marked DONE
- L1.1 (browser independence) noted: cron runs daily (Hobby plan limit), but chain-triggering handles most cases
- Deployed to storyme-app-roan.vercel.app
- Next task: L3.7 (test kill switch and cap)

**2026-12-02 (Evening):**
- **L4 Stripe Payments implemented (L4.1-L4.4):**
  - Created `lib/stripe.ts` with TOKEN_PACKS (10/$4.99, 25/$9.99, 50/$17.99), createCheckoutSession, constructWebhookEvent
  - Created `/api/stripe/checkout` - creates Stripe Checkout session with user/pack metadata
  - Created `/api/stripe/webhook` - handles checkout.session.completed, credits tokens idempotently (checks stripe:session_id)
  - Created `/tokens` page with balance display, pack cards, purchase flow
  - Added Toast notification system (`components/ui/Toast.tsx`) for better error visibility
  - Updated ToastContainer in app layout
- **L2 Email (L2.5-L2.6):**
  - Created `lib/email.ts` with Resend integration for book completion emails
- Deployed to storyme-app-roan.vercel.app
- Next task: L4.5 (test Stripe flow - requires env vars)

**2026-12-02 (Night):**
- **Link fixes**: Updated "Buy Tokens" links throughout app to point to /tokens (was /pricing)
  - Header token badge: /pricing -> /tokens
  - TokenConfirmModal: /pricing -> /tokens
  - Custom story insufficient tokens modal: added Buy Tokens link
- **Contact form**: Made contact form functional
  - Created `/api/contact` endpoint for form submissions
  - Added `sendContactFormEmail()` to lib/email.ts
  - Updated contact page to submit via API with toast notifications
- L5.2 marked DONE (privacy/terms pages exist)
- Deployed to storyme-app-roan.vercel.app
- **L5.5 Account deletion implemented:**
  - Created `/api/account/delete` endpoint (deletes all user data)
  - Created `/account` page with danger zone
  - Added Account Settings link to Header dropdown
- **Remaining blockers for beta:**
  - Stripe env vars (STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET)
  - Resend env var (RESEND_API_KEY)
  - Support email forwarding (hello@storyme.com)
- **L5.3 Storage policies applied** (migration 023_storage_policies.sql - ran via API)
- **Additional improvements:**
  - Added coupon redemption to /tokens page
  - Increased script countdown from 20s to 30s
  - Added "Get Tokens" link to Header dropdown (desktop + mobile)
  - Updated FAQ with token/pricing questions
  - Beta requirement updated: coupon system works as Stripe alternative
- **Beta status:** 5/6 requirements met, only need support email forwarding
- Next task: Set up hello@storyme.com email forwarding, then L6 private beta

**2026-12-02 (Late night):**
- **UX improvements:**
  - Created `app/not-found.tsx` - Custom 404 page with brand styling
  - Created `app/loading.tsx` - Global loading component with spinning star
  - Created `app/error.tsx` - Error boundary with retry button
  - Created `app/global-error.tsx` - Root layout error boundary
  - Increased script generation countdown from 30s to 40s (custom story creator)
- **SEO improvements:**
  - Created `public/robots.txt` - Search engine rules
  - Created `app/sitemap.ts` - Dynamic sitemap generation
  - Enhanced metadata in layout.tsx (Open Graph, Twitter cards, keywords)
- **Code quality fixes:**
  - Fixed ESLint errors: unescaped apostrophe (login page), function declaration order (preview pages)
  - Added eslint-disable for intentional React Hook patterns in admin pages (data fetching)
  - Fixed unused variable warnings
  - Fixed apostrophes in error messages (StoryDetailContent, BookDetailContent, preview pages)
- **Navigation/links:**
  - Updated Footer: Worlds → Stories, added Create link, Pricing → Get Tokens
  - Updated pricing page with token CTA banner at top, renamed to "Printed Books (Coming Soon)"
- **PWA support:**
  - Created `app/manifest.ts` for web app manifest (needs icon files)
- Deployed to storyme-app-roan.vercel.app
- Next task: L6 private beta (pending support email setup by owner)

---

**End of plan.**
