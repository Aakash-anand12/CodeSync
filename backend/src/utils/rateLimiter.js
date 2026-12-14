/** Token bucket: allows `capacity` actions, refilled evenly over `intervalMs`. One per socket per action. */
export class TokenBucket {
  constructor(capacity, intervalMs, now = () => Date.now()) {
    this.capacity = capacity;
    this.tokens = capacity;
    this.refillPerMs = capacity / intervalMs;
    this.now = now;
    this.last = now();
  }

  take() {
    const t = this.now();
    this.tokens = Math.min(this.capacity, this.tokens + (t - this.last) * this.refillPerMs);
    this.last = t;
    if (this.tokens < 1) return false;
    this.tokens -= 1;
    return true;
  }
}
