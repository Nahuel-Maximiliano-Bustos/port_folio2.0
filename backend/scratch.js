import { createClient } from '@libsql/client';
import dotenv from 'dotenv';
dotenv.config();

const db = createClient({
    url: process.env.TURSO_DATABASE_URL || 'file:./local.db',
    authToken: process.env.TURSO_AUTH_TOKEN
});

async function checkDb() {
    try {
        const res = await db.execute('SELECT * FROM projects');
        console.log("Projects count:", res.rows.length);
        if (res.rows.length > 0) {
            console.log("First project is_active:", res.rows[0].is_active);
        }
        const content = await db.execute("SELECT * FROM portfolio_content WHERE section_key = 'projects'");
        console.log("Projects section active:", content.rows[0]);
    } catch(e) {
        console.error("DB error:", e);
    }
}
checkDb();
