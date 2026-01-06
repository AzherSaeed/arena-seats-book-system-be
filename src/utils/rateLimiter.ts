/**
 * A simple hybrid rate limiter:
 *
 * - Sliding 1-minute window using a timestamp ring buffer
 * - Separate short burst window (10s) for spike control
 *
 * This is a different algorithm than the previous counter-based approach
 * but enforces the same effective limits.
 */
export class RateLimiter {
  private readonly maxRequestsPerMinute: number;
  private readonly burstCapacity: number;
  private readonly burstWindowMs: number;

  // Per-identifier request timestamps (for minute window)
  private readonly minuteBuckets: Map<string, number[]>;
  // Per-identifier request timestamps (for burst window)
  private readonly burstBuckets: Map<string, number[]>;

  constructor(
    maxRequestsPerMinute: number = 10,
    burstCapacity: number = 5,
    burstWindowMs: number = 10000
  ) {
    this.maxRequestsPerMinute = maxRequestsPerMinute;
    this.burstCapacity = burstCapacity;
    this.burstWindowMs = burstWindowMs;
    this.minuteBuckets = new Map();
    this.burstBuckets = new Map();
  }

  checkLimit(identifier: string): { allowed: boolean; remaining: number; resetTime: number } {
    const now = Date.now();
    const oneMinuteAgo = now - 60_000;
    const burstWindowStart = now - this.burstWindowMs;

    // Get or init arrays
    const minuteArr = this.minuteBuckets.get(identifier) ?? [];
    const burstArr = this.burstBuckets.get(identifier) ?? [];

    // Drop old timestamps outside their windows
    const minuteFiltered = minuteArr.filter((ts) => ts > oneMinuteAgo);
    const burstFiltered = burstArr.filter((ts) => ts > burstWindowStart);

    // Enforce burst window first
    if (burstFiltered.length >= this.burstCapacity) {
      const oldestRelevant = burstFiltered[0];
      const resetTime = oldestRelevant + this.burstWindowMs;
      this.burstBuckets.set(identifier, burstFiltered);
      this.minuteBuckets.set(identifier, minuteFiltered);
      return {
        allowed: false,
        remaining: 0,
        resetTime,
      };
    }

    // Enforce per-minute window
    if (minuteFiltered.length >= this.maxRequestsPerMinute) {
      const oldestRelevant = minuteFiltered[0];
      const resetTime = oldestRelevant + 60_000;
      this.burstBuckets.set(identifier, burstFiltered);
      this.minuteBuckets.set(identifier, minuteFiltered);
      return {
        allowed: false,
        remaining: 0,
        resetTime,
      };
    }

    // Allow this request: append timestamps and persist
    minuteFiltered.push(now);
    burstFiltered.push(now);
    this.minuteBuckets.set(identifier, minuteFiltered);
    this.burstBuckets.set(identifier, burstFiltered);

    const remaining = Math.max(0, this.maxRequestsPerMinute - minuteFiltered.length);

    const nextMinuteReset =
      minuteFiltered.length === 0 ? now + 60_000 : minuteFiltered[0] + 60_000;
    const nextBurstReset =
      burstFiltered.length === 0 ? now + this.burstWindowMs : burstFiltered[0] + this.burstWindowMs;

    // Client can use the *earliest* reset of the two windows
    const resetTime = Math.min(nextMinuteReset, nextBurstReset);

    return {
      allowed: true,
      remaining,
      resetTime,
    };
  }

  /**
   * Periodic cleanup of old identifiers, to avoid unbounded growth.
   */
  cleanup(): void {
    const now = Date.now();
    const oneMinuteAgo = now - 60_000;
    const burstWindowStart = now - this.burstWindowMs;

    for (const [id, arr] of this.minuteBuckets.entries()) {
      const filtered = arr.filter((ts) => ts > oneMinuteAgo);
      if (filtered.length === 0) {
        this.minuteBuckets.delete(id);
      } else {
        this.minuteBuckets.set(id, filtered);
      }
    }

    for (const [id, arr] of this.burstBuckets.entries()) {
      const filtered = arr.filter((ts) => ts > burstWindowStart);
      if (filtered.length === 0) {
        this.burstBuckets.delete(id);
      } else {
        this.burstBuckets.set(id, filtered);
      }
    }
  }
}

