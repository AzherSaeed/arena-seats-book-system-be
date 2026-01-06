type Task<T> = () => Promise<T>;

/**
 * A worker-loop style async queue.
 *
 * Instead of recursively calling `process()` from `finally`, this
 * implementation runs a single async worker loop that continuously
 * pulls tasks from the queue up to `maxConcurrent` at a time.
 */
export class AsyncQueue<T> {
  private queue: Array<{
    task: Task<T>;
    resolve: (value: T) => void;
    reject: (error: Error) => void;
  }>;
  private readonly maxConcurrent: number;
  private activeWorkers: number;
  private workerRunning: boolean;

  constructor(maxConcurrent: number = 5) {
    this.queue = [];
    this.maxConcurrent = maxConcurrent;
    this.activeWorkers = 0;
    this.workerRunning = false;
  }

  enqueue(task: Task<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      this.queue.push({ task, resolve, reject });
      this.startWorkerLoop();
    });
  }

  private startWorkerLoop(): void {
    if (this.workerRunning) {
      return;
    }
    this.workerRunning = true;
    void this.worker();
  }

  private async worker(): Promise<void> {
    while (this.queue.length > 0 || this.activeWorkers > 0) {
      while (this.queue.length > 0 && this.activeWorkers < this.maxConcurrent) {
        const item = this.queue.shift();
        if (!item) break;

        this.activeWorkers++;

        item
          .task()
          .then((result) => {
            item.resolve(result);
          })
          .catch((error: Error) => {
            item.reject(error);
          })
          .finally(() => {
            this.activeWorkers--;
          });
      }

      // Yield back to event loop to avoid tight loop
      if (this.queue.length === 0 && this.activeWorkers === 0) {
        break;
      }
      await new Promise((r) => setTimeout(r, 0));
    }

    this.workerRunning = false;
  }

  size(): number {
    return this.queue.length;
  }

  clear(): void {
    this.queue = [];
  }
}

