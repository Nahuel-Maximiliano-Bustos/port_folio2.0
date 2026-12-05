import { db } from '../db/client.js';
import { invalidatePortfolioCache } from '../utils/seoCache.js';

// ---- SECTION VISIBILITY ----
export const getSections = async (req, res) => {
    try {
        const result = await db.execute('SELECT section_key, is_active FROM portfolio_content');
        const sections = {};
        result.rows.forEach(row => {
            sections[row.section_key] = row.is_active === 1;
        });
        res.json(sections);
    } catch (error) {
        console.error('Error fetching sections:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const getPublicContent = async (req, res) => {
    try {
        const result = await db.execute('SELECT section_key, content_json, is_active FROM portfolio_content');
        const content = {};
        result.rows.forEach(row => {
            let parsedData = {};
            try {
                parsedData = row.content_json ? JSON.parse(row.content_json) : {};
            } catch (parseErr) {
                console.error(`Invalid JSON in section "${row.section_key}":`, parseErr);
                parsedData = {};
            }
            content[row.section_key] = {
                data: parsedData,
                is_active: row.is_active === 1
            };
        });
        res.json(content);
    } catch (error) {
        console.error('Error fetching public content:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const updateContentSection = async (req, res) => {
    try {
        const { section_key } = req.params;
        const { content_json } = req.body || {};

        if (!section_key || !section_key.trim()) {
            return res.status(400).json({ error: 'section_key is required' });
        }

        if (content_json === undefined || content_json === null) {
            return res.status(400).json({ error: 'content_json is required' });
        }

        let jsonString;
        if (typeof content_json === 'object') {
            jsonString = JSON.stringify(content_json);
        } else if (typeof content_json === 'string') {
            try {
                // Validate that string is valid JSON before saving
                JSON.parse(content_json);
                jsonString = content_json;
            } catch {
                return res.status(400).json({ error: 'content_json must be valid JSON' });
            }
        } else {
            return res.status(400).json({ error: 'content_json must be an object or JSON string' });
        }

        await db.execute({
            sql: `INSERT INTO portfolio_content (section_key, content_json, is_active)
                  VALUES (?, ?, 1)
                  ON CONFLICT(section_key) DO UPDATE SET
                      content_json = excluded.content_json,
                      updated_at = CURRENT_TIMESTAMP`,
            args: [section_key.trim(), jsonString]
        });

        invalidatePortfolioCache();
        res.json({ success: true, section_key: section_key.trim() });
    } catch (error) {
        console.error('Error updating content section:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const toggleSection = async (req, res) => {
    try {
        const { section_key, is_active } = req.body || {};

        if (!section_key || typeof section_key !== 'string' || !section_key.trim()) {
            return res.status(400).json({ error: 'section_key is required' });
        }

        const activeFlag = is_active ? 1 : 0;

        await db.execute({
            sql: `INSERT INTO portfolio_content (section_key, content_json, is_active) VALUES (?, '{}', ?)
                  ON CONFLICT(section_key) DO UPDATE SET is_active = excluded.is_active, updated_at = CURRENT_TIMESTAMP`,
            args: [section_key.trim(), activeFlag]
        });

        invalidatePortfolioCache();
        res.json({ success: true, section_key: section_key.trim(), is_active: Boolean(activeFlag) });
    } catch (error) {
        console.error('Error toggling section:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// ---- PROJECTS ----
export const getProjects = async (req, res) => {
    try {
        const result = await db.execute('SELECT * FROM projects ORDER BY order_index ASC, created_at DESC');
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching projects:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const createProject = async (req, res) => {
    try {
        const { title, description, tags, repo_url, live_url, image_url, order_index, is_active } = req.body || {};

        if (!title || typeof title !== 'string' || !title.trim()) {
            return res.status(400).json({ error: 'Project title is required' });
        }

        const activeFlag = is_active === false || is_active === 0 || is_active === '0' ? 0 : 1;

        const result = await db.execute({
            sql: `INSERT INTO projects (title, description, tags, repo_url, live_url, image_url, order_index, is_active) 
                  VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING *`,
            args: [
                title.trim(),
                description || null,
                tags || null,
                repo_url || null,
                live_url || null,
                image_url || null,
                Number(order_index) || 0,
                activeFlag
            ]
        });

        invalidatePortfolioCache();
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating project:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const updateProject = async (req, res) => {
    try {
        const { id } = req.params;
        const { title, description, tags, repo_url, live_url, image_url, order_index, is_active } = req.body || {};

        const updates = [];
        const args = [];

        if (title !== undefined) {
            if (typeof title !== 'string' || !title.trim()) {
                return res.status(400).json({ error: 'Project title cannot be empty' });
            }
            updates.push('title = ?');
            args.push(title.trim());
        }
        if (description !== undefined) { updates.push('description = ?'); args.push(description || null); }
        if (tags !== undefined) { updates.push('tags = ?'); args.push(tags || null); }
        if (repo_url !== undefined) { updates.push('repo_url = ?'); args.push(repo_url || null); }
        if (live_url !== undefined) { updates.push('live_url = ?'); args.push(live_url || null); }
        if (image_url !== undefined) { updates.push('image_url = ?'); args.push(image_url || null); }
        if (order_index !== undefined) { updates.push('order_index = ?'); args.push(Number(order_index) || 0); }
        if (is_active !== undefined) {
            const activeFlag = is_active === false || is_active === 0 || is_active === '0' ? 0 : 1;
            updates.push('is_active = ?');
            args.push(activeFlag);
        }

        if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });

        args.push(id);
        const result = await db.execute({
            sql: `UPDATE projects SET ${updates.join(', ')} WHERE id = ? RETURNING *`,
            args
        });

        if (result.rows.length === 0) return res.status(404).json({ error: 'Project not found' });
        invalidatePortfolioCache();
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error updating project:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const deleteProject = async (req, res) => {
    try {
        const { id } = req.params;
        await db.execute({ sql: 'DELETE FROM projects WHERE id = ?', args: [id] });
        invalidatePortfolioCache();
        res.json({ success: true });
    } catch (error) {
        console.error('Error deleting project:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
