/**
 * Custom rate-limiting middleware.
 * Limits each IP to `max` requests per `windowMs` milliseconds
 * on the routes it is applied to.
 */

const rateLimitStore = new Map();

// Clean up expired entries every 60 seconds
setInterval(() => {
  const now = Date.now();
  for (const [ip, timestamps] of rateLimitStore.entries()) {
    const valid = timestamps.filter((t) => now - t < 60_000);
    if (valid.length === 0) {
      rateLimitStore.delete(ip);
    } else {
      rateLimitStore.set(ip, valid);
    }
  }
}, 60_000);

function rateLimiter({ max = 5, windowMs = 60_000 } = {}) {
  return (req, res, next) => {
    const ip = req.ip || req.connection.remoteAddress;
    const now = Date.now();

    if (!rateLimitStore.has(ip)) {
      rateLimitStore.set(ip, []);
    }

    const timestamps = rateLimitStore.get(ip);

    // Remove timestamps outside the current window
    const valid = timestamps.filter((t) => now - t < windowMs);
    rateLimitStore.set(ip, valid);

    if (valid.length >= max) {
      return res.status(429).json({
        error: "Too Many Requests",
        message: `Rate limit exceeded. Max ${max} requests per ${windowMs / 1000}s.`,
        retryAfter: Math.ceil((valid[0] + windowMs - now) / 1000),
      });
    }

    valid.push(now);
    next();
  };
}

module.exports = rateLimiter;
