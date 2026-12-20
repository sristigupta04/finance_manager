"use strict";

// Small in-memory rate limiter. Good enough for a single server instance.
// For multi-instance deployments, move the counters to Redis.

const buckets = new Map();

const createRateLimiter = ({
  windowMs = 60 * 1000,
  max = 300,
  message = "Too many requests. Please slow down and try again later.",
} = {}) => {
  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of buckets) {
      if (entry.resetAt <= now) buckets.delete(key);
    }
  }, Math.max(windowMs, 60 * 1000));

  if (typeof cleanup.unref === "function") cleanup.unref();

  return (req, res, next) => {
    const key = `${req.ip}|${req.baseUrl || ""}|${max}`;
    const now = Date.now();

    let entry = buckets.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      buckets.set(key, entry);
    }

    entry.count += 1;

    const remaining = Math.max(0, max - entry.count);
    res.setHeader("RateLimit-Limit", String(max));
    res.setHeader("RateLimit-Remaining", String(remaining));
    res.setHeader("RateLimit-Reset", String(Math.ceil(entry.resetAt / 1000)));

    if (entry.count > max) {
      res.setHeader("Retry-After", String(Math.ceil((entry.resetAt - now) / 1000)));
      res.status(429).json({ success: false, message });
      return;
    }

    next();
  };
};

const parseMax = (value, fallback) => {
  const parsed = parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const apiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: parseMax(process.env.RATE_LIMIT_MAX, 600),
});

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: parseMax(process.env.AUTH_RATE_LIMIT_MAX, 100),
  message: "Too many login attempts. Please wait a few minutes and try again.",
});

module.exports = { createRateLimiter, apiLimiter, authLimiter };
