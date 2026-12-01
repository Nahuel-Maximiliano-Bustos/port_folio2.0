import bcrypt from 'bcrypt';
import { db, initDB } from './src/db/client.js';

const seed = async () => {
    await initDB();

    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
        console.error('Missing ADMIN_EMAIL or ADMIN_PASSWORD environment variables.');
        process.exit(1);
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);

        const existing = await db.execute({
            sql: 'SELECT id FROM admin_users WHERE email = ?',
            args: [email]
        });

        if (existing.rows.length > 0) {
            await db.execute({
                sql: 'UPDATE admin_users SET password_hash = ? WHERE email = ?',
                args: [hashedPassword, email]
            });
            console.log(`Admin password updated for: ${email}`);
        } else {
            await db.execute({
                sql: 'INSERT INTO admin_users (email, password_hash) VALUES (?, ?)',
                args: [email, hashedPassword]
            });
            console.log(`Admin user created: ${email}`);
        }
    } catch (e) {
        console.error('Error seeding database:', e);
        process.exit(1);
    }

    process.exit(0);
};

seed();
