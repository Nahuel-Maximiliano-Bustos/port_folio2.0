import { db } from '../db/client.js';
import webpush from 'web-push';
import { z } from 'zod';

const leadSchema = z.object({
    full_name: z.string().trim().min(1, 'Name is required').max(150),
    email: z.string().trim().email('Valid email is required').max(200),
    phone: z.string().trim().max(50).optional().nullable(),
    subject: z.string().trim().max(200).optional().nullable(),
    message: z.string().trim().min(1, 'Message is required').max(5000),
});

const updateLeadSchema = z.object({
    status: z.enum(['Nuevo', 'Contactado', 'Cerrado']).optional(),
    priority: z.enum(['Baja', 'Normal', 'Alta']).optional(),
    is_starred: z.union([z.boolean(), z.number()]).optional(),
    is_archived: z.union([z.boolean(), z.number()]).optional(),
    is_deleted: z.union([z.boolean(), z.number()]).optional(),
    category: z.string().trim().max(100).optional().nullable(),
});

const parseTimeToMinutes = (hhmm) => {
    if (typeof hhmm !== 'string') return null;
    const match = hhmm.trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return null;
    const h = Number(match[1]);
    const m = Number(match[2]);
    if (h < 0 || h > 23 || m < 0 || m > 59) return null;
    return h * 60 + m;
};

const isWithinQuietHours = async () => {
    try {
        const res = await db.execute(
            "SELECT setting_key, setting_value FROM admin_settings WHERE setting_key IN ('quiet_hours_start', 'quiet_hours_end')"
        );
        const map = {};
        for (const row of res.rows) {
            map[row.setting_key] = row.setting_value;
        }
        const start = parseTimeToMinutes(map.quiet_hours_start);
        const end = parseTimeToMinutes(map.quiet_hours_end);
        if (start === null || end === null || start === end) {
            return false;
        }
        const now = new Date();
        const currentMinutes = now.getHours() * 60 + now.getMinutes();
        if (start < end) {
            return currentMinutes >= start && currentMinutes < end;
        }
        // Overnight window (e.g., 22:00 to 08:00)
        return currentMinutes >= start || currentMinutes < end;
    } catch (err) {
        console.error('Error checking quiet hours:', err);
        return false;
    }
};

export const submitLead = async (req, res) => {
    try {
        const parsed = leadSchema.safeParse(req.body || {});
        if (!parsed.success) {
            return res.status(400).json({
                error: parsed.error.issues?.[0]?.message || 'Missing or invalid required fields'
            });
        }

        const { full_name, email, phone, subject, message } = parsed.data;

        const result = await db.execute({
            sql: `INSERT INTO leads (full_name, email, phone, subject, message) 
                  VALUES (?, ?, ?, ?, ?) RETURNING *`,
            args: [full_name, email, phone || null, subject || null, message]
        });

        const newLead = result.rows[0];

        // Emit real-time notification to authenticated admin clients via Socket.io
        if (req.io) {
            req.io.emit('new_lead', newLead);
        }

        // Send Web Push Notification if VAPID is configured and outside quiet hours
        const hasVapid = Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
        if (hasVapid && !(await isWithinQuietHours())) {
            try {
                const subsResult = await db.execute('SELECT * FROM push_subscriptions');
                const payload = JSON.stringify({
                    title: '¡Nuevo Lead Recibido!',
                    body: `${full_name} te ha enviado un mensaje.`,
                    url: '/admin/inbox'
                });

                const promises = subsResult.rows.map(async (sub) => {
                    const pushSubscription = {
                        endpoint: sub.endpoint,
                        keys: {
                            p256dh: sub.p256dh,
                            auth: sub.auth
                        }
                    };
                    try {
                        await webpush.sendNotification(pushSubscription, payload);
                    } catch (err) {
                        console.error('Error sending push to endpoint', sub.endpoint, err.statusCode || err.message);
                        if (err.statusCode === 410 || err.statusCode === 404) {
                            await db.execute({
                                sql: 'DELETE FROM push_subscriptions WHERE endpoint = ?',
                                args: [sub.endpoint]
                            }).catch((delErr) => console.error('Error deleting expired subscription:', delErr));
                        }
                    }
                });

                await Promise.all(promises);
            } catch (pushErr) {
                console.error('Error during push notification broadcast:', pushErr);
            }
        }

        res.status(201).json({ success: true, message: 'Message sent successfully' });
    } catch (error) {
        console.error('Error submitting lead:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const getLeads = async (req, res) => {
    try {
        const result = await db.execute('SELECT * FROM leads ORDER BY created_at DESC');
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching leads:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const updateLeadStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const parsed = updateLeadSchema.safeParse(req.body || {});
        if (!parsed.success) {
            return res.status(400).json({ error: parsed.error.issues?.[0]?.message || 'Invalid update payload' });
        }

        const { status, priority, is_starred, is_archived, is_deleted, category } = parsed.data;
        
        const updates = [];
        const args = [];
        
        if (status !== undefined) { updates.push('status = ?'); args.push(status); }
        if (priority !== undefined) { updates.push('priority = ?'); args.push(priority); }
        if (is_starred !== undefined) { updates.push('is_starred = ?'); args.push(is_starred ? 1 : 0); }
        if (is_archived !== undefined) { updates.push('is_archived = ?'); args.push(is_archived ? 1 : 0); }
        if (is_deleted !== undefined) { updates.push('is_deleted = ?'); args.push(is_deleted ? 1 : 0); }
        if (category !== undefined) { updates.push('category = ?'); args.push(category); }

        if (updates.length === 0) {
            return res.status(400).json({ error: 'No fields to update' });
        }

        args.push(id);
        const sql = `UPDATE leads SET ${updates.join(', ')} WHERE id = ? RETURNING *`;
        
        const result = await db.execute({ sql, args });
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Lead not found' });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error updating lead:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const emptyTrash = async (req, res) => {
    try {
        await db.execute('DELETE FROM leads WHERE is_deleted = 1');
        res.json({ success: true, message: 'Trash emptied successfully' });
    } catch (error) {
        console.error('Error emptying trash:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
