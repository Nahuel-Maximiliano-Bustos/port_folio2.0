import jwt from 'jsonwebtoken';

let warnedFallbackSecret = false;

export const getJwtSecret = () => {
    if (process.env.JWT_SECRET) {
        return process.env.JWT_SECRET;
    }
    if (!warnedFallbackSecret) {
        console.warn('[SECURITY] JWT_SECRET is not set. Using insecure fallback key for development only.');
        warnedFallbackSecret = true;
    }
    return 'supersecretjwtkey_change_in_production';
};

export const verifyToken = (token) => {
    return jwt.verify(token, getJwtSecret());
};

export const requireAuth = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    const token = authHeader.split(' ')[1];
    try {
        const decoded = verifyToken(token);
        req.user = decoded;
        next();
    } catch {
        return res.status(401).json({ error: 'Invalid token' });
    }
};
