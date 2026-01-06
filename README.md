# User Data API with Advanced Caching and Rate Limiting

A highly efficient Express.js API that serves user data with advanced caching strategies, rate limiting, and asynchronous processing to handle high traffic and improve performance.

## Features

- ✅ **Express.js Server** with TypeScript for type safety
- ✅ **LRU Cache** with 60-second TTL and automatic stale entry cleanup
- ✅ **Cache Statistics** tracking hits, misses, size, and average response time
- ✅ **Rate Limiting** with burst capacity (10 requests/min, 5 burst in 10s)
- ✅ **Asynchronous Processing** queue for database calls
- ✅ **Concurrent Request Handling** to prevent duplicate database calls
- ✅ **User Management** endpoints (GET, POST)
- ✅ **Cache Management** endpoints (DELETE, GET status)

## Installation

1. Install dependencies:
```bash
npm install
```

2. Build the TypeScript code:
```bash
npm run build
```

3. Start the server:
```bash
npm start
```

For development with auto-reload:
```bash
npm run dev
```

## API Endpoints

### GET /users/:id
Retrieve user data by ID. Uses cache for fast responses.

**Example:**
```bash
GET http://localhost:3000/users/1
```

**Response:**
```json
{
  "id": 1,
  "name": "John Doe",
  "email": "john@example.com"
}
```

**First request:** ~200ms (simulated database call)
**Cached requests:** <10ms (from cache)

### POST /users
Create a new user.

**Example:**
```bash
POST http://localhost:3000/users
Content-Type: application/json

{
  "name": "Bob Wilson",
  "email": "bob@example.com"
}
```

**Response:**
```json
{
  "id": 4,
  "name": "Bob Wilson",
  "email": "bob@example.com"
}
```

### DELETE /cache
Clear the entire cache.

**Example:**
```bash
DELETE http://localhost:3000/cache
```

**Response:**
```json
{
  "message": "Cache cleared successfully"
}
```

### GET /cache/status
Get current cache statistics.

**Example:**
```bash
GET http://localhost:3000/cache/status
```

**Response:**
```json
{
  "hits": 45,
  "misses": 10,
  "size": 3,
  "averageResponseTime": 15.5
}
```

### GET /health
Health check endpoint.

**Example:**
```bash
GET http://localhost:3000/health
```

## Rate Limiting

The API implements sophisticated rate limiting:
- **10 requests per minute** per IP address
- **5 requests burst capacity** in a 10-second window
- Returns `429 Too Many Requests` when limit is exceeded

Rate limit headers are included in responses:
- `X-RateLimit-Limit`: Maximum requests allowed
- `X-RateLimit-Remaining`: Remaining requests in current window
- `X-RateLimit-Reset`: When the rate limit resets

## Testing with Postman

1. **Test Cache Hit:**
   - First request to `GET /users/1` will take ~200ms
   - Subsequent requests will be instant (<10ms)

2. **Test Rate Limiting:**
   - Send 6 rapid requests to any endpoint
   - The 6th request should return 429 status code

3. **Test Concurrent Requests:**
   - Send multiple simultaneous requests for the same user ID
   - All requests should return the same user data
   - Only one database call should be made

4. **Test Cache Management:**
   - Request cache status
   - Clear cache
   - Verify cache status shows zero hits/misses after clear

5. **Test User Creation:**
   - Create a new user with POST
   - Retrieve the new user with GET
   - Verify it's cached immediately

## Project Structure

```
backend assignment/
├── src/
│   ├── data/
│   │   └── mockUsers.ts          # Mock user database
│   ├── middleware/
│   │   └── rateLimiter.ts        # Rate limiting middleware
│   ├── routes/
│   │   ├── users.ts              # User endpoints
│   │   └── cache.ts              # Cache management endpoints
│   ├── types/
│   │   └── index.ts              # TypeScript type definitions
│   ├── utils/
│   │   ├── lruCache.ts           # LRU cache implementation
│   │   ├── rateLimiter.ts        # Rate limiter class
│   │   ├── asyncQueue.ts         # Async processing queue
│   │   └── pendingRequests.ts    # Concurrent request handler
│   └── server.ts                 # Main server file
├── package.json
├── tsconfig.json
└── README.md
```

## Implementation Details

### LRU Cache
- Implements Least Recently Used eviction policy
- 60-second TTL for all cache entries
- Automatic background cleanup of stale entries every 30 seconds
- Tracks cache statistics (hits, misses, response times)

### Rate Limiting
- Token bucket algorithm with burst capacity
- Per-IP address limiting
- Automatic cleanup of old rate limit records

### Asynchronous Processing
- Queue-based system for database calls
- Configurable concurrency (default: 5 concurrent operations)
- Prevents system overload during high traffic

### Concurrent Request Handling
- Tracks pending requests for the same user ID
- Multiple simultaneous requests for the same user share a single database call
- Prevents duplicate database queries and improves efficiency

## License

ISC

