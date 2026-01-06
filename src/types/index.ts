export interface User {
  id: number;
  name: string;
  email: string;
}

export interface CacheEntry {
  data: User;
  timestamp: number;
  expiresAt: number;
}

export interface CacheStats {
  hits: number;
  misses: number;
  size: number;
  averageResponseTime: number;
}

export interface RateLimitInfo {
  count: number;
  resetTime: number;
  burstCount: number;
  burstResetTime: number;
}

