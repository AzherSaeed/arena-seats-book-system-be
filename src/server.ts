import express, { Express } from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import { usersRouter } from './routes/users';
import { cacheRouter } from './routes/cache';
import { rateLimitMiddleware } from './middleware/rateLimiter';
import { cache } from './routes/users';

const app: Express = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Apply rate limiting to all routes
app.use(rateLimitMiddleware);

// Routes
app.use('/users', usersRouter);
app.use('/cache', cacheRouter);

// GET /cache-status endpoint (as per assignment requirement)
app.get('/cache-status', (req, res) => {
  const stats = cache.getStats();
  res.json(stats);
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Background task to clear stale cache entries every 30 seconds
setInterval(() => {
  const removedCount = cache.clearStaleEntries();
  if (removedCount > 0) {
    console.log(`Cleared ${removedCount} stale cache entries`);
  }
}, 30000);

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Users endpoint: http://localhost:${PORT}/users/:id`);
  console.log(`Cache status: http://localhost:${PORT}/cache-status`);
});

export default app;

