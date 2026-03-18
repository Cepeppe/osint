interface TokenBucket {
  tokens: number;
  maxTokens: number;
  refillRate: number; // tokens per second
  lastRefill: number;
}

const buckets = new Map<string, TokenBucket>();

export function createBucket(name: string, maxTokens: number, refillRate: number): void {
  buckets.set(name, {
    tokens: maxTokens,
    maxTokens,
    refillRate,
    lastRefill: Date.now(),
  });
}

export async function acquireToken(name: string): Promise<boolean> {
  const bucket = buckets.get(name);
  if (!bucket) return true; // no bucket = no limit

  const now = Date.now();
  const elapsed = (now - bucket.lastRefill) / 1000;
  bucket.tokens = Math.min(bucket.maxTokens, bucket.tokens + elapsed * bucket.refillRate);
  bucket.lastRefill = now;

  if (bucket.tokens >= 1) {
    bucket.tokens -= 1;
    return true;
  }

  // Wait for a token to become available
  const waitMs = ((1 - bucket.tokens) / bucket.refillRate) * 1000;
  await new Promise(resolve => setTimeout(resolve, waitMs));
  bucket.tokens = 0;
  bucket.lastRefill = Date.now();
  return true;
}
