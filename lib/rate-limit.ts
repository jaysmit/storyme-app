/**
 * Simple in-memory rate limiter for API routes
 * Note: In production with multiple serverless instances, use Redis instead
 */

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

const rateLimitMap = new Map<string, RateLimitEntry>();

// Clean up old entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of rateLimitMap.entries()) {
    if (entry.resetTime < now) {
      rateLimitMap.delete(key);
    }
  }
}, 5 * 60 * 1000);

interface RateLimitOptions {
  /** Maximum number of requests allowed */
  limit: number;
  /** Time window in seconds */
  windowSeconds: number;
}

interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetIn: number;
}

/**
 * Check if a request should be rate limited
 * @param identifier - Unique identifier (e.g., IP address, user ID)
 * @param options - Rate limit configuration
 */
export function checkRateLimit(
  identifier: string,
  options: RateLimitOptions
): RateLimitResult {
  const now = Date.now();
  const windowMs = options.windowSeconds * 1000;
  const key = identifier;

  const entry = rateLimitMap.get(key);

  // No existing entry or window expired
  if (!entry || entry.resetTime < now) {
    rateLimitMap.set(key, {
      count: 1,
      resetTime: now + windowMs,
    });
    return {
      success: true,
      remaining: options.limit - 1,
      resetIn: options.windowSeconds,
    };
  }

  // Within window, check count
  if (entry.count >= options.limit) {
    return {
      success: false,
      remaining: 0,
      resetIn: Math.ceil((entry.resetTime - now) / 1000),
    };
  }

  // Increment count
  entry.count++;
  return {
    success: true,
    remaining: options.limit - entry.count,
    resetIn: Math.ceil((entry.resetTime - now) / 1000),
  };
}

/**
 * Get client IP from request headers
 */
export function getClientIP(request: Request): string {
  // Check various headers that might contain the real IP
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }

  const realIP = request.headers.get("x-real-ip");
  if (realIP) {
    return realIP;
  }

  // Fallback - this won't work in serverless but provides a default
  return "unknown";
}

// Pre-configured rate limiters for common use cases
export const rateLimits = {
  // Contact form: 5 requests per minute
  contact: { limit: 5, windowSeconds: 60 },

  // Coupon redemption: 10 attempts per hour
  coupon: { limit: 10, windowSeconds: 3600 },

  // Password reset: 3 requests per 15 minutes
  passwordReset: { limit: 3, windowSeconds: 900 },

  // API general: 100 requests per minute
  api: { limit: 100, windowSeconds: 60 },

  // Generation: 20 requests per minute (expensive operations)
  generation: { limit: 20, windowSeconds: 60 },
};
