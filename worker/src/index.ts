import { createWorkerApp } from './app';

const app = createWorkerApp();

export { createWorkerApp } from './app';
export { FixedWindowRateLimiter, type RateLimiter, type RateLimitResult } from './rateLimit';

export default {
  fetch(request: Request): Promise<Response> {
    return app.fetch(request);
  },
};
