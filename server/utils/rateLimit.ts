interface RateLimitRecord {
  count: number;
  resetAt: number;
}

const stores = new Map<string, Map<string, RateLimitRecord>>();

// Periodic cleanup of expired keys every 60 seconds
if (typeof setInterval !== "undefined") {
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [, map] of stores.entries()) {
      for (const [key, record] of map.entries()) {
        if (record.resetAt <= now) {
          map.delete(key);
        }
      }
    }
  }, 60_000);
  if (timer.unref) timer.unref();
}

export function checkRateLimit(
  bucket: string,
  key: string,
  limit: number,
  windowMs: number,
): { allowed: boolean; remaining: number; resetAt: number } {
  let bucketStore = stores.get(bucket);
  if (!bucketStore) {
    bucketStore = new Map();
    stores.set(bucket, bucketStore);
  }

  const now = Date.now();
  const record = bucketStore.get(key);

  if (!record || record.resetAt <= now) {
    bucketStore.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, resetAt: now + windowMs };
  }

  if (record.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: record.resetAt };
  }

  record.count += 1;
  return { allowed: true, remaining: limit - record.count, resetAt: record.resetAt };
}

export function resetRateLimits(): void {
  stores.clear();
}
