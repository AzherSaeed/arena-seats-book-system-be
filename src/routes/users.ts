import { Router, Request, Response } from 'express';
import { User } from '../types';
import { LRUCache } from '../utils/lruCache';
import { AsyncQueue } from '../utils/asyncQueue';
import { PendingRequestManager } from '../utils/pendingRequests';
import {
  getUserFromDatabase,
  addUserToDatabase,
} from '../data/mockUsers';

const router = Router();

// Initialize cache, queue, and pending request manager
const cache = new LRUCache(100, 60000); // 60 seconds TTL
const asyncQueue = new AsyncQueue<User>(5);
const pendingRequests = new PendingRequestManager();

// Simulate database call with 200ms delay
async function fetchUserFromDatabase(id: number): Promise<User> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const user = getUserFromDatabase(id);
      if (user) {
        resolve(user);
      } else {
        reject(new Error('User not found'));
      }
    }, 200);
  });
}

// GET /users/:id
router.get('/:id', async (req: Request, res: Response) => {
  const startTime = Date.now();
  const userId = parseInt(req.params.id, 10);

  if (isNaN(userId)) {
    return res.status(400).json({ error: 'Invalid user ID' });
  }

  try {
    // Check cache first
    const cachedUser = cache.get(userId);
    if (cachedUser) {
      const responseTime = Date.now() - startTime;
      cache.recordResponseTime(responseTime);
      return res.json(cachedUser);
    }

    // Check if there's already a pending request for this user ID
    const pendingRequest = pendingRequests.getPendingRequest(userId);
    if (pendingRequest) {
      try {
        const user = await pendingRequest;
        // Cache the result
        cache.set(userId, user);
        const responseTime = Date.now() - startTime;
        cache.recordResponseTime(responseTime);
        return res.json(user);
      } catch (error) {
        return res.status(404).json({ error: 'User not found' });
      }
    }

    // Create a new promise for fetching user data
    const fetchPromise = asyncQueue.enqueue(() => fetchUserFromDatabase(userId));
    pendingRequests.setPendingRequest(userId, fetchPromise);

    try {
      const user = await fetchPromise;
      // Only cache if not already cached (in case another request cached it first)
      if (!cache.get(userId)) {
        cache.set(userId, user);
      }
      const responseTime = Date.now() - startTime;
      cache.recordResponseTime(responseTime);
      return res.json(user);
    } catch (error) {
      return res.status(404).json({ error: 'User not found' });
    }
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /users
router.post('/', async (req: Request, res: Response) => {
  const { name, email } = req.body;

  if (!name || !email) {
    return res.status(400).json({ error: 'Name and email are required' });
  }

  try {
    // Add user to database
    const newUser = addUserToDatabase({ name, email });
    
    // Cache the new user
    cache.set(newUser.id, newUser);
    
    return res.status(201).json(newUser);
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export { router as usersRouter, cache, pendingRequests };

