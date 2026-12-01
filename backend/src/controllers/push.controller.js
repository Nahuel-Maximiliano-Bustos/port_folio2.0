import { db } from '../db/client.js';

export const subscribe = async (req, res) => {
    const subscription = req.body || {};
    const { endpoint, keys } = subscription;

    if (!endpoint || !keys?.p256dh || !keys?.auth) {
        return res.status(400).json({ error: 'Invalid push subscription payload' });
    }

    try {
        await db.execute({
            sql: `INSERT INTO push_subscriptions (endpoint, p256dh, auth) VALUES (?, ?, ?)
                  ON CONFLICT(endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth`,
            args: [endpoint, keys.p256dh, keys.auth]
        });

        res.status(201).json({ message: 'Subscribed successfully' });
    } catch (error) {
        console.error('Error saving push subscription:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const unsubscribe = async (req, res) => {
    const { endpoint } = req.body || {};

    if (!endpoint) {
        return res.status(400).json({ error: 'Subscription endpoint is required' });
    }

    try {
        await db.execute({
            sql: 'DELETE FROM push_subscriptions WHERE endpoint = ?',
            args: [endpoint]
        });

        res.json({ success: true, message: 'Unsubscribed successfully' });
    } catch (error) {
        console.error('Error deleting push subscription:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const getVapidPublicKey = (req, res) => {
    if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) {
        return res.status(503).json({
            error: 'Push notifications are not configured on the server',
            publicKey: null
        });
    }
    res.json({ publicKey: process.env.VAPID_PUBLIC_KEY });
};
