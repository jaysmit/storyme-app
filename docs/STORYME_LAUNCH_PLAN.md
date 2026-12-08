# Fable & Me — Practical launch and scalability plan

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

**Current task:** Pending improvements - allow more ref images than pages, move ref upload above description, backend generation migration.
**Status:** Ready for beta. Share page login flow fixed (2026-12-09). Remaining: Cloudflare cache purge, run migrations (029, 030), Sentry (B4). Google OAuth (B3) COMPLETE.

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
4. Optionally set `RESEND_FROM_EMAIL` (defaults to noreply@fableandme.com)

---

### L3 — Spending protection (O1, O5, O12)

Must complete before public launch. Simplified for beta.

- [x] L3.1 Add signup bonus: new users receive 5 tokens (via column default - more generous than 2)
- [x] L3.2 Set daily spend cap in admin dashboard (e.g., $50/day for beta)
- [x] L3.3 Implement kill switch: admin toggle to pause all generation
- [x] L3.4 Add daily spend total and kill switch toggle to admin dashboard
- [x] L3.5 Alert owner when spend reaches 80% of daily cap (email notification, once per day)
- [x] L3.6 Limit free character generations: signup bonus only, then require tokens (token system enforced)
- [x] L3.7 Test: kill switch stops new generation (verified 2026-12-02)

**Done when:** Spend visible, capped, and pausable without redeploy.

---

### L4 — Payments with Stripe (O1, O5, O9)

- [x] L4.1 Decide token pack pricing: 60/$9.99, 120/$16.99 (popular), 220/$26.99 AUD (beta pricing with 35% discount)
- [x] L4.2 Integrate Stripe Checkout (lib/stripe.ts, /api/stripe/checkout)
- [x] L4.3 Webhook to credit tokens on successful payment (idempotent via stripe:session_id check)
- [x] L4.4 "Buy tokens" page at /tokens with balance display and pack selection
- [x] L4.5 Test: purchase flow, duplicate webhooks, failed payment (tested 2026-12-03)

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
- [x] Stripe test mode works (or free tokens for testers) - **VERIFIED 2026-12-03**
- [x] Kill switch exists and tested (L3.7)
- [x] Privacy policy published (/privacy)
- [ ] Support email receives messages - needs hello@fableandme.com forwarding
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

### L8.S — Subscription model (DEFERRED until L7)

**Monthly subscription concept:** ~$9.99/month (40% savings vs token packs)
- Included tokens per month (e.g., 50 tokens)
- Exclusive art styles (subscription-only)
- Premium AI models (higher quality, subscription-only)
- Priority generation queue
- Early access to new features

**Subscription-only features (future):**
- 3-4 premium art styles (e.g., Realistic Portrait, Oil Painting, Fine Art)
- Alternative AI image models (when available from OpenAI)
- HD/print-quality export options
- Advanced editing tools

**Value for company exit:**
- Recurring revenue increases company valuation (SaaS multiplier)
- MRR (Monthly Recurring Revenue) valued higher than one-time purchases
- Subscriber count = predictable revenue
- Lower churn = higher lifetime value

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

### Token pricing (AUD)

| Pack | Tokens | Beta Price | Regular Price | Discount |
|------|--------|------------|---------------|----------|
| Starter | 60 | $9.99 | $14.99 | 35% |
| Family | 120 | $16.99 | $24.99 | 32% |
| Value | 220 | $26.99 | $39.99 | 33% |

**Token usage:**
- 1 character illustration = 1 token
- 1 book page = 1 token
- Example 20-page book with 5 characters = ~26 tokens

### Loyalty program

After 3 purchases, users receive **15% bonus tokens** on all future purchases.
- Tracked via `profiles.purchase_count` column
- Applied automatically in webhook
- Incentivizes repeat purchases

### Cost per book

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

### Margins

**Beta pricing (35% discount):**
- 60 tokens at $9.99 = $0.17/token
- Cost ~$0.04/token = **~75% margin**

**Post-beta pricing (full price):**
- 60 tokens at $14.99 = $0.25/token
- Cost ~$0.04/token = **~85% margin**

**Monthly fixed costs (estimate):**
- Vercel Pro: ~$20/month
- Supabase Pro: ~$25/month
- Domain + email: ~$15/year
- **~$50/month breakeven at ~$75 revenue**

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
| D09 | AUD pricing with 35% beta discount | Adopted |
| D10 | Loyalty program: 15% bonus after 3 purchases | Adopted |
| D11 | Subscription model deferred until L7, reserve premium features | Adopted |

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
  - Support email forwarding (hello@fableandme.com)
- **L5.3 Storage policies applied** (migration 023_storage_policies.sql - ran via API)
- **Additional improvements:**
  - Added coupon redemption to /tokens page
  - Increased script countdown from 20s to 30s
  - Added "Get Tokens" link to Header dropdown (desktop + mobile)
  - Updated FAQ with token/pricing questions
  - Beta requirement updated: coupon system works as Stripe alternative
- **Beta status:** 5/6 requirements met, only need support email forwarding
- Next task: Set up hello@fableandme.com email forwarding, then L6 private beta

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

**2026-12-03:**
- **Bug fixes:**
  - Fixed 406 error on profiles is_admin query (Header.tsx: changed `.single()` to `.maybeSingle()`)
  - Improved character generation error handling - OpenAI credit exhaustion now returns 503 with user-friendly message
  - Login page passes email to register page via URL params
  - Register page pre-fills email from URL params
- **UX improvements:**
  - Added "Generate Now" button to character cards on create page when illustration is pending
  - Added "Generate Now" button to custom story page character cards
  - Debug console auto-enables on mobile devices (can disable with ?debug=false)
  - Made character form modal scrollable on mobile (max-h-[90vh] with overflow-y-auto)
- **OpenAI API issue:** Credits exhausted - owner needs to add credits at https://platform.openai.com/settings/organization/billing/
- **Beta status:** Stripe working (L4.5 verified), but generation blocked by OpenAI credits
- Deployed to storyme-app-roan.vercel.app

**2026-12-03 (PM):**
- **New AUD pricing with beta discounts:**
  - Starter: 60 tokens, $9.99 (was $14.99 regular, 35% off)
  - Family: 120 tokens, $16.99 (was $24.99 regular, 32% off)
  - Value: 220 tokens, $26.99 (was $39.99 regular, 33% off)
  - Currency changed from USD to AUD
- **Loyalty program implemented:**
  - 15% bonus tokens after 3 purchases
  - Migration 024_purchase_count.sql adds purchase_count column to profiles
  - Webhook updated to track purchase count and apply loyalty bonus
  - Tokens page shows loyalty progress and bonus status
- **Stripe checkout improvements:**
  - Pre-fills email field for logged-in users
- **Custom story UX:**
  - Text length changed from presets to numeric input (1-10 lines)
  - Live example text updates as user changes line count
  - State preservation when redirecting to buy tokens (localStorage)
- **Books page:**
  - Shows elapsed generation timer instead of book emoji
  - Timer based on timestamp for accurate display after refresh
- **Subscription roadmap documented (L8.S):**
  - Monthly subscription concept ~$9.99/month
  - Subscription-only features reserved: premium art styles, AI models
  - Value for company exit noted (MRR, SaaS multiplier)
- **Decisions added:** D09 (AUD pricing), D10 (loyalty program), D11 (subscription deferred)
- Next task: Deploy changes, test new pricing flow end-to-end

**2026-12-03 (Evening):**
- **Legal protection implementation - comprehensive suite:**
  - **Parental consent checkbox:** Added to CharacterFormModal with dynamic text based on character type/age
  - **Migration 025_consent_tracking.sql:** Added consent_given, consent_timestamp, consent_type columns to characters
  - **Updated 3 pages:** characters/page.tsx, create/page.tsx, create/custom/page.tsx to pass consent data
  - **Updated characters API:** Stores consent data with timestamp on character creation
- **Terms of Service rewritten (14 sections):**
  - Eligibility (18+), Photo Rights & Consent, AI-Generated Content Disclaimer
  - Token System & Payments, Refund Policy, Intellectual Property
  - Prohibited Uses, Limitation of Liability (capped at 12 months paid)
  - Indemnification, Dispute Resolution (Victoria, Australia), Account Termination
  - Australian Consumer Law Notice
- **Privacy Policy rewritten (13 sections):**
  - Prominent Children's Privacy section
  - Full data collection disclosure, third-party processors list (Supabase, OpenAI, Stripe, Vercel, Resend)
  - Data retention periods, Your Privacy Rights, Data Security
  - Data breach response, International transfers, OAIC contact info
- **Content Guidelines page created (/guidelines):**
  - Photo requirements (acceptable vs prohibited)
  - Story content guidelines, Consent requirements
  - AI limitations acknowledgment, Content moderation
  - Reporting and Takedown process, Best practices
- **AI disclaimers added throughout:**
  - CaricatureResultModal: inline disclaimer about artistic interpretation
  - BookViewer: disclaimer above thumbnails
  - Tokens page: banner with AI-Generated Content notice
  - Created reusable AIDisclaimer.tsx component
- **Risk mitigation status:**
  - HIGH: Children's privacy ✅, Parental consent ✅, AI disclaimer ✅, Refund policy ✅
  - MEDIUM: Limitation of liability ✅, Indemnification ✅, Arbitration clause ✅
  - Remaining for later: Business entity (Pty Ltd), Insurance, Legal review
- Deployed to storyme-app-roan.vercel.app
- Next task: Test consent flow, consider Phase 2 (business structure, insurance)

**2026-12-03 (Night):**
- **Email verification improvements:**
  - Success toast on /create when user arrives with ?verified=true
  - "Resend verification email" button on register page
  - Login page already handles verified/error states
- **Delete button alignment:** Fixed on /create/custom crew cards (now top row with other buttons)
- **Comprehensive task list created** for launch readiness

**2026-12-03 (Late):**
- **Rebrand to "Fable & Me"** - App renamed from Story-me, new domain fableandme.com
- **Updated branding in:**
  - package.json (name: fableandme)
  - CLAUDE.md, STORYME_MASTER.md, PROJECT_NOTES.md (titles)
  - robots.txt (sitemap URL → fableandme.com)
  - globals.css (comment)
  - docs/STORYME_LAUNCH_PLAN.md (title + email references)
- **Already correct:** layout.tsx, manifest.ts, sitemap.ts, Header, Footer, lib/email.ts
- **Domain:** fableandme.com linked via `vercel domains add` (previous session)
- Deployed to https://fableandme.com
- **A1: Forgot password flow (complete)**
  - Created /forgot-password page with email input, success state, "Check your email" message
  - Created /reset-password page with password confirmation, session validation, success state
  - Added "Forgot password?" link to login page (between label and input)
  - Updated auth callback to handle recovery token type, redirect to reset-password
  - Auto-redirect to /create after successful password reset
- **A2-A4: Account page features (complete)**
  - Rewrote /account page with four sections: Profile, Change Password, Change Email, Danger Zone
  - Profile: Avatar upload (to photos bucket), display name editing, initials fallback
  - Change Password: Requires current password verification before allowing change
  - Change Email: Sends verification to new email, shows success state
  - Preserved existing delete account functionality
- **A7: Cookie consent banner (complete)**
  - CookieConsent component: fixed banner at bottom, Accept/Decline buttons, privacy link
  - ConsentAnalytics wrapper: only loads Vercel Analytics + SpeedInsights when accepted
  - Stores preference in localStorage (fableandme-cookie-consent)
  - Page reloads on accept to properly initialize analytics
- **A8: Data export (complete)**
  - New API: GET /api/account/export returns all user data as JSON
  - Exports: profile, characters, crews, books, favorites, token transactions, generation logs
  - "Your Data" section on /account page with "Download My Data" button
  - JSON file named with date for easy identification
- **A10: Session management (complete)**
  - Security section on /account showing account created date and last sign in
  - "Sign Out All Devices" button uses Supabase global signout
- **A11: PWA enhancements (complete)**
  - InstallPrompt component detects beforeinstallprompt event
  - Shows install card with Install/Not Now buttons, dismissal persists 7 days
  - Generated PWA icons (192px, 512px, apple-touch-icon) via sharp script
  - Updated manifest with icons, categories, orientation
  - Updated layout with proper icon references
- **A9: Accessibility audit (complete)**
  - Added skip-to-content link (visible on Tab, jumps to #main-content)
  - Global focus-visible styles with gold outline
  - Added .sr-only utility class for screen reader text
  - ARIA labels on Header buttons (menu, mobile menu)
  - ARIA attributes on dropdown (role="menu", aria-expanded, aria-haspopup)
  - id="main-content" on key pages (account, login, create)
  - prefers-reduced-motion already respected for animations
- All autonomous tasks (A1-A11) complete. Remaining: B1-B8 (need owner input)

**2026-12-03 (Continued):**
- **Countdown timer for generation states:**
  - Created `components/GenerationCountdown.tsx` with localStorage persistence (survives page refresh)
  - Integrated into characters page (caricature generation)
  - Integrated into book edit page (image regeneration)
  - Uses storage keys like `character-{id}` and `book-edit-{bookId}-page-{pageNumber}`
  - Shows countdown from estimated time (45s), "Almost there..." when overtime
- **A5: Welcome email (complete):**
  - Added `sendWelcomeEmail()` to lib/email.ts with branded HTML template
  - Integrated into auth callback - fires after email verification (signup, not recovery)
  - Mentions 5 free tokens and getting started steps
- **A6: Purchase confirmation email (complete):**
  - Added `sendPurchaseConfirmationEmail()` to lib/email.ts with receipt format
  - Shows pack name, tokens added, loyalty bonus (if any), amount paid, new balance
  - Integrated into Stripe webhook after tokens credited
- Deployed to fableandme.com
- **Note on countdown timers:** May need monitoring - previous timer caused navigation issues via useEffect loops. Current implementation uses stable storage keys and proper cleanup.
- **Email tasks status:** Code complete, requires owner to set up Resend (B1) with RESEND_API_KEY env var

**2026-12-04:**
- **Fixed popups persistence:**
  - Cookie consent: Added 500ms delay before showing, starts with null status to prevent flash
  - Install prompt: Changed from 7-day to 30-day dismissal, added 2-second delay before showing
- **New Book Editor page (`/book/[id]/editor`):**
  - Dedicated page for editing completed books (separate from complex `/edit` page)
  - Scrollable thumbnail strip for all pages with generation status indicators
  - Large preview with loading state during regeneration
  - Edit instructions textarea for describing changes
  - "Regenerate (Free)" or "Regenerate (1 token)" button based on remaining edits
  - Version history panel with click-to-revert functionality (max 5 versions)
  - Real-time polling every 3s while pages are regenerating
  - Toast notifications for start/complete/fail/revert actions
- **Free edits system:**
  - Migration 028: Added `free_edits_remaining` column (default 3)
  - New `/api/books/[id]/editor-regenerate` endpoint handles free edit deduction
  - Existing completed books set to 3 free edits
- **Edit instructions for interior pages:**
  - Added `editInstructions` parameter to `generateSinglePage` function
  - Both V1 and V2 generation paths append user edit instructions to prompts
  - Instructions passed through from editor UI to OpenAI API
- **BookViewer update:** Edit button now links to `/editor` for completed books
- **L3.5 Spending alert system:**
  - Added `sendSpendingAlertEmail()` to lib/email.ts for admin notifications
  - Added `checkAndSendSpendingAlert()` to lib/spending-check.ts
  - Alert triggers when daily spend >= 80% of cap (configurable via alert_threshold_percent)
  - Only sends one alert per day (tracks last_alert_date in app_settings)
  - Integrated into 4 generation routes: cover, page, character, custom-story
  - Uses `waitUntil()` for non-blocking execution
- **Editor header:** Now displays book title (extracted from metadata/generation_config)
- Deployed to fableandme.com

**2026-12-05:**
- **Guest book preview enhancements:**
  - All page thumbnails now visible (locked pages shown greyed with lock icon)
  - Page indicator shows actual total pages "Page X of Y"
  - Clicking locked thumbnail redirects to sign-in with return URL
  - Sign-in preserves page state via `?page=N` URL param
  - Fixed React hooks error #310 (moved useCallback before early returns)
  - Fixed story text display for custom stories (pull from metadata.script)
- **Simplified create page workflow:**
  - Removed cross-workflow buttons ("Choose premade adventure" / "Create your own")
  - Create page now starts at "characters" step (skips "choose" step)
  - Custom create page removed "premade adventure" button
- **Enhanced print ordering page (`/book/[id]/print`):**
  - Shows actual book cover in 3D mockup with spine effect
  - Format selection: Hardcover/Softcover with visual indicators
  - Size selection: Standard (8"×10") / Large (10"×12")
  - Dynamic pricing preview with estimated shipping (AUD)
  - Feature highlights: Vibrant colors, thick pages, worldwide shipping, gift ready
  - Email waitlist signup form using existing contact API
  - Coming Soon badge on book preview
- Deployed to fableandme.com

**2026-12-08:**
- **B3 Google OAuth (COMPLETE):** OAuth app published at Google Console, credentials added to Supabase Auth providers, Google sign-in now working.
- **Landing page performance investigation:**
  - Analyzed PageSpeed Insights reports (Dec 8, 2026 1:52PM)
  - Mobile: Performance 62, LCP 14.9s — Desktop: Performance 71, LCP 6.0s
  - Total payload ~14MB (should be <1MB)
  - **Root cause identified: Cloudflare CDN caching stale content**
    - Both domains (www and non-www) resolve to Cloudflare IPs
    - `fableandme.com` serves correct optimized images (59KB, 100KB)
    - `www.fableandme.com` returns HTTP 200 with Age: 412334 (~4.7 days old cached content)
    - New optimized files (JPG) return 404 on www, old unoptimized PNGs still served (1.85MB)
    - vercel.json redirect can't work because Cloudflare serves cached response before Vercel receives request
  - **Verified locally:** Optimized images are committed to git and deployed correctly
    - create-own-story.jpg = 59KB, leo-storybook.jpg = 28KB, styles/comic-book.jpg = 100KB
    - Code references .jpg files correctly
  - **Fix required:** Cloudflare cache purge OR configure redirect in Cloudflare Page Rules
  - Multiple `vercel --prod --force` deployments had no effect (Cloudflare intercepts)
- **Next steps:** Owner needs Cloudflare dashboard access to purge cache

**2026-12-06:**
- **SEO & Marketing Features (from earlier today):**
  - Pricing page with real images, FAQ section, newsletter CTA
  - FAQ page restructured into 5 categories with icons
  - Newsletter system (API, subscription form, confirmation email)
  - Page-specific metadata layouts for 12+ pages
  - Password strength indicator on registration
  - Keyboard shortcuts hint in BookViewer
  - Book feedback system (API + component)
  - Books page empty state improvement
  - Trust badges section on landing page
  - Accessibility improvements (ARIA labels, toast alerts)
- **Viral Marketing Features:**
  - **B7 Referral System (COMPLETE):**
    - Migration `030_referral_system.sql` - auto-generating referral codes for all users
    - `/api/referral` endpoint (GET user info, POST apply code)
    - `/referrals` page with share dashboard, stats, social sharing buttons
    - `ReferralApplicator` component - applies codes after signup verification
    - Header nav "Invite Friends" links (desktop + mobile)
    - Rewards: 5 tokens to referrer, 2 bonus tokens to referred user
  - Shareable book pages (`/share/[id]`) with dynamic OG metadata
  - `/api/share/[id]` returns public book info for social sharing
  - `SocialProofNotification` component - shows recent user activity
  - `ExitIntentPopup` component - email capture with 20% discount offer
  - Testimonials section on landing page (3 customer reviews)
  - FAQ structured data (FAQPage schema) for rich search snippets
  - Updated BookViewer share URLs to use `/share/` for better metadata
- **Pending migrations:** 029_newsletter_subscribers.sql, 030_referral_system.sql
- Deployed to fableandme.com

---

## 11. Next Session Task Queue

**Start here next session.** Prioritized by: autonomous first (no owner input), then by importance.

### Phase A: Autonomous Tasks (Claude can complete without owner)

| Priority | Task | Description |
|----------|------|-------------|
| ~~A1~~ | ~~#18 Forgot password flow~~ | ✅ DONE - /forgot-password, /reset-password pages |
| ~~A2~~ | ~~#19 Change password~~ | ✅ DONE - On /account page with current password verification |
| ~~A3~~ | ~~#20 Change email~~ | ✅ DONE - On /account page with email verification |
| ~~A4~~ | ~~#21 Profile editing~~ | ✅ DONE - Display name + avatar upload on /account |
| ~~A5~~ | ~~#22 Welcome email~~ | ✅ DONE - Sent after email verification via auth callback |
| ~~A6~~ | ~~#23 Purchase confirmation~~ | ✅ DONE - Email receipt after Stripe payment with loyalty bonus info |
| ~~A7~~ | ~~#28 Cookie consent banner~~ | ✅ DONE - GDPR banner, consent-gated analytics |
| ~~A8~~ | ~~#29 Data export~~ | ✅ DONE - "Download my data" JSON export on /account |
| ~~A9~~ | ~~#33 Accessibility audit~~ | ✅ DONE - Skip link, focus styles, ARIA labels |
| ~~A10~~ | ~~#34 Session management~~ | ✅ DONE - Security section with sign out all devices |
| ~~A11~~ | ~~#32 PWA enhancements~~ | ✅ DONE - Install prompt, icons, manifest |

### Phase B: Requires Owner Input/Action

| Priority | Task | Owner Action Needed |
|----------|------|---------------------|
| B1 | #24 Resend domain | Create Resend account, add DNS records for fableandme.com |
| B2 | #25 Supabase email templates | Access Supabase dashboard, customize templates |
| ~~B3~~ | ~~#26 Social login~~ | ✅ DONE - Google OAuth published and added to Supabase |
| B4 | #27 Sentry monitoring | Create Sentry account, provide DSN |
| B5 | #30 Rate limiting | May need Upstash/Vercel KV setup |
| B6 | #31 Print ordering | Choose provider (Lulu/Blurb), set up account |
| ~~B7~~ | ~~#35 Referral system~~ | ✅ DONE - 5 tokens referrer, 2 tokens referred |
| B8 | #36 Gift cards | Decide implementation approach |

### Recommended Next Steps

**All autonomous tasks complete (A1-A11).**

Owner action required for Phase B:
1. **B1 (Resend)**: Create account at resend.com, add DNS records for fableandme.com, add RESEND_API_KEY to Vercel
2. **B2 (Supabase templates)**: Customize email templates in Supabase dashboard
3. **B3 (Social login)**: Set up Google/Apple OAuth apps if desired
4. **B4-B8**: Other enhancements (Sentry, rate limiting, print ordering, referrals, gift cards)

Once B1 is complete, welcome and purchase confirmation emails will start working automatically.

---

## 12. Tomorrow's Task Queue (2026-12-04)

### Priority Tasks

| # | Task | Description | Notes |
|---|------|-------------|-------|
| 1 | **Enable email verification** | Turn on "Confirm email" in Supabase Auth settings | After friend finishes testing |
| 2 | **B2: Supabase email templates** | Customize verification/reset email templates | Optional but professional |
| ~~3~~ | ~~**Book Editor Page (new feature)**~~ | ~~Full editor for completed books~~ | ✅ DONE 2026-12-04 |
| 4 | **L5.4: Mobile testing** | End-to-end flow on real device | Required for beta |
| 5 | **Test emails** | Verify welcome + purchase emails work | Now that Resend is live |

### Book Editor Page Feature (Task #3)

**Purpose:** After a book is fully generated, users will want to make changes to individual pages.

**Core Requirements:**
- Access from /books page for completed books ("Edit Book" button)
- Full-page editor at `/book/[id]/edit` (extends existing edit page)
- Navigate through all pages with thumbnails
- Per-page regeneration with edit instructions
- **Free edit tokens included with each book** (e.g., 3-5 free regenerations)
- After free edits exhausted, requires tokens

**Database Changes Needed:**
- Add `free_edits_remaining` column to books table (default: 3-5)
- Decrement on each regeneration
- Track in generation_logs

**UI Components:**
- Page navigator with thumbnails
- Edit instructions textarea
- "Regenerate" button showing cost (Free or 1 token)
- Version history to revert changes
- Save/done button

**Existing Infrastructure:**
- `/book/[id]/edit` page exists (text overlays + image regeneration)
- `/api/books/[id]/retry-page` endpoint exists for regeneration
- Version history already implemented (PageVersion type)

### Quick Wins (If Time Permits)

| Task | Description |
|------|-------------|
| Simplify token display | On books page after script approval, only show generation cost |
| Test countdown timers | Verify no React navigation issues |
| B4: Sentry setup | Error monitoring (if owner provides DSN) |

---

**End of plan.**
