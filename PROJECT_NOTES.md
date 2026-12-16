# Fable & Me App Project Notes

## Overview
AI-powered children's storybook creator. Users upload photos of family members, which get transformed into storybook characters using DALL-E, then placed into customizable story templates with various art styles.

## Live URLs
- **Primary Domain**: https://fableandme.com
- **Vercel Default**: https://storyme-app-roan.vercel.app
- **GitHub**: https://github.com/jaysmit/storyme-app

---

## Pre-Alpha Checklist (2026-12-16)

**Alpha Definition**: 10-30 invited testers (friends, family), goal is testing full flow end-to-end. Testers get tokens and free physical books, no real payments yet. Runs 2-4 weeks.

### A. Core Flow

| Item | Status | Notes |
|------|--------|-------|
| Mobile responsiveness | ✅ Done | Extensive Tailwind breakpoints, responsive header |
| Limited stable content | ⚠️ TODO | Need to hide half-built features, limit art styles |
| Token system works | ✅ Done | 5 starter tokens, deduction, balance display |
| Loading states | ✅ Done | 45s countdown, progress bars, persistent timers |
| Error messages & retry | ⚠️ Partial | Error boundaries, toasts - need visible retry button |
| Amendments (3 free) | ✅ Done | `free_edits_remaining` tracked, falls back to tokens |
| Multiple characters (5) | ✅ Done | Enforced at UI + API, slot assignment works |

### B. Formats, Cart & Printing

| Item | Status | Notes |
|------|--------|-------|
| Digital format | ⚠️ Partial | Books appear in /books - no page-turn reader |
| PDF ($10) | ⚠️ Partial | PDF export works but FREE - need payment gate |
| Softcover/Hardcover | ❌ Missing | Mockup UI only, need print partner |
| Centralized pricing config | ✅ Done | `lib/pricing-config.ts` created |
| Cart system | ❌ Missing | No cart - direct token deduction only |
| Print partner | ❌ Missing | Research done, need to choose + integrate |
| Print-ready export | ⚠️ Partial | PDF compression exists, need bleed/CMYK |
| Physical proofs | ❌ Missing | Need to order samples before launch |
| Order flow | ❌ Missing | No order capture, no admin view |
| Alpha discount codes | ✅ Done | Invite code system in `lib/pricing-config.ts` |
| PDF delivery | ✅ Done | Download page works |

### C. Feedback

| Item | Status | Notes |
|------|--------|-------|
| Floating feedback button | ✅ Done | `FeedbackButton.tsx` on all pages |
| Feedback form | ✅ Done | Bug/idea/praise/question types, rating |
| Auto-capture context | ✅ Done | Page, URL, user agent, screen size |
| Feedback storage | ✅ Done | `feedback` table + email to admin |
| Post-order survey | ❌ Missing | Need survey after book completion |

### D. Access & Accounts

| Item | Status | Notes |
|------|--------|-------|
| Alpha gating | ✅ Done | `AlphaGate.tsx` + invite code system |
| Email signup/login | ✅ Done | Supabase Auth, Google OAuth |
| Email verification | ✅ Done | Verification flow with success toast |
| Token limits for testers | ✅ Done | 100 starter tokens for alpha (config) |

### E. Kids' Photos Privacy

| Item | Status | Notes |
|------|--------|-------|
| Privacy policy | ✅ Done | Comprehensive, children's section, AU Privacy Act |
| Terms page | ✅ Done | Photo consent, 18+ requirement |
| Consent checkbox | ✅ Done | CharacterFormModal requires consent |
| Photos stored privately | ⚠️ RISK | Storage has public read policy - FIX BEFORE LAUNCH |
| User can delete photos | ✅ Done | Character + account deletion cascade |
| Upload moderation | ❌ Missing | No NSFW detection (acceptable for alpha) |

### F. Costs & Reliability

| Item | Status | Notes |
|------|--------|-------|
| Cost per book estimate | ✅ Done | Pricing engine, cost tracking |
| Rate limits | ⚠️ Partial | In-memory limiter exists, not enforced |
| Daily spend cap | ✅ Done | $50/day cap, 80% alert, kill switch |
| API keys in env vars | ✅ Done | Vercel env vars |
| Error monitoring | ✅ Done | Sentry with PII scrubbing |
| DB backups | ⚠️ Check | Need to verify Supabase backup schedule |

### G. Analytics

| Item | Status | Notes |
|------|--------|-------|
| Funnel events | ⚠️ Partial | PostHog library exists, not wired to UI |
| Track cart/multi-book | ❌ Missing | Depends on cart implementation |
| Dashboard | ⚠️ Partial | Admin analytics exist, need funnel view |

### H. Communications

| Item | Status | Notes |
|------|--------|-------|
| Transactional emails | ✅ Done | Welcome, purchase, book complete |
| Verified domain | ✅ Done | fableandme.com verified with Resend |
| Support contact | ⚠️ Partial | Contact form exists, need in-app |
| Known issues note | ❌ Missing | Need banner for alpha testers |

### I. Ops for Me

| Item | Status | Notes |
|------|--------|-------|
| Tester tracking | ❌ Missing | Need tester management dashboard |
| Success criteria | ❌ Missing | Need to document criteria |
| Weekly review routine | ❌ Missing | Need process doc |

---

### Migrations to Run Before Alpha

```sql
-- Run in Supabase SQL Editor:

-- 1. Feedback table
-- See: supabase/migrations/033_feedback_table.sql

-- 2. Alpha invite system
-- See: supabase/migrations/034_alpha_invites.sql

-- 3. FIX: Photo storage policy (SECURITY)
-- Current policy allows public read of all photos
-- Need to restrict to owner-only access
```

---

### B2. Collections + Upsell (BETA SPEC - DO NOT BUILD YET)

**"Make a Collection" Builder:**
- Select 2+ finished stories from My Library
- Reorder stories in collection
- Choose cover (one story's cover OR generated group cover with all characters)
- Custom title (e.g., "The Adventures of Mia & Leo")
- Optional dedication page (free text)
- Auto-generated title page and contents page
- Page count checked live against printer max; block if over
- Pricing = base price + per extra story (in `lib/pricing-config.ts`)
- Always cheaper than buying separately, always above cost + margin
- Hardcover default (premium gift); softcover optional

**Cart Data Model (Future-Proof):**
```typescript
interface CartItem {
  format: 'digital' | 'pdf' | 'softcover' | 'hardcover';
  storyIds: string[];  // Array for collections, single for alpha
  quantity: number;
  coverChoice?: 'first_story' | 'generated_group';
  title?: string;      // For collections
  dedication?: string; // For collections
}
```

**Upsell Trigger Points (Ranked):**
1. **Cart**: 2+ physical books with overlapping characters → banner "Combine into one keepsake book" with saving
2. **Story Completed**: User has 3+ finished stories → "You've got enough for a collection" card
3. **Post-Delivery Email** (2-3 weeks after physical order) → "Turn your stories into one keepsake hardcover"

**Upsell Offer Display:**
- Side by side: "3 separate hardcovers $102" vs "1 Keepsake Collection $69" (placeholders)
- One tap converts selected cart lines into single collection item (storyIds merged)
- Then goes to cover/title/dedication screen

**Rules:**
- Only offer when combined page count fits printer max
- Never auto-convert; user must confirm
- Track: upsell_shown → upsell_clicked → upsell_converted, by trigger point
- Track order value with vs without upsell

---

## Vercel Domain Configuration

**fableandme.com is now properly linked to the storyme-app project.**

As of 2026-12-03, `vercel domains add fableandme.com storyme-app` was run to link the domain to the project. This means:
- ✅ All production deployments automatically update fableandme.com
- ✅ No manual aliasing required
- ✅ Both URLs work: fableandme.com and storyme-app-roan.vercel.app

**If domain issues occur again:**
```bash
# Check domain configuration
vercel domains inspect fableandme.com

# Re-link if needed
vercel domains add fableandme.com storyme-app

# Manual alias as fallback
vercel alias set <deployment-url> fableandme.com
```

## Tech Stack
- **Framework**: Next.js 15 (App Router, TypeScript)
- **Styling**: Tailwind CSS v4 with custom theme
- **Database**: Supabase (Postgres + Auth) - NOT YET CONFIGURED
- **AI**: OpenAI DALL-E 3 for character generation
- **Hosting**: Vercel

---

## Development Workflow

### Quick Deploy to Production
Deploy changes directly to https://storyme-app-roan.vercel.app:
```bash
cd "C:\Users\jake_\Documents\Web apps\custom stories\storyme-app"
vercel deploy --prod --yes
```

### Recommended Workflow (Speed + Backup)
1. **Make changes locally** → test on localhost:3000
2. **Deploy to Vercel** → `vercel deploy --prod --yes` (instant live update)
3. **Commit to GitHub periodically** → batch multiple changes as backup
   ```bash
   git add -A && git commit -m "Description" && git push origin main
   ```

This gives you:
- **Speed**: Changes live in ~30 seconds via Vercel CLI
- **Backup**: GitHub has your code history (can batch commits)
- **Rollback**: Both Vercel and GitHub let you revert

### Why Not Auto-Deploy from GitHub?
Auto-deploy is great for teams but adds delay for solo iteration:
- Push to GitHub → Vercel rebuilds (~1-2 min) → Live
- Direct Vercel CLI deploy → Live (~30 sec)

You can enable auto-deploy later when the app is stable.

---

## Development Notes & Quirks

### TypeScript
- This project uses **strict TypeScript** - all files must have proper types
- API routes use Next.js 15 format: `{ params }: { params: Promise<{ id: string }> }`
- Use `interface` for object shapes, avoid `any`

### Next.js 15 Specifics
- **App Router** - all pages in `app/` folder, not `pages/`
- **Server Components** by default - add `"use client"` for client components
- API routes in `app/api/` with `route.ts` files
- Dynamic routes: `[id]` folder naming
- Use `generateStaticParams()` for static generation of dynamic routes

### Common Errors & Fixes
| Error | Fix |
|-------|-----|
| `params` type error in API routes | Use `Promise<{ id: string }>` and `await params` |
| "use client" missing | Add to files using hooks, onClick, useState, etc. |
| Hydration mismatch | Ensure server/client render same content |
| `next/navigation` vs `next/router` | Always use `next/navigation` in App Router |
| **Link navigation not working** | useEffect dependency loop - see below |

### useEffect Dependency Loop Breaking Link Navigation (2026-12-03)

**Symptoms:** Next.js Link components don't navigate on click, but onClick handlers work, and right-click "open in new tab" works.

**Root Cause:** A useEffect that both DEPENDS ON and MODIFIES the same state creates a constant re-render loop that breaks React's event handling for Links.

**Bad Pattern:**
```javascript
// DON'T DO THIS - creates infinite loop
useEffect(() => {
  if (someCondition) {
    setCountdownDismissed([]); // Creates NEW array every time
  }
}, [countdownDismissed]); // Depends on what it modifies!
```

**Fix:**
1. Split into separate effects - one for polling, one for UI state
2. Use stable computed booleans instead of callbacks in dependency arrays
3. Guard state updates: `setCountdownDismissed(prev => prev.length > 0 ? [] : prev)`
4. Use `eslint-disable-next-line react-hooks/exhaustive-deps` with comment explaining why

**Example fix applied to `/books` page:** Separated polling logic (depends on `isGenerating`, `loading`) from countdown modal logic (can skip dependencies it modifies).

### Supabase
- Server client: `createClient()` from `@/lib/supabase/server`
- Browser client: `createBrowserClient()` from `@/lib/supabase/client`
- Service client (bypasses RLS): `createServiceClient()` for public data

### File Naming
- Components: PascalCase (`BookViewer.tsx`)
- Utilities: camelCase (`generation-logs.ts`)
- API routes: `route.ts` inside folder matching endpoint

### Debug Mode
- `app/books/page.tsx` has `DEBUG_API = true` - logs all API calls to console
- Set to `false` before production deploy

### Vercel Function Timeouts
- **Default timeout**: 10s (Hobby) / 60s (Pro)
- **OpenAI image generation**: Takes 30-180 seconds
- **Solution**: `vercel.json` configures extended timeouts for generation routes
- Generation routes have `maxDuration: 300` (5 minutes)

### Checking Vercel Logs
When API calls hang or fail silently:
1. Go to https://vercel.com/jaysmit/storyme-app
2. Click "Deployments" → latest deployment
3. Click "Functions" tab
4. Find the failing route (e.g., `generate-page`)
5. View real-time logs and errors

Or use CLI:
```bash
vercel logs storyme-app-roan.vercel.app --follow
```

### OpenAI Image Generation Quirks
- Model `gpt-image-2.5-sunburst` used for all image edits
- Can take 30-180 seconds per image
- Timeout added to prevent infinite hangs (3 min server-side, 4 min client-side)
- If generation fails, check:
  1. Vercel function logs for server errors
  2. OpenAI API status page
  3. Character images exist and are accessible

---

## Current Status

### Completed (All Slices 0-6)
- [x] Next.js 15 project setup with TypeScript
- [x] Tailwind CSS with custom theme matching prototype design
- [x] Custom fonts (Fraunces, Kalam, Nunito Sans)
- [x] Color palette from prototype
- [x] Header and Footer components
- [x] Landing page with all 4 steps
- [x] Login/Register pages (UI only)
- [x] Create wizard with 4 steps:
  - Photo upload with drag-and-drop
  - Story selection grid
  - Art style picker with large preview
  - Preview with character avatars
- [x] Supabase client/server utilities
- [x] OpenAI integration utilities (lazy-loaded)
- [x] Database schema with RLS policies
- [x] Deployed to Vercel

**Slice 2: Characters**
- [x] Character API routes (CRUD)
- [x] Character generation API with DALL-E 3
- [x] CharacterCard component with status indicators
- [x] "Generate all previews" button
- [x] Photo upload to Supabase Storage (ready, needs credentials)
- [x] TypeScript types for all entities

**Slice 3: Crews**
- [x] Crew API routes (CRUD + members)
- [x] /crews page with list view
- [x] Create crew modal
- [x] "Save as crew" from create wizard
- [x] Member avatars display

**Slice 4: Stories & Styles**
- [x] Stories API routes (GET /api/stories, GET /api/stories/[slug])
- [x] Art styles API route (GET /api/art-styles)
- [x] /worlds page - Browse all 6 story templates
  - Category filters (fantasy, magical, sports, adventure, superhero, space)
  - Featured stories section
  - Colorful gradient cards with icons
- [x] /worlds/[slug] page - Story detail with role assignment
  - Hero section with category gradient
  - Story description and metadata
  - Role assignment UI (drag characters to roles)
  - Art style selector
  - Sidebar with selections summary
- [x] Static params generation for all story slugs
- [x] Service client for public data (no cookies)

**Slice 5: Book Creation**
- [x] Book API routes (CRUD + generate)
  - POST /api/books - Create book
  - GET /api/books - List user's books
  - GET /api/books/[id] - Get book
  - PATCH /api/books/[id] - Update book
  - DELETE /api/books/[id] - Delete book
  - POST /api/books/[id]/generate - Generate preview pages with DALL-E
- [x] Story scene templates for all 6 stories (5 scenes each)
- [x] DALL-E integration with art style prompts
- [x] BookViewer component with:
  - Page-by-page navigation
  - Keyboard controls (arrow keys, Escape)
  - Thumbnail strip navigation
  - Fullscreen mode
  - Generation progress indicator
- [x] Updated create wizard Step 4 to generate and view book
- [x] Demo mode with placeholder images when API not available

**Slice 6: Polish**
- [x] /books page - List user's books with status badges
- [x] /book/[id] page - View individual book
- [x] Placeholder image API for demo previews
- [x] "Order Printed Book" CTA on preview pages
- [x] Header navigation updated with "My Books" link
- [x] Error states and loading indicators throughout

### Recent Changes (2026-12-09) - PDF Export & Print Improvements

- [x] **PDF Full Page Images** - Images now fill entire page height
  - Changed from `object-contain` to `object-cover` for full-bleed printing
  - Updated compression target from 1100×733 (3:2) to 1100×850 (11:8.5 ratio)
  - Compression algorithm changed from `Math.min` (contain) to `Math.max` (cover)

- [x] **AI Safe Margin Instructions** - Prevents cropping of important content
  - Added instructions to custom story cover and page generation prompts
  - "Keep ALL important content in the CENTER 80% of the image"
  - "Leave breathing room on the left and right sides"
  - Applied to both `generate-page/route.ts` and `generate-image/route.ts`

- [x] **PDF Layout Reorder** - Text on left, images on right when opened
  - Cover = Page 1 (right side when opened)
  - Text pages = Even pages (left side)
  - Image pages = Odd pages (right side)
  - Standard storybook spread layout

- [x] **Marketing Back Page** - QR code and branding at end of every book
  - Dark gradient background with Fable & Me brand colors
  - Decorative gradient orbs for visual interest
  - QR code linking to fableandme.com (using `qrcode` npm package)
  - Feature badges: AI-Generated Art, Custom Characters, Printed Books
  - Tagline: "Every child deserves to be the hero of their own story"

- [x] **Cover Regeneration** - Book 4d5be1ac regenerated with landscape aspect ratio
  - Changed all custom story image generation to use 1536×1024 (landscape) consistently
  - Previously cover used 1024×1024 (square) while interior used landscape
  - Regenerated with zoom out instructions to show full title

**Files Modified:**
- `app/book/[id]/pdf/page.tsx` (full page images, layout reorder, marketing page)
- `app/api/custom-story/generate-page/route.ts` (safe margin instructions)
- `app/api/custom-story/generate-image/route.ts` (safe margin instructions, landscape cover)
- `package.json` (added qrcode dependency)

**Next Task:** Create home printable version (user request for next session)

### Recent Changes (2026-12-08) - Custom Story & Accessibility Improvements

- [x] **Accessibility & SEO Fixes (PageSpeed audit)**
  - Added `<main id="main-content">` landmark for skip link target
  - Fixed color contrast: `text-[#A9A4D8]` → `text-white/80` on art style labels
  - Made art style images decorative: `alt=""` with `aria-hidden="true"`
  - Changed cookie consent link from "Learn more" to "Read our privacy policy"

- [x] **Custom Story: Reference Images Multi-Upload**
  - Support multiple file uploads at once (processed in parallel)
  - Use filename as default description (removes extension, replaces _/- with spaces)
  - Skip naming modal for main uploads - add directly with filename descriptions
  - Show success toast prompting user to check/edit descriptions
  - Increase description max length from 20 to 50 characters
  - Page picker modal now pre-fills filename as description

- [x] **Custom Story: Script Regeneration**
  - Added "Edit Entire Script" button in script step stats bar
  - Goes back to describe step in regeneration mode
  - Confirmation modal warns about losing original script
  - Charges 1 token for script regeneration (first generation free)
  - Added `script_regeneration` token action type

- [x] **AI Prompt: All Reference Images Must Be Used**
  - Updated prompt to require ALL uploaded reference images appear in at least one page
  - Explicit instruction that every ref ID must appear in imageDescriptions

**Files Modified:**
- `app/page.tsx` (accessibility fixes)
- `components/CookieConsent.tsx` (descriptive link text)
- `app/create/custom/page.tsx` (multi-upload, Edit Script button, layout changes)
- `app/api/custom-story/generate-script/route.ts` (token deduction for regeneration)
- `lib/openai.ts` (require all ref images in prompt)
- `lib/tokens.ts` (script_regeneration action type)

### Recent Changes (2026-12-08) - Performance Investigation

- [x] **Cloudflare CDN Cache Issue Resolved**
  - User purged Cloudflare cache via dashboard
  - www→non-www redirect configured in Cloudflare

- [ ] **Landing Page Performance Issue (Cloudflare CDN Caching)**
  - PageSpeed Insights: Mobile 62, LCP 14.9s — Desktop 71, LCP 6.0s
  - Total payload ~14MB (should be <1MB)
  - **Root cause**: www.fableandme.com serving stale cached content from Cloudflare CDN
  - Cloudflare cache Age: 412334 seconds (~4.7 days old)
  - vercel.json www→non-www redirect cannot work because Cloudflare intercepts before Vercel
  - **Evidence via curl**:
    - `fableandme.com/images/create-own-story.jpg` = 59KB ✓ CORRECT
    - `www.fableandme.com/images/create-own-story.jpg` = 404 or old 2.2MB PNG
  - Optimized images verified in git: create-own-story.jpg=59KB, leo-storybook.jpg=28KB, styles/comic-book.jpg=100KB
  - Multiple `vercel --prod --force` deployments had no effect
  - **Fix required**: Cloudflare dashboard access to purge cache OR configure redirect in Cloudflare Page Rules

**Next Steps:**
1. Owner: Access Cloudflare dashboard → purge cache for www.fableandme.com
2. After cache cleared: Re-test PageSpeed — target Performance >90%, LCP <2.5s
3. Consider configuring www→non-www redirect in Cloudflare Page Rules (more reliable than Vercel)

### Recent Changes (2026-12-07) - Share Page & Google Auth

- [x] **Share Page Preview System**
  - Fixed React hooks error #310 (useState after early returns)
  - Share page now shows all page thumbnails with locked overlay for pages 5+
  - Users can navigate to any page but locked pages show sign-in/sign-up overlay
  - Added return URL param so users return to same page after login
  - Share API returns all pages with URLs and locked status

- [x] **Bug Report System**
  - New `BugReportModal` component for user error reporting
  - New `/api/bug-report` endpoint stores reports and sends admin emails
  - New `bug_reports` table (migration 031) with RLS policies
  - Added generic `sendEmail()` function to lib/email.ts
  - Error banner in BookViewer links to bug report modal

- [x] **Share Page Image Loading Fix**
  - Added Supabase storage domain to `next.config.ts` images.remotePatterns
  - Fixed 400 errors when loading book images on share page

- [x] **Google OAuth Setup (COMPLETE)**
  - Login/register pages have Google OAuth UI implemented
  - Google Cloud Console project: "Fable and Me"
  - OAuth app published and credentials added to Supabase Auth providers
  - Google sign-in flow working

**Files Created:**
- `app/api/bug-report/route.ts`
- `components/BugReportModal.tsx`
- `supabase/migrations/031_bug_reports.sql`

**Files Modified:**
- `app/share/[id]/page.tsx` (preview with locked pages overlay)
- `app/api/share/[id]/route.ts` (return all pages with locked status)
- `components/BookViewer.tsx` (error banner, onPageChange callback)
- `lib/email.ts` (generic sendEmail function)
- `next.config.ts` (Supabase storage domain)

### Recent Changes (2026-12-06) - SEO & Viral Marketing

- [x] **Referral System (B7 - COMPLETE)**
  - Migration `030_referral_system.sql` - auto-generating referral codes
  - `/api/referral` endpoint (GET user info, POST apply code)
  - `/referrals` page - share dashboard with stats, social sharing buttons
  - `ReferralApplicator` component - applies codes after signup verification
  - Header nav "Invite Friends" links (desktop + mobile)
  - Rewards: 5 tokens to referrer, 2 bonus tokens to referred user

- [x] **Shareable Book Pages**
  - `/share/[id]` page with dynamic OG metadata for social sharing
  - `/api/share/[id]` returns public book info
  - Updated BookViewer share URLs to use `/share/`

- [x] **Social Proof & Conversion**
  - `SocialProofNotification` component - shows recent user activity
  - `ExitIntentPopup` component - email capture with 20% discount
  - Testimonials section on landing page (3 customer reviews)

- [x] **SEO Improvements (earlier today)**
  - FAQ structured data (FAQPage schema) for rich search snippets
  - Page-specific metadata layouts for 12+ pages
  - Trust badges section on landing page
  - Accessibility improvements (ARIA labels, toast alerts)
  - Newsletter system with confirmation emails
  - Password strength indicator on registration

**Files Created:**
- `supabase/migrations/030_referral_system.sql`
- `app/api/referral/route.ts`
- `app/referrals/page.tsx`, `layout.tsx`
- `app/share/[id]/page.tsx`, `layout.tsx`
- `app/api/share/[id]/route.ts`
- `components/ReferralApplicator.tsx`
- `components/SocialProofNotification.tsx`
- `components/ExitIntentPopup.tsx`
- `components/ShareBookButton.tsx`

**Pending:** Run migrations 029, 030 in Supabase SQL Editor

### Recent Changes (2026-12-03 Evening) - Email System & Countdown Timers

- [x] **GenerationCountdown Component** (`components/GenerationCountdown.tsx`)
  - Countdown timer that persists across page refresh using localStorage
  - Shows estimated time remaining, switches to "Almost there..." when overtime
  - Storage keys: `fableandme-gen-character-{id}`, `fableandme-gen-book-edit-{bookId}-page-{pageNumber}`
  - Helper functions: `startGenerationTimer()`, `clearGenerationTimer()`, `isGenerationInProgress()`

- [x] **Countdown Timer Integration**
  - Characters page: Shows countdown during caricature generation
  - Book edit page: Shows countdown during image regeneration
  - **Note:** Previous timers caused navigation issues (useEffect loops) - monitor for issues

- [x] **Welcome Email (A5)** - `lib/email.ts`
  - `sendWelcomeEmail()` function with branded HTML template
  - Sent after email verification via auth callback
  - Mentions 5 free tokens and getting started steps

- [x] **Purchase Confirmation Email (A6)** - `lib/email.ts`
  - `sendPurchaseConfirmationEmail()` function with receipt format
  - Shows pack name, tokens, loyalty bonus, amount paid, new balance
  - Integrated into Stripe webhook

- [x] **Resend Setup (B1) - COMPLETE**
  - Domain verified: fableandme.com (Tokyo region)
  - API key added to Vercel: RESEND_API_KEY
  - All email functions now operational

- [x] **Create Page Cleanup**
  - Removed "Create your own story" CTA section from /create
  - Removed "Prefer a ready-made story?" section from /create/custom

**Files Changed:**
- `components/GenerationCountdown.tsx` (new)
- `app/characters/page.tsx` (countdown integration)
- `app/book/[id]/edit/BookEditContent.tsx` (countdown integration)
- `app/auth/callback/route.ts` (welcome email)
- `app/api/stripe/webhook/route.ts` (purchase email)
- `lib/email.ts` (new email functions)
- `app/create/page.tsx` (removed CTA)
- `app/create/custom/page.tsx` (removed prefer section)

### Recent Changes (2026-12-09) - Share Page Login Flow & Generation Analysis

- [x] **Share Page Login Flow Fix** (committed in previous session)
  - Fixed redirect URL handling when user logs in from shared book preview
  - Auth callback now properly handles URLs with existing query params (uses `&` instead of `?`)
  - Added "Welcome back!" toast when user returns to shared book after login
  - User automatically resumes previewing from where they left off

- [x] **Stuck Book Generation Analysis**
  - Investigated recurring pattern where "last page in sequence" appears stuck
  - Root cause identified: Race condition when final batch of concurrent pages completes
  - When all pages in final batch are "generating", chain trigger finds no "pending" pages to trigger
  - If one page fails silently, it stays stuck until stall detection (4 min) + recovery mechanism
  - Recovery mechanisms: Client-side orchestrator (requires app open), Daily cron (too slow)
  - Specific book `4d5be1ac-fbce-4d07-af98-62b3761596c1` was completed when checked (self-recovered)

**Files Changed:**
- `app/auth/callback/route.ts` (query param handling)
- `app/share/[id]/page.tsx` (welcome toast, verified state)

### Recent Changes (2026-12-03) - Email Verification & Navigation Fix

- [x] **Navigation Fix** - /books page Links weren't navigating
  - Root cause: useEffect dependency loop constantly re-rendering
  - Fix: Split into separate effects, used stable computed booleans
  - Documented in "Common Errors & Fixes" section above

- [x] **Email Verification Improvements**
  - Success toast on /create when user arrives with ?verified=true
  - "Resend verification email" button on register page
  - Login page already handles verified/error states from callback

- [x] **UI Improvements**
  - Delete button aligned with other buttons on /create/custom crew cards
  - Non-blocking character regeneration (modal closes, card shows loading)
  - Removed original photo from CaricatureResultModal (shows only caricature)

- [x] **Code Cleanup**
  - Deleted test pages (books2-12, myBooks)

- [x] **Launch Prep**
  - Created 19 tasks for launch readiness (see Section 11 of STORYME_LAUNCH_PLAN.md)
  - Tasks prioritized: autonomous first, then requiring owner input

### Recent Changes (2026-12-01) - Character Creation on Custom Story Page

- [x] **Custom Page Step 1: Character Creation**
  - Added ability to create new characters directly on custom story page Step 1 (Crew Selection)
  - Previously users had to navigate to /characters to add new crew members
  - New features:
    - "Add new character" card in character grid with upload icon
    - Drag-and-drop upload area when no characters exist
    - File input handling for character photo uploads
    - CharacterFormModal integration for name/age/type entry
  - After saving, character appears in grid and caricature generation starts
  - Consistent character creation across /characters, /create, and /create/custom pages

- [x] **TypeScript Fixes**
  - Fixed PendingCharacter interface property names (photoBase64, characterType)
  - Added missing fields (petType, customType, saving)
  - Fixed updatePendingCharacter function signature to match modal

### Previous Changes (2026-11-30 Night) - Landing Page Restructure and Per-Page Image References

- [x] **Landing Page Restructure** - Merged "Create Your Own Story" into Step 2
  - Step 2 now titled "Choose your story" with two large clickable cards:
    - "Create Your Own Story" - Uses `/images/create-own-story.png` as background
    - "Choose an Adventure" - Uses `/images/the-dragon-of-castle-valley.jpg` as background
  - Both cards have gradient overlays, hover scaling, badges (NEW/TEMPLATES)
  - Removed standalone "Create Your Own Story" section

- [x] **Create Page "Choose" Step** - Background images added
  - Updated choice buttons to use full-bleed background images matching landing page
  - Cards are 320px tall with gradient overlays
  - Content positioned at bottom with badges and CTAs

- [x] **Custom Story Step 3: Per-Page Image References**
  - Each page card now shows "Image References" section with:
    - Thumbnails of images referenced in that page's imageDescription
    - Display name tooltip on each image
    - Delete button to remove reference from page
  - "Add image" button opens Image Picker Modal
  - **Image Picker Modal**:
    - Shows existing reference images as selectable grid
    - Click to add image to current page
    - Upload option for new images
    - Naming prompt for new uploads
    - New uploads added to main reference pool for reuse across pages
  - New functions: `addImageReferenceToPage()`, `removeImageReferenceFromPage()`, `handlePageImageUpload()`, `confirmPageImageUpload()`, `getPageImageReferences()`, `getAvailableImagesForPage()`
  - New state: `imagePickerPageId`, `pageImageInputRef`

- [x] **Preview Watermarking System** (from earlier today)
  - New `/api/preview-image/[bookId]/[pageNumber]` endpoint
  - Uses Sharp to resize (max 800px), add "PREVIEW" watermark, compress to 40% JPEG
  - Caches watermarked versions in Supabase `previews` bucket
  - Owners see full quality, non-owners see watermarked until `purchased=true`
  - Migration 021 adds `purchased` boolean column to books table
  - BookViewer `purchased` prop routes images through preview API

- [x] **Token Coupon System** (from earlier today)
  - New `/api/tokens/redeem` endpoint validates coupon codes
  - "JAKESFRIEND" coupon gives 100 tokens (dev)
  - Modal prompts for coupon when tokens insufficient
  - Added "coupon" to TokenAction type

### Recent Changes (2026-11-24 Night) - Navigation Restructure and Custom Story Architecture
- [x] **Header Navigation Changes**
  - Renamed "Worlds" to "Stories" (href: /stories)
  - Renamed "Characters" to "My Crew"
  - Removed "Favorites" from main nav (moved to filter on Stories page)
  - Admin links in dropdown for admin users

- [x] **New /stories Page**
  - Complete stories browsing with favorites filter
  - Logged-in users see heart icons on each story card
  - Filter dropdown includes "My Favorites" option with count
  - Empty favorites state with CTA to browse stories
  - Copied from /worlds with all features intact

- [x] **Story Favorites System**
  - New `story_favorites` table (migration 020) with RLS policies
  - API updated: GET returns `storyFavorites` array
  - POST/DELETE support `story_slug` field for story favorites
  - Separate from book favorites system

- [x] **Create Page Updates**
  - "Create your own story" CTA at top of story step
  - Gradient border box with "Start creating" button
  - Divider text "Or choose an adventure below"
  - Filter label changed from "All worlds" to "All stories"

- [x] **Custom Story Creator** (`/create/custom`)
  - Full crew selection step with character grid and selection badges
  - Selected crew summary with priority order (1-5) and reorder buttons
  - "Choose premade adventure" buttons that preserve crew when switching
  - Coming soon banner on describe step showing selected crew avatars
  - 6-step flow: Crew → Describe → Style → Reference → Generate → Edit

- [x] **Crew Preservation Between Workflows**
  - Create page passes crew IDs via `?crew=id1,id2,id3` URL params
  - Custom page reads crew from URL and restores selection
  - Create page starts on "story" step if crew param present
  - Custom page starts on "describe" step if crew param present
  - Seamless switching without losing crew selection

- [x] **Redirects & Compatibility**
  - /worlds redirects to /stories
  - /favorites page kept for book favorites
  - All story detail and preview pages updated with /stories links

### Previous Changes (2026-11-24) - Create Page UX and Admin Monitor
- [x] **In-Page Token Confirmation Modal**
  - Replaced browser `window.confirm()` dialogs with styled in-page modal
  - Shows token cost, current balance, and remaining after action
  - "Buy Tokens" link when balance insufficient
  - Loading state during generation

- [x] **Create Page Button Improvements**
  - "Generate Book" is now the primary action (gold button, larger)
  - "Cover Preview Only" is secondary (smaller, outlined)
  - Responsive text sizing for mobile (smaller on small screens)
  - Button text simplified: "Generate Book" instead of "Generate Full Book"

- [x] **Books Page Character Avatars**
  - Now shows all 5 characters without +1 overflow badge
  - Better representation of full crew

- [x] **Cover Generation Detection**
  - Books page now detects when cover is being generated (draft without cover)
  - Shows "Generating..." badge with spinning animation instead of "Cover Ready"

- [x] **Auto-refresh and Generation Triggering**
  - Books page now auto-refreshes every 3 seconds when there are generating books
  - Automatically triggers generation for books with pending pages
  - Polling stops when all books complete
  - No loading spinner on auto-refresh (smooth UI updates)

- [x] **Admin Generation Monitor** (`/admin/generations`)
  - Real-time monitoring dashboard for book generations
  - Stats cards: Active, Pending Pages, Failed Pages, Completed (24h), Failed (24h), Avg Duration, Cost (24h)
  - Active Books view with expandable details:
    - Page status grid (color-coded: pending/generating/completed/failed)
    - Progress bar showing completion percentage
    - Failed pages with error messages
  - API Logs view:
    - Table of recent generation events (last 24 hours)
    - Event type, status, page number, duration, cost, error details
    - Filter by book ID
    - Link to view generated images
  - Auto-refresh every 5 seconds (toggleable)
  - New `/api/admin/generations` endpoint

### Previous Changes (2026-11-24) - Create Page Generation Flow
- [x] **Redirect to Books Page After Cover Generation**
  - After generating a cover preview, users are now redirected to the /books page
  - Books page shows cover with "Generate Book" button to continue

- [x] **Two Generation Options on Create Page**
  - "Generate Book" (all tokens) - Primary action, generates cover + all interior pages
  - "Cover Preview Only" (1 token) - Secondary, generates just the cover
  - Both redirect to /books after starting

- [x] **Token Confirmation Before Generation**
  - All generation actions show in-page confirmation modal with token cost
  - Displays user's current token balance

- [x] **Improved Resume Flow**
  - When users return to create page from /books:
    - See their generated cover
    - See token cost breakdown for interior pages
    - Can approve and generate full book with one click

### Recent Changes (2026-11-20) - API Cost Tracking & Admin Dashboard
- [x] **API Cost Tracking System** - Track OpenAI API costs for all generation events
  - **Database migrations (017-019)**:
    - `017_api_cost_tracking.sql` - Adds cost columns to generation_logs (estimated_cost_usd, input_tokens, output_tokens, pricing_version, cost_calculation_method)
    - `018_admin_role.sql` - Adds is_admin column to profiles
    - `019_pricing_config.sql` - Creates pricing_config table with model pricing
  - **New `lib/pricing/` module**:
    - `pricing-config.ts` - Types and constants for OpenAI pricing
    - `pricing-engine.ts` - Cost calculation logic (calculateCost, calculateCaricatureCost, calculateBookPageCost)
    - `cost-tracker.ts` - Integration with generation-logs, backfill utilities
  - **Updated `lib/generation-logs.ts`** - Now automatically calculates and stores cost when logging generation events
  - **New `lib/admin/auth.ts`** - Admin authentication helper (checkAdminAuth, requireAdminAuth)

- [x] **Admin Analytics Dashboard** - Full admin dashboard at `/admin/analytics`
  - **API Routes** (all auth-protected, service role for data access):
    - `GET /api/admin/analytics/summary` - KPI totals (cost, requests, success rate, users, books)
    - `GET /api/admin/analytics/daily` - Daily breakdown for charts (last 30 days)
    - `GET /api/admin/analytics/users` - Per-user analytics with pagination/sorting
    - `GET /api/admin/analytics/books` - Per-book cost breakdown with pagination/sorting
  - **Dashboard Components**:
    - `KPICards` - 8 metrics: total cost, requests, users, books, avg cost/book, success rate, regenerations, failures
    - `DateRangePicker` - Quick presets (7/30/90 days, all time) + custom date range
    - `CostChart` - Daily cost/request bar chart with tooltips
    - `UserTable` - Sortable user list with cost, requests, books, tokens
    - `BookCostTable` - Sortable book list with cost, pages, regenerations, status

### Setup Required for Admin Dashboard
- [ ] Run migrations 017, 018, 019 via Supabase SQL Editor
- [ ] Set a user as admin: `UPDATE profiles SET is_admin = TRUE WHERE email = 'admin@example.com';`
- [ ] Access dashboard at `/admin/analytics`

### Pricing Configuration (as of 2026-11)
| Model | Type | Cost |
|-------|------|------|
| gpt-4o | Per token | $2.50/1M input, $10/1M output |
| gpt-image-2 | Flat rate | $0.04/image (1024x1024, low quality) |
| gpt-image-2.5-sunburst | Flat rate | $0.08-0.10/image (varies by size) |

### Recent Changes (2026-11-19) - Major Generation Overhaul
- [x] **Generation Orchestration System** - Complete rewrite for reliability and speed
  - **New `lib/generation-manager.ts`** - Centralized job claiming, duplicate prevention, orchestration
  - **Configurable concurrency** - `GENERATION_CONFIG.DEFAULT_CONCURRENCY = 5` pages simultaneously
  - **Job claiming with leases** - Prevents duplicate generation across tabs/devices
    - Each page has `claimedBy`, `claimedAt`, `generationId` fields
    - Claims expire after 5 minutes (stalled job detection)
    - Workers check claims before generating, skip if already claimed
  - **New `retrying` status** - Pages being retried show different state

- [x] **New `/api/books/[id]/trigger-generation` endpoint** - Idempotent generation trigger
  - POST: Trigger eligible pages up to concurrency limit
  - GET: Get detailed generation status without triggering
  - Safe to call repeatedly (won't duplicate work)
  - Returns: status, summary, triggered pages, active count, slots available

- [x] **App-Wide GenerationOrchestrator** - Automatic recovery from any page
  - `AuthenticatedOrchestrator` in app layout runs for logged-in users
  - Checks for incomplete books every 3 seconds
  - Triggers generation every 5 seconds if needed
  - Shows unobtrusive floating progress indicator
  - User can browse other pages while generation continues

- [x] **Updated `useBookGeneration` hook** - Simplified and improved
  - Uses new trigger-generation endpoint
  - Both polls (3s) and triggers (5s) while generating
  - Better duplicate prevention
  - New return values: `isComplete`, `hasErrors`, `triggerGeneration()`

- [x] **Updated `generate-page/route.ts`** - Job claiming integration
  - Checks for existing claims before generating
  - Clears claims on completion/failure
  - Takes over stalled/expired claims
  - Chain triggers multiple pages to maintain concurrency

- [x] **Updated cron job** - Uses generation manager functions
  - Calls `calculatePagesToTrigger()` for consistent logic
  - Logs generation status with `logGenerationStatus()`

### Key Configuration
```typescript
GENERATION_CONFIG = {
  DEFAULT_CONCURRENCY: 5,       // Pages generating simultaneously
  CLAIM_TIMEOUT_MS: 5 * 60 * 1000,     // 5 min claim expiry
  STALLED_THRESHOLD_MS: 4 * 60 * 1000, // 4 min stalled detection
  POLL_INTERVAL_MS: 3000,              // 3s status polling
  TRIGGER_INTERVAL_MS: 5000,           // 5s generation triggering
}
```

### How It Works Now
1. User clicks "Generate Full Book"
2. Tokens deducted upfront for ALL pages
3. Initial batch of 5 pages triggered
4. Each completed page chain-triggers more to maintain 5 concurrent
5. App-wide orchestrator ensures generation continues on any page
6. Stalled/expired jobs automatically retried
7. Daily cron catches any books that slipped through

### Recent Changes (2026-11-18 Evening)
- [x] **Cover Regeneration Fix** - Critical bug where regenerating cover deleted all interior pages
  - Issue: `preview_pages: generatedPages` replaced entire array with just new cover
  - Fix: Now merges new cover into existing pages, preserves book status
- [x] **Image Caching Fix** - New images not showing after regeneration
  - Root cause: All images uploaded to same filename (cover.jpg), so URL never changed
  - Fix: Now uses timestamped filenames (cover-{timestamp}.jpg) for unique URLs

### Previous Changes (2026-11-18 Night)
- [x] **Parallel Page Generation** - Now generates 3 pages concurrently instead of 1
  - `generate-page/route.ts` chain trigger updated to spawn multiple pages
  - Maintains target concurrency of 3 pages (triggers enough to reach target after each completion)
  - Faster book completion through parallelism

- [x] **Vercel Cron Job for Background Generation** - Backup recovery for stalled books
  - New `/api/cron/generate-books` endpoint runs daily (Hobby plan limit)
  - Finds all books in `generating_full` or `incomplete` status
  - Triggers pending pages to maintain 3 concurrent per book
  - Detects stuck pages (generating >3 min) and retriggers them
  - Protected by CRON_SECRET environment variable
  - Added to `vercel.json` with `"schedule": "0 0 * * *"` (daily at midnight)
  - **Note**: Hobby plan only allows daily cron - upgrade to Pro for minute-level
  - Primary generation relies on chain triggering; cron is fallback for stuck books

- [x] **Auto-Resume on Page Load** - When viewing progress, stalled generation auto-continues
  - `useBookGeneration.ts` checkResume now detects stalled pages
  - Pages stuck in "generating" for >2 minutes are retriggered
  - If nothing actively generating but pending pages exist, kicks off generation
  - Up to 3 pages triggered on resume

### Setup Required for Cron
- [ ] Add `CRON_SECRET` environment variable to Vercel
  - Generate a secure random string
  - Add via: `vercel env add CRON_SECRET`
  - Protects cron endpoint from unauthorized access

### Known Issues / TODO (2026-11-18)
- [ ] **Server logs hard to access** - Consider adding `/api/admin/logs` endpoint or use Vercel log drains
- [ ] **Vercel log filtering** - Add consistent log prefixes like `[BOOK:xxx] [PAGE:y]` for easier filtering
- [x] **Page Version History** - Previous image versions saved when regenerating
  - New `PageVersion` type in `lib/types.ts` with url, createdAt, editInstructions
  - `generate-page/route.ts` saves previous URL to `page_statuses[pageIndex].versions` (max 5)
  - `generate/route.ts` saves cover versions, creates page_statuses entry for cover-only books
  - New `/api/books/[id]/switch-version` endpoint swaps current with selected version
  - Edit page refetches book after regeneration to get updated page_statuses
  - Image tab shows "Previous Versions" thumbnails - click to swap
- [x] **Unified BookViewer Actions** - Action buttons moved to header
  - Edit/Generate/Print buttons now in header next to close button
  - Icons only on mobile, text labels on desktop for better fit
  - Removed bottom action bar
- [x] **Server-Side Chain Generation** - Reliable background generation
  - Each completed page triggers next pending page via fire-and-forget fetch
  - `start-full-generation` triggers initial batch of 3 pages
  - Simplified `useBookGeneration` hook to just poll for status
  - New `/api/cron/process-pages` endpoint for manual recovery of stuck pages
- [x] **Character Sex Field** - Pronoun support
  - Added `sex` column to characters table (migration 016)
  - Blue/pink sex selection buttons in CharacterFormModal
  - `getPronouns()` helper in story-text.ts for `{{slot_subject}}`, `{{slot_possessive}}` etc.

### Recent Changes (2026-11-18)
- [x] **Book Completion Validation System** - Ensure books are only marked complete when all pages generated
  - **Root cause fixed**: Books were marked "completed" when all pages in `page_statuses` completed, but validation didn't check if `page_statuses` contained all expected pages from blueprint
  - New `lib/book-validation.ts` module with centralized validation logic:
    - `validateBookCompletion()` - Compare book state against blueprint expectations
    - `shouldMarkComplete()` - Quick check before setting completed status
    - `getRecoverablePages()` - Find pages that need regeneration
    - `buildExpectedContents()` - Get definitive page list from blueprint
  - New `incomplete` book status for books with failed/missing pages
  - New `/api/books/[id]/reconcile` endpoint to fix incorrectly completed books
  - Books page now shows "Needs Recovery" section for incomplete books
  - Automatic reconciliation when viewing incomplete books
  - Migration `015_incomplete_status.sql` - adds `incomplete` status, `validation_result` and `validated_at` columns
  - `generation_config` now stores `expectedPageIds` and `expectedPageCount` for validation
  - Updated `generate-page` route to use validation before marking complete
  - Updated `start-full-generation` to store expected contents
  - Non-negotiable principle added to STORYME_MASTER.md
- [x] **Cover Generation Bug Fix** - Cover was using page 1 image instead of cover.png
  - `getV2CoverPage()` was returning `page_number === 1` instead of `page_number === 0`
  - Fixed to look for page_number 0 first, with fallback to 1 for backwards compatibility
- [x] **UI Fixes**
  - Sticky filter bar now sticks to top of viewport without gap (changed `top-[72px]` to `top-0`)
  - Worlds page cards now link directly to preview page (`/worlds/${slug}/preview`)
  - Books page categorization enhanced to detect missing pages from `generation_config.expectedPageCount`

### Recent Changes (2026-11-17)
- [x] **Generation Analytics Logging System** - Track all generation events for user flow analysis
  - New `generation_logs` table with comprehensive tracking:
    - Event types: cover_generate, cover_regenerate, page_generate, page_regenerate, caricature_generate, caricature_regenerate
    - Timing: started_at, completed_at, duration_ms
    - Status: started, completed, failed (with error_message)
    - Details: page_number, character_count, blueprint_id, blueprint_format
    - User edits: edit_instructions, is_regenerate
    - Output: tokens_used, output_url, image_size, model_used
    - Flexible metadata JSONB
  - New `lib/generation-logs.ts` utility with:
    - `startGenerationLog()` - Begin tracking a generation
    - `completeGenerationLog()` - Mark success with output details
    - `failGenerationLog()` - Mark failure with error message
  - Logging integrated into all generation routes:
    - `/api/books/[id]/generate` - V1 and V2 cover generation
    - `/api/books/[id]/generate-page` - Interior page generation
    - `/api/characters/[id]/generate` - Caricature generation
  - `generation_analytics` SQL view for quick aggregate queries
  - Migration: `014_generation_logs.sql`
  - RLS policies: Users can view own logs, service role can manage all

- [x] **Cover Regeneration Cache Busting** - Fixed regenerated images not updating in UI
  - Issue: Regenerated covers uploaded to same filename (cover.jpg), browser cached old version
  - Solution: Added cache-busting timestamp to image URLs (`?t=${Date.now()}`)
  - Applied in BookEditContent.tsx when receiving new image URL

### Recent Changes (2026-11-16)
- [x] **Character Priority Order Fix** - Character hierarchy now respected in generation
  - Added `reorderCharacters()` utility function to both `generate/route.ts` and `generate-page/route.ts`
  - Supabase `.in()` queries don't preserve order - now explicitly reorder characters to match user's priority selection
  - `metadata.characterIds` is the source of truth for character priority order
  - Debug logging added to track character order at each step
  - Characters snapshot now reordered before use

- [x] **Height/Age in Generation Prompts** - Physical attributes now properly passed through
  - Added `height_cm` to `CharacterInput` interface in `generate/route.ts`
  - V2 prompt builder includes height descriptions (e.g., "small child height (110cm)")
  - Age-based height estimation when explicit height not provided
  - AI prompt emphasizes age-appropriate body proportions

- [x] **Automatic Page Retry System** - Failed/stuck pages auto-retry
  - Added to `hooks/useBookGeneration.ts`:
    - `PAGE_TIMEOUT_MS` (3 minutes) - pages generating longer are considered stuck
    - `MAX_AUTO_RETRIES` (3) - maximum automatic retry attempts per page
    - `pageStartTimesRef` - tracks when each page started generating
    - `autoRetryCountsRef` - tracks retry counts per page
    - `checkAndAutoRetry()` - detects and retries stuck/failed pages
  - Auto-retry integrated into polling cycle and page processing
  - Failed pages automatically retry up to 3 times
  - Stuck pages (>3 min generating) are reset and retried

### Recent Changes (2026-11-12)
- [x] **V2 Blueprint Format Support** - Essendon Five style books with enhanced features
  - New `books/` folder for V2 format books (each book has its own folder with blueprint.json + images)
  - V1 blueprints remain in `book-blueprints/` for backwards compatibility
  - Auto-detection of blueprint format via `loadBlueprintWithFormat()`
  - V2 features:
    - Named character slots (leon, eden, ruby, mum, dad) instead of generic types
    - Head anchor coordinates (x, y) for precise character positioning
    - Priority ranking per character per page (1 = highest identity fidelity)
    - Story text templates with `{{name}}` placeholders
    - Absent character tracking per page
    - Per-page character visibility (not all characters appear on every page)
  - New TypeScript types: `V2Blueprint`, `V2Page`, `V2CharacterPlacement`, `HeadAnchor`, etc.
  - New functions:
    - `assignCharactersToV2Slots()` - Age-based matching (children → child slots, adults → adult slots)
    - `buildPromptFromV2Blueprint()` - Enhanced prompts with head anchors and priorities
  - Story text personalization:
    - New `lib/story-text.ts` with `personalizeStoryText()`, `personalizeAllPages()`
    - Replaces `{{leon}}` with customer character names
    - Pre-computed personalized pages stored in book record
  - Database migration `011_name_mapping.sql`:
    - `name_mapping` JSONB - maps slot IDs to customer display names
    - `personalized_pages` JSONB - pre-computed story text per page
    - `blueprint_format` TEXT - tracks v1 or v2 format
  - API updates:
    - `POST /api/books/[id]/generate` - detects format, uses V2 handler for V2 books
    - `POST /api/books/[id]/generate-page` - supports V2 interior page generation
    - `GET /api/books/[id]/story-text` - returns personalized story text for V2 books
  - First V2 book: "The Essendon Five" (AFL-themed family story, 11 pages)
    - Assets in `books/essendon-five/`
    - 5 named character slots: leon (5yo), eden (9yo), ruby (7yo), mum, dad

### Recent Changes (2026-11-11 PM)
- [x] **Characters Snapshot for Resilient Generation**
  - New database migration `010_characters_snapshot.sql` adds `characters_snapshot` JSONB column
  - Book generation now stores character data at preview time
  - Full book generation uses snapshot data - works even if characters are deleted after preview
  - `CharacterSnapshot` type added to `lib/types.ts`

- [x] **Separate Books Pages for Previews vs Completed**
  - `/books` page redesigned with two sections:
    - "Works in Progress" - drafts, previews, generating (shows "Continue" button)
    - "Completed Books" - finished books (shows "View Book" button)
  - Book cards show character avatars from snapshot
  - "Continue" button links to `/create?book=ID` to resume

- [x] **Book Resume from URL**
  - Create wizard now accepts `?book=ID` query parameter
  - Fetches book data and restores wizard state (characters, story, style, preview)
  - Jumps to appropriate step based on book status
  - Wrapped in Suspense for proper prerendering

- [x] **Bug Fixes**
  - Fixed Generate Full Book button not working (reset `isStartedRef` when no interior pages)
  - Added interior pages to Dragon of Castle Valley blueprint for testing

### Recent Changes (2026-11-11)
- [x] **Step 5: Full Book Generation** - Users can approve cover and generate all interior pages
  - New database migration `009_book_pages.sql` adds `page_statuses` and `generation_config` columns
  - Book status constraint updated to include `cover_approved`, `generating_full`, `completed`
  - Five new API routes:
    - `POST /api/books/[id]/approve-cover` - Approve cover and advance to Step 5
    - `POST /api/books/[id]/start-full-generation` - Initialize page statuses for all pages
    - `POST /api/books/[id]/generate-page` - Generate a single interior page
    - `GET /api/books/[id]/status` - Poll generation progress
    - `POST /api/books/[id]/retry-page` - Reset failed page for retry
  - New `lib/page-generation.ts` with shared generation utilities
  - New `hooks/useBookGeneration.ts` for client-side orchestration
    - Parallel page generation (max 5 concurrent)
    - Progress tracking with polling
    - Resume capability on browser refresh
  - New UI components:
    - `PageGenerationGrid.tsx` - Grid of page thumbnails with status indicators
    - `GenerationProgressBar.tsx` - Overall progress visualization
  - Create wizard expanded from 4 to 5 steps
    - Step 4 renamed to "Preview cover" with "Approve Cover" button
    - Step 5 "Generate book" with full generation UI
  - `PageStatus` and `GenerationConfig` types added to `lib/types.ts`
  - `TOKEN_COSTS.BOOK_PAGE` added for per-page token deduction
  - Graceful handling when interior pages not yet available (shows "coming soon" message)

### Recent Changes (2026-11-10)
- [x] **Book Generation Debugging Logs** - Comprehensive logging for troubleshooting
  - Detailed character-to-slot assignment debug output
  - Full prompt sent to OpenAI logged
  - Response timing and image data details
  - Fixed: People no longer placed in dog slots (Pass 2 only fills people slots)
  - Age-based slot type mapping (adult/child/baby based on age)
- [x] **Create Page UI Improvements**
  - Fixed navigation buttons at bottom of screen
  - Back button greyed out on step 1 (visible but disabled)
  - Continue button greyed out until valid selection made
  - Character cards now show age alongside type (e.g., "35 · person")
  - Character editing includes name, age, and type fields
- [x] **Enhanced Regenerate Modal**
  - Dropdown selectors for hair color, eye color, skin tone
  - Pre-fills from existing identity profile
  - Saves updated attributes when regenerating
  - Text box for additional custom instructions

### Recent Changes (2026-11-09)
- [x] **Character Identity Profile System** - Structured identity data for consistent character representation
  - New `identity_profile` JSONB column stores hair, eyes, skin tone, distinctive features
  - `identity_confirmed` boolean tracks user approval
  - GPT-4 Vision extracts attributes from uploaded photos
  - `POST /api/characters/[id]/analyze` - Extracts structured identity profile
  - `IdentityConfirmModal` component for reviewing/correcting attributes
  - Confirmed attributes are "locked" in caricature generation prompt
  - Identity profiles passed to book generation for consistent character appearance
  - Migration 008 adds identity columns to characters table
  - Flow: Upload photo -> Analyze identity -> Confirm/edit attributes -> Generate caricature
  - Backwards compatible: Characters without profiles use existing behavior

### Recent Changes (2026-11-05 PM)
- [x] **Expanded to 20 Story Books** - Now showing all available stories in UI
  - Added 4 missing blueprints: baby-brother, the-moon-borrowers, the-outback-star-train, the-quest-for-unicorn-valley
  - Updated `/api/stories` to read from blueprints instead of hardcoded demo list
  - All 20 stories now appear in Worlds page and Create wizard story selection
  - Each story has proper category, tagline, and cover image mapping
- [x] **Character Creation Fix** - Fixed 500 error when creating new crew members
  - Fixed `age_group` CHECK constraint violation (was using invalid values "toddler"/"teen")
  - Now correctly maps ages: 0-17 = child, 18-64 = adult, 65+ = senior
  - Added better error messages for debugging

### Recent Changes (2026-11-05)
- [x] **Book Blueprint System** - Complete architecture for personalized storybook generation
  - Created `book-blueprints/` directory with 20 individual book JSON files
  - Each blueprint contains: scene description, visual style, crew slots, book characters, protected elements
  - New `lib/book-blueprints.ts` with blueprint loader, validator, and prompt builder
  - Crew slots use semantic IDs (crew_grandmother, crew_girl, crew_boy, crew_dog, crew_baby)
  - Book characters are protected story elements (dragons, dinosaurs, fairies, etc.)
  - Blueprint-driven prompt generation for precise character replacement
  - Character-to-slot matching based on type (adult, child, dog, etc.)
  - Schema version 1.0 with validation
  - Ready for interior page blueprints (pages array in each JSON)
  - Migration script: `scripts/split-blueprints.js`

### Recent Changes (2026-11-04 PM)
- [x] **OpenAI Image Editing Pipeline Fix** - Critical overhaul of image generation
  - Master images now required - API returns clear error if missing instead of generating from scratch
  - Connected all 6 story cover images to templates (`/images/the-dragon-of-castle-valley.jpg`, etc.)
  - Added Sharp library for image processing and dimension detection
  - Dynamic output size based on input orientation (landscape: 1536x1024, portrait: 1024x1536, square: 1024x1024)
  - New `lib/image-processing.ts` with utilities:
    - `loadLocalImage()` - Load master images from public folder
    - `downloadImage()` - Download with metadata and dimension detection
    - `selectOutputSize()` - Choose best OpenAI output size
    - `classifyCharacters()` - Categorize guests, protected, unassigned
    - `compositeEditedImage()` - Post-processing (ready for mask support)
  - Better logging with image dimensions and classification
  - Error codes: `MASTER_IMAGE_REQUIRED`, `MASTER_IMAGE_NOT_FOUND`

### Recent Changes (2026-11-04)
- [x] **Book generation overhaul** - Complete story templates with character slots
  - Each page has metadata: sceneDescription, setting, mood, character slots (1-5)
  - Character slots define role, action, position, and whether required
  - Characters mapped to slots based on selection order
  - Strict requirement for character images (no text fallbacks)
- [x] **Precise art style definitions** - Detailed rendering specs for each style
  - `lib/image-composite.ts` with PRECISE_STYLE_DEFINITIONS
  - Includes rendering, lighting, colors, atmosphere, edges, texture, mood
  - `buildPagePrompt()` function for consistent prompt generation
- [x] **Story templates** - Full page definitions for all 6 stories
  - `lib/story-templates.ts` with PageDefinition and CharacterSlot interfaces
  - Cover page + 5 interior pages with character positions
  - Max 5 characters per crew/book enforced at API and UI levels
- [x] **Character Form Modal** - Popup when uploading photos
  - Confirmation dialog when closing without saving
  - "+X more" badge for queued photos
- [x] **Create wizard improvements**
  - Step 2 matches Worlds page design with category filters
  - Step 4 shows selected story cover image
  - Max 5 character selection enforced
- [x] Added metadata JSONB column to books table (migration 002)
- [x] Fixed book creation API to accept both `characterIds` and `characters` fields

### Changes (2026-11-02)
- [x] Integrated GPT-4 Vision for photo analysis before character illustration
- [x] Characters now show side-by-side original photo vs illustrated caricature
- [x] "Illustrate" button on character cards to trigger AI generation
- [x] "Regenerate" button to re-generate illustrations
- [x] Book generation uses character physical descriptions for consistent appearances
- [x] Added physical_description column to characters table (migration 006)
- [x] Removed crews page (simplified flow - select characters directly in create wizard)
- [x] Edit/delete buttons on character cards in both /characters and /create pages
- [x] Person/Pet/Other character type selection with pet type dropdown

### Changes (2026-12-02)
- [x] **UX Polish**: 404 page, loading spinner, error boundaries (error.tsx, global-error.tsx)
- [x] **SEO**: robots.txt, sitemap.ts, manifest.ts (PWA), Open Graph/Twitter metadata
- [x] **Code Quality**: Fixed ESLint errors (apostrophes, function order, unused vars)
- [x] **Navigation**: Updated Footer links (Worlds→Stories, Pricing→Get Tokens, added Create)
- [x] **Pricing Page**: Added token CTA banner, renamed to "Printed Books (Coming Soon)"
- [x] **Custom Story**: Increased script countdown from 30s to 40s
- [x] **Beta Status**: 5/6 requirements met - only need hello@fableandme.com email forwarding
- [x] **Spending Protection**: Kill switch, daily cap, admin dashboard (L3 complete)
- [x] **Stripe Integration**: Checkout, webhooks, /tokens page (L4 code complete, needs env vars)
- [x] **Account Deletion**: /account page with delete functionality

### Needs Setup
- [ ] Run SQL migration: `ALTER TABLE characters ADD COLUMN IF NOT EXISTS pet_type TEXT;`
- [ ] Run SQL migration: `ALTER TABLE characters ADD COLUMN IF NOT EXISTS physical_description TEXT;`
- [ ] Run SQL migration: `ALTER TABLE characters ADD COLUMN IF NOT EXISTS age INTEGER;`
- [ ] Create "characters" storage bucket in Supabase (for generated illustrations)
- [ ] Create "previews" storage bucket in Supabase (for book pages)
- [ ] **Add OpenAI API key to Vercel**: `vercel env add OPENAI_API_KEY`

### Master Image Assets Needed
The following master illustrations exist in `/public/images/` and are now connected:
- [x] `the-dragon-of-castle-valley.jpg` → dragon-castle-valley
- [x] `the-fairy-glade.jpg` → fairy-glade
- [x] `grand-final-day.jpg` → grand-final-day
- [x] `captain-of-the-cloud-ship.jpg` → cloud-ship
- [x] `the-super-squad-and-the-sorceress.jpg` → super-squad
- [x] `the-great-galaxy-road-trip.jpg` → galaxy-road-trip

Interior pages still need master illustrations:
- [ ] Dragon of Castle Valley pages 1-5
- [ ] Fairy Glade pages 1-5
- [ ] Grand Final Day pages 1-5
- [ ] Cloud Ship pages 1-5
- [ ] Super Squad pages 1-5
- [ ] Galaxy Road Trip pages 1-5

Optional: Character editing masks (for precise region editing):
- [ ] Per-page PNG masks with white=editable, transparent=protected regions
- [ ] Store in `/public/masks/{story-slug}/page-{n}.png`

## API Routes

### Characters
- `GET /api/characters` - List user's characters
- `POST /api/characters` - Upload photo, create character
- `GET /api/characters/[id]` - Get single character
- `PATCH /api/characters/[id]` - Update character (including identity_profile)
- `DELETE /api/characters/[id]` - Delete character
- `POST /api/characters/[id]/analyze` - Extract identity profile from photo (GPT-4 Vision)
- `POST /api/characters/[id]/generate` - Generate AI image

### Crews
- `GET /api/crews` - List user's crews with members
- `POST /api/crews` - Create crew
- `GET /api/crews/[id]` - Get crew with members
- `PATCH /api/crews/[id]` - Update crew name
- `DELETE /api/crews/[id]` - Delete crew
- `POST /api/crews/[id]/members` - Add member
- `DELETE /api/crews/[id]/members?characterId=&crewId=` - Remove member

### Stories & Styles (Public)
- `GET /api/stories` - List all stories (public, with demo fallback)
- `GET /api/stories/[slug]` - Get story with roles (public, with demo fallback)
- `GET /api/art-styles` - List all art styles (public, with demo fallback)

### Books
- `POST /api/books` - Create new book
- `GET /api/books` - List user's books
- `GET /api/books/[id]` - Get single book
- `PATCH /api/books/[id]` - Update book
- `DELETE /api/books/[id]` - Delete book
- `POST /api/books/[id]/generate` - Generate preview pages with DALL-E

### Utilities
- `GET /api/placeholder/[width]/[height]` - Generate SVG placeholder images

## Database Schema

Tables defined in `supabase/migrations/001_initial_schema.sql`:
- `profiles` - User profiles (extends auth.users)
- `characters` - Uploaded photos and generated images
- `crews` - Saved character groups
- `crew_members` - Join table for crew membership
- `stories` - Story templates (6 seeded)
- `art_styles` - Art style options (7 seeded)
- `books` - User's created books

## Key Files
- `app/page.tsx` - Landing page
- `app/create/page.tsx` - Creation wizard with 4 steps (character selection + creation inline)
- `app/characters/page.tsx` - Character management with illustration generation
- `app/books/page.tsx` - User's books list
- `app/book/[id]/page.tsx` - Individual book viewer
- `app/worlds/page.tsx` - Story worlds browse page
- `app/worlds/[slug]/page.tsx` - Story detail with role assignment
- `app/(auth)/login/page.tsx` - Login form
- `app/(auth)/register/page.tsx` - Registration form
- `lib/supabase/client.ts` - Browser Supabase client
- `lib/supabase/server.ts` - Server Supabase client (includes service client)
- `lib/openai.ts` - DALL-E integration (lazy-loaded)
- `lib/types.ts` - TypeScript types
- `components/CharacterCard.tsx` - Character display component
- `components/BookViewer.tsx` - Page-flipping book viewer

## Design Tokens (globals.css)
```css
--color-brand-dark: #14163A
--color-brand-purple: #1E1B4B
--color-accent-gold: #F4C95D
--color-accent-rust: #B8431F
--color-cream: #FBF1DC
--font-display: Fraunces
--font-handwritten: Kalam
--font-body: Nunito Sans
```

## Environment Variables Needed
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
OPENAI_API_KEY=
```

## Stories (Seeded)
1. The Dragon of Castle Valley (fantasy)
2. The Fairy Glade (magical)
3. Grand Final Day (sports)
4. Captain of the Cloud Ship (adventure)
5. The Super Squad and the Sorceress (superhero)
6. The Great Galaxy Road Trip (space)

## Art Styles (Seeded)
1. Enchanted glow
2. Watercolour dream
3. Pencil sketch
4. Paper-cut
5. 3D animated
6. Shadow silhouette
7. Toy bricks
