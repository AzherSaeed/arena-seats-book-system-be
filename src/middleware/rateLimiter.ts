import { Request, Response, NextFunction } from 'express';
import { RateLimiter } from '../utils/rateLimiter';

const rateLimiter = new RateLimiter(10, 5, 10000); // 10/min, 5 burst in 10s

// Clean up old entries every minute
setInterval(() => {
  rateLimiter.cleanup();
}, 60000);

export function rateLimitMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // Use IP address as identifier (in production, you might want to use API keys or user IDs)
  const identifier = req.ip || req.socket.remoteAddress || 'unknown';

  const result = rateLimiter.checkLimit(identifier);

  if (!result.allowed) {
    res.status(429).json({
      error: 'Rate limit exceeded',
      message: 'Too many requests. Please try again later.',
      resetTime: new Date(result.resetTime).toISOString(),
    });
    return;
  }

  // Add rate limit headers
  res.setHeader('X-RateLimit-Limit', '10');
  res.setHeader('X-RateLimit-Remaining', result.remaining.toString());
  res.setHeader('X-RateLimit-Reset', new Date(result.resetTime).toISOString());

  next();
}

