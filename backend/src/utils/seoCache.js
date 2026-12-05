import { db } from '../db/client.js';

const CACHE_TTL_MS = 60 * 1000;
let cachedPayload = null;
let cachedAt = 0;

export const invalidatePortfolioCache = () => {
    cachedPayload = null;
    cachedAt = 0;
};

export const getPublicPortfolioSnapshot = async () => {
    const now = Date.now();
    if (cachedPayload && now - cachedAt < CACHE_TTL_MS) {
        return cachedPayload;
    }

    const [contentRes, projectsRes] = await Promise.all([
        db.execute('SELECT section_key, content_json, is_active, updated_at FROM portfolio_content'),
        db.execute('SELECT * FROM projects WHERE is_active != 0 ORDER BY order_index ASC, created_at DESC')
    ]);

    const content = {};
    let latestTimestamp = null;

    for (const row of contentRes.rows) {
        let parsedData = {};
        try {
            parsedData = row.content_json ? JSON.parse(row.content_json) : {};
        } catch {
            parsedData = {};
        }
        content[row.section_key] = {
            data: parsedData,
            is_active: row.is_active === 1
        };
        if (row.updated_at && (!latestTimestamp || row.updated_at > latestTimestamp)) {
            latestTimestamp = row.updated_at;
        }
    }

    const projects = projectsRes.rows.map((p) => {
        if (p.created_at && (!latestTimestamp || p.created_at > latestTimestamp)) {
            latestTimestamp = p.created_at;
        }
        return { ...p };
    });

    cachedPayload = {
        content,
        projects,
        lastModified: latestTimestamp
    };
    cachedAt = now;

    return cachedPayload;
};
