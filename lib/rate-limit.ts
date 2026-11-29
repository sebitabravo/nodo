// Limitador de tasa en memoria por ventana deslizante para protección contra fuerza bruta
// en /api/auth/login y /api/auth/register (account-security).

interface Bucket {
  count: number;
  resetAt: number;
}

const globalBuckets = globalThis as typeof globalThis & { __nodoRateLimit?: Map<string, Bucket> };

function store(): Map<string, Bucket> {
  if (!globalBuckets.__nodoRateLimit) {
    globalBuckets.__nodoRateLimit = new Map();
  }
  return globalBuckets.__nodoRateLimit;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function checkRateLimit(
  key: string,
  maxAttempts: number,
  windowMs: number,
  now: number = Date.now(),
): RateLimitResult {
  const map = store();
  const existing = map.get(key);

  if (!existing || now >= existing.resetAt) {
    map.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: Math.max(0, maxAttempts - 1), retryAfterSeconds: 0 };
  }

  if (existing.count >= maxAttempts) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxAttempts - existing.count),
    retryAfterSeconds: 0,
  };
}

export function resetRateLimit(key: string): void {
  store().delete(key);
}

export function clientIpFromRequest(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}
