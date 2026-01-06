import { User, CacheEntry, CacheStats } from '../types';

/**
 * LRU cache implementation using a single Map as an ordered list.
 *
 * Map in JS preserves insertion order. We treat the **end** of the Map
 * as the most recently used entry. Any time an entry is accessed we:
 *   1. delete it from the Map
 *   2. re-insert it, which moves it to the end
 *
 * This avoids maintaining a separate `accessOrder` array and keeps
 * LRU logic local to this class.
 */
export class LRUCache {
  private cache: Map<number, CacheEntry>;
  private maxSize: number;
  private ttl: number; // Time to live in milliseconds
  private stats: { hits: number; misses: number; responseTimes: number[] };

  constructor(maxSize: number = 100, ttl: number = 60000) {
    this.cache = new Map();
    this.maxSize = maxSize;
    this.ttl = ttl;
    this.stats = { hits: 0, misses: 0, responseTimes: [] };
  }

  get(key: number): User | null {
    const existing = this.cache.get(key);
    const now = Date.now();

    if (!existing) {
      this.stats.misses++;
      return null;
    }

    // Expired entry – lazily evict
    if (now >= existing.expiresAt) {
      this.cache.delete(key);
      this.stats.misses++;
      return null;
    }

    // Move to most-recently-used position
    this.cache.delete(key);
    this.cache.set(key, existing);

    this.stats.hits++;
    return existing.data;
  }

  set(key: number, value: User): void {
    const now = Date.now();
    const entry: CacheEntry = {
      data: value,
      timestamp: now,
      expiresAt: now + this.ttl,
    };

    // If key already exists, overwrite and move to MRU position
    if (this.cache.has(key)) {
      this.cache.delete(key);
      this.cache.set(key, entry);
      return;
    }

    // Evict least-recently-used when at capacity
    if (this.cache.size >= this.maxSize) {
      const lruKey = this.cache.keys().next().value as number | undefined;
      if (lruKey !== undefined) {
        this.cache.delete(lruKey);
      }
    }

    this.cache.set(key, entry);
  }

  delete(key: number): boolean {
    return this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
    this.stats.hits = 0;
    this.stats.misses = 0;
    this.stats.responseTimes = [];
  }

  size(): number {
    return this.cache.size;
  }

  getStats(): CacheStats {
    const averageResponseTime =
      this.stats.responseTimes.length > 0
        ? this.stats.responseTimes.reduce((a, b) => a + b, 0) /
          this.stats.responseTimes.length
        : 0;

    return {
      hits: this.stats.hits,
      misses: this.stats.misses,
      size: this.size(),
      averageResponseTime: Math.round(averageResponseTime * 100) / 100,
    };
  }

  recordResponseTime(time: number): void {
    this.stats.responseTimes.push(time);
    // Keep only last 1000 response times for averaging
    if (this.stats.responseTimes.length > 1000) {
      this.stats.responseTimes.shift();
    }
  }

  /**
   * Remove all expired entries in a single sweep.
   * This is called from a background task in `server.ts`.
   */
  clearStaleEntries(): number {
    const now = Date.now();
    let removed = 0;

    for (const [key, entry] of this.cache.entries()) {
      if (now >= entry.expiresAt) {
        this.cache.delete(key);
        removed++;
      }
    }

    return removed;
  }
}

