# StoryMe — Claude Code instructions

## Document hierarchy

| Document | Purpose | When to read |
|----------|---------|--------------|
| `docs/STORYME_LAUNCH_PLAN.md` | Active roadmap, current task, session log | Start of every session |
| `STORYME_MASTER.md` | Architecture, character rules, blueprint format, API contracts | When working on generation/characters |
| `PROJECT_NOTES.md` | Development notes, setup, changelog, common errors | When debugging or setting up |
| `docs/STORYME_MASTER_PLAN.md` | Enterprise risk/scale reference | When evaluating risks or scale |

## Session workflow

1. Read section 0 of `docs/STORYME_LAUNCH_PLAN.md` and current task in section 10
2. If working on generation logic, also read relevant sections of `STORYME_MASTER.md`
3. Inspect Git status before making changes
4. State task ID and objectives before implementing
5. Test applicable checks
6. Update session log with changes and next task

## Rules

- Reuse working functionality; don't rebuild
- Prioritize: privacy, payment integrity, spending protection, quality
- No purchases, deployments, or billable tests without owner approval
- Never claim unrun tests passed
- Never log secrets or real customer photos

## Existing key modules

| Module | Purpose |
|--------|---------|
| `lib/book-blueprints.ts` | Character assignment, prompt building |
| `lib/generation-manager.ts` | Job claiming, duplicate prevention |
| `lib/book-validation.ts` | Book completion validation |
| `lib/page-generation.ts` | OpenAI image generation |
| `lib/story-text.ts` | Story text personalization |
| `lib/generation-logs.ts` | Analytics tracking |
| `lib/pricing/` | Cost calculation |
| `lib/admin/auth.ts` | Admin authentication |

## Important constants

```typescript
// lib/types.ts
GENERATION_CONFIG = {
  DEFAULT_CONCURRENCY: 5,
  POLL_INTERVAL_MS: 3000,
  TRIGGER_INTERVAL_MS: 5000,
}
```

## Deployment (CRITICAL)

**fableandme.com requires manual aliasing after every deploy:**

```bash
# After vercel deploy --prod, ALWAYS run:
vercel alias set <deployment-url> fableandme.com
```

The deployment URL is shown in the `vercel deploy --prod` output (e.g., `storyme-xxxxx-jaysmit.vercel.app`).

**Why**: Custom domains don't auto-update. Only storyme-app-roan.vercel.app updates automatically.

## Session end

- Update checklist in launch plan section 3
- Update current task pointer in section 10
- Record changes, evidence, and one next task
- Preserve through context compaction
