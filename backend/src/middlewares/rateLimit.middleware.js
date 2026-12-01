const buckets = new Map();

// Periodically purge expired entries to avoid unbounded memory growth
setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of buckets.entries()) {
        if (entry.resetAt <= now) {
            buckets.delete(key);
        }
    }
}, 60_000).unref();

export const createRateLimiter = ({ windowMs = 15 * 60 * 1000, max = 30, message = 'Too many requests, please try again later.' } = {}) => {
    return (req, res, next) => {
        const ip = req.ip || req.socket?.remoteAddress || 'unknown';
        const bucketKey = `${req.baseUrl}${req.path}:${ip}`;
        const now = Date.now();

        let entry = buckets.get(bucketKey);
        if (!entry || entry.resetAt <= now) {
            entry = { count: 0, resetAt: now + windowMs };
            buckets.set(bucketKey, entry);
        }

        entry.count += 1;
        res.setHeader('X-RateLimit-Limit', String(max));
        res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - entry.count)));

        if (entry.count > max) {
            return res.status(429).json({ error: message });
        }

        next();
    };
};
