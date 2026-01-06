import { User } from '../types';

/**
 * Coalesces concurrent requests for the same user ID.
 *
 * Instead of storing raw Promises and attaching side-effects,
 * we keep a small record that tells us whether a fetch is in-flight.
 */
export class PendingRequestManager {
  private readonly pending: Map<
    number,
    {
      promise: Promise<User>;
      createdAt: number;
    }
  >;

  constructor() {
    this.pending = new Map();
  }

  getPendingRequest(id: number): Promise<User> | null {
    const record = this.pending.get(id);
    return record ? record.promise : null;
  }

  setPendingRequest(id: number, promise: Promise<User>): void {
    this.pending.set(id, { promise, createdAt: Date.now() });

    // Clean up after completion
    promise.finally(() => {
      this.pending.delete(id);
    });
  }

  clear(): void {
    this.pending.clear();
  }
}

