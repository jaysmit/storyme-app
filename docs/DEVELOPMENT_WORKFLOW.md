# Development Workflow Guide

## Overview

This document outlines how to safely develop and test features on Fable & Me without affecting live production users.

---

## 1. Branch-Based Development

### Creating a Feature Branch

```bash
# Always start from latest main
git checkout main
git pull origin main

# Create feature branch with descriptive name
git checkout -b feature/backend-generation
# or
git checkout -b fix/stuck-books
```

### Vercel Preview Deployments

Every push to a feature branch automatically creates a **preview URL**:

```
https://storyme-app-git-feature-backend-generation-jaysmit.vercel.app
```

**Key benefits:**
- Completely isolated from production
- Has access to same environment variables
- Can be shared for testing
- Automatically updated on each push

```bash
# Push to get preview URL
git push origin feature/backend-generation

# Vercel will comment on PR with preview URL
# Or check: vercel ls
```

---

## 2. Environment-Based Feature Flags

### Database Feature Flags (Recommended)

Use the `app_settings` table for feature flags:

```sql
-- Add a feature flag
INSERT INTO app_settings (key, value, description)
VALUES ('feature_backend_generation', 'false', 'Enable new backend generation system');
```

```typescript
// lib/feature-flags.ts
import { createServiceClient } from "@/lib/supabase/server";

export async function isFeatureEnabled(featureKey: string): Promise<boolean> {
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("app_settings")
    .select("value")
    .eq("key", `feature_${featureKey}`)
    .single();

  return data?.value === "true";
}

// Usage in API route
const useNewGeneration = await isFeatureEnabled("backend_generation");
if (useNewGeneration) {
  // New code path
} else {
  // Existing code path
}
```

### Environment Variable Flags

For simpler flags, use environment variables:

```bash
# In Vercel dashboard, add to preview deployments only:
FEATURE_BACKEND_GENERATION=true
```

```typescript
const useNewGeneration = process.env.FEATURE_BACKEND_GENERATION === "true";
```

---

## 3. Parallel API Routes (Safe Migration Pattern)

When replacing critical functionality, run old and new code in parallel:

### Directory Structure

```
app/api/
├── books/[id]/
│   ├── generate-page/
│   │   └── route.ts          # Current production code
│   └── generate-page-v2/
│       └── route.ts          # New experimental code
```

### Gradual Migration

```typescript
// In the main route, choose which version to use
export async function POST(request: NextRequest, { params }) {
  const useV2 = await isFeatureEnabled("generation_v2");

  if (useV2) {
    // Forward to v2 route
    return generatePageV2(request, params);
  }

  // Use existing logic
  return generatePageV1(request, params);
}
```

---

## 4. Testing Checklist Before Going Live

### Pre-Merge Checklist

- [ ] **TypeScript**: `npx tsc --noEmit` passes
- [ ] **Build**: `npm run build` succeeds
- [ ] **Preview URL tested**: All flows work on Vercel preview
- [ ] **Feature flag OFF**: Verified feature is disabled in production
- [ ] **Rollback plan**: Know how to revert (feature flag or git revert)

### Post-Merge Checklist

- [ ] **Monitor logs**: Check Vercel logs for errors
- [ ] **Test production**: Quick smoke test on live site
- [ ] **Enable gradually**: Turn on feature flag for specific users first
- [ ] **Full rollout**: Enable for all users after validation

---

## 5. User-Specific Feature Flags (Advanced)

For testing with real users before full rollout:

```sql
-- Add beta_features column to profiles
ALTER TABLE profiles ADD COLUMN beta_features TEXT[] DEFAULT '{}';
```

```typescript
// Check if user has beta access
export async function userHasFeature(userId: string, feature: string): Promise<boolean> {
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("profiles")
    .select("beta_features, is_admin")
    .eq("id", userId)
    .single();

  // Admins always have access
  if (data?.is_admin) return true;

  // Check beta features array
  return data?.beta_features?.includes(feature) || false;
}
```

---

## 6. Claude Code Mode Indicators

When working with Claude Code, use clear indicators:

### Starting Development Work

```
"I'm working on feature/backend-generation branch.
This is a development task - do NOT deploy to production.
Only test on preview URLs."
```

### Ready for Production

```
"The feature is tested and ready.
Please merge to main and deploy to production."
```

### Emergency Rollback

```
"There's an issue in production with [feature].
Please disable the feature flag immediately."
```

---

## 7. Current Infrastructure Limitations

### Vercel Hobby Plan

| Limit | Value | Impact |
|-------|-------|--------|
| Cron frequency | Once daily | Recovery jobs run infrequently |
| Function timeout | 60s default, 300s max | Long operations need chunking |
| Concurrent executions | 10 | High traffic may queue |

### Upgrading Considerations

If you need more frequent background jobs:

1. **Vercel Pro** ($20/mo): Cron every minute
2. **External services**:
   - Inngest (event-driven jobs)
   - QStash (HTTP-based queue)
   - Upstash (Redis-based scheduling)

---

## 8. Example: Backend Generation Migration

If you decide to migrate book generation to full backend:

### Phase 1: Parallel Routes (Week 1-2)
- Create `/api/books/[id]/generate-page-v2/route.ts`
- Keep existing route untouched
- Test v2 on preview deployments

### Phase 2: Feature Flag (Week 3)
- Add `feature_generation_v2` flag to `app_settings`
- Merge v2 code to main (flag OFF)
- Enable for admin accounts only

### Phase 3: Gradual Rollout (Week 4)
- Enable for 10% of new books
- Monitor for errors/stuck books
- Increase to 50%, then 100%

### Phase 4: Cleanup (Week 5)
- Remove old code paths
- Remove feature flag
- Update documentation

---

## Quick Reference

| Command | Purpose |
|---------|---------|
| `git checkout -b feature/name` | Start new feature |
| `git push origin feature/name` | Get preview URL |
| `vercel ls` | List preview deployments |
| `npx tsc --noEmit` | Type check |
| `npm run build` | Full build test |
| `vercel --prod` | Deploy to production |

---

## Golden Rules

1. **Never push untested code directly to main**
2. **Always use feature branches for new development**
3. **Test on preview URLs before merging**
4. **Use feature flags for risky changes**
5. **Have a rollback plan before deploying**
6. **Monitor logs after every production deploy**
