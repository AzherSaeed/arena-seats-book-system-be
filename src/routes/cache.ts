import { Router, Request, Response } from 'express';
import { cache, pendingRequests } from './users';

const router = Router();

// DELETE /cache
router.delete('/', (req: Request, res: Response) => {
  cache.clear();
  pendingRequests.clear();
  res.json({ message: 'Cache cleared successfully' });
});

export { router as cacheRouter };

