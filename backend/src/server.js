import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import webpush from 'web-push';
import { initDB } from './db/client.js';
import { verifyToken } from './middlewares/auth.middleware.js';

// Routes imports
import authRoutes from './routes/auth.routes.js';
import leadsRoutes from './routes/leads.routes.js';
import pushRoutes from './routes/push.routes.js';
import metricsRoutes from './routes/metrics.routes.js';
import settingsRoutes from './routes/settings.routes.js';
import cmsRoutes from './routes/cms.routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

// Setup web-push
if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    webpush.setVapidDetails(
        process.env.VAPID_SUBJECT || 'mailto:admin@admin.com',
        process.env.VAPID_PUBLIC_KEY,
        process.env.VAPID_PRIVATE_KEY
    );
} else {
    console.warn('[PUSH] VAPID keys not configured. Web Push notifications are disabled.');
}

const allowedOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map(o => o.trim()).filter(Boolean)
    : true;

const app = express();
app.set('trust proxy', 1);

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: allowedOrigins,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']
    }
});

// Require valid admin JWT before accepting Socket.IO connections
io.use((socket, next) => {
    const rawToken = socket.handshake.auth?.token
        || (socket.handshake.headers?.authorization?.startsWith('Bearer ')
            ? socket.handshake.headers.authorization.split(' ')[1]
            : null);

    if (!rawToken) {
        return next(new Error('Unauthorized'));
    }

    try {
        socket.user = verifyToken(rawToken);
        return next();
    } catch {
        return next(new Error('Invalid token'));
    }
});

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '2mb' }));

// Socket.io connection (authenticated admins only)
io.on('connection', (socket) => {
    console.log('Admin connected via WebSocket:', socket.id, socket.user?.email);
    
    socket.on('disconnect', () => {
        console.log('Admin disconnected:', socket.id);
    });
});

// Middleware to inject io into req
app.use((req, res, next) => {
    req.io = io;
    next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/leads', leadsRoutes);
app.use('/api/push', pushRoutes);
app.use('/api/metrics', metricsRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/cms', cmsRoutes);

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date() });
});

// Return JSON 404 for unknown API endpoints instead of serving index.html
app.use('/api', (req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
});

// Serve frontend static files
const frontendPath = path.join(__dirname, '../../frontend/dist');
const frontendIndex = path.join(frontendPath, 'index.html');

const isAdminHtmlRoute = (pathname) =>
    pathname === '/admin' || pathname.startsWith('/admin/') || pathname === '/login';

const applyAdminPwaHead = (html) =>
    html
        .replace(
            '<meta name="apple-mobile-web-app-title" content="Nahuel Bustos" />',
            '<meta name="apple-mobile-web-app-title" content="Admin" />'
        )
        .replace(
            '<link rel="manifest" href="/manifest.json" />',
            '<link rel="manifest" href="/manifest-admin.json" />'
        )
        .replace(
            '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />',
            '<link rel="apple-touch-icon" sizes="180x180" href="/admin-apple-touch-icon.png" />'
        )
        .replace(
            '<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png" />',
            '<link rel="icon" type="image/png" sizes="192x192" href="/admin-icon-192.png" />'
        )
        .replace(
            '<link rel="icon" type="image/png" sizes="512x512" href="/icon-512.png" />',
            '<link rel="icon" type="image/png" sizes="512x512" href="/admin-icon-512.png" />'
        )
        .replace(
            '<title>Nahuel M. Bustos</title>',
            '<title>Panel de Administración | Nahuel M. Bustos</title>'
        );

app.use(express.static(frontendPath, {
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('manifest.json') || filePath.endsWith('manifest-admin.json')) {
            res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-cache');
        } else if (filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-cache');
        }
    }
}));

// Catch-all route for React Router (injects Admin PWA metadata for /admin* and /login)
app.use((req, res) => {
    if (!fs.existsSync(frontendIndex)) {
        return res.status(404).json({ error: 'Frontend build not found' });
    }

    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');

    if (isAdminHtmlRoute(req.path)) {
        const html = fs.readFileSync(frontendIndex, 'utf-8');
        res.type('html');
        return res.send(applyAdminPwaHead(html));
    }

    return res.sendFile(frontendIndex);
});

// Global error handler (handles malformed JSON, etc.)
app.use((err, req, res, next) => {
    if (err && (err.type === 'entity.parse.failed' || err instanceof SyntaxError)) {
        return res.status(400).json({ error: 'Invalid JSON payload' });
    }
    console.error('Unhandled server error:', err);
    if (res.headersSent) return next(err);
    return res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 3001;

initDB()
    .then(() => {
        server.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    })
    .catch((err) => {
        console.error('Failed to start server due to DB init error:', err);
        process.exit(1);
    });
