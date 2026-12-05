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
import { getPublicPortfolioSnapshot } from './utils/seoCache.js';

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
app.disable('x-powered-by');
app.set('trust proxy', 1);

const SITE_URL = (process.env.SITE_URL || 'https://nahuel-m-bustos.onrender.com').replace(/\/+$/, '');

// Security headers middleware
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
});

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

const isPublicKnownRoute = (pathname) => pathname === '/' || pathname === '/index.html';

const escapeHtml = (value) =>
    String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

const safeJsonForScript = (data) =>
    JSON.stringify(data)
        .replace(/</g, '\\u003c')
        .replace(/>/g, '\\u003e')
        .replace(/&/g, '\\u0026')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029');

const buildDynamicStructuredData = (snapshot) => {
    const hero = snapshot?.content?.hero?.data || {};
    const contactInfo = snapshot?.content?.contact?.data?.contact_info || {};
    const techCategories = Array.isArray(snapshot?.content?.tech_stack?.data?.categories)
        ? snapshot.content.tech_stack.data.categories
        : [];
    const skills = techCategories.flatMap((cat) =>
        Array.isArray(cat?.skills) ? cat.skills.map((s) => s?.name).filter(Boolean) : []
    );
    const sameAs = [hero.github_url, hero.linkedin_url].filter(Boolean);

    const graph = [
        {
            '@type': 'Person',
            '@id': `${SITE_URL}/#person`,
            name: 'Nahuel Maximiliano Bustos',
            url: `${SITE_URL}/`,
            image: `${SITE_URL}/foto_cutout.png`,
            email: `mailto:${contactInfo.email || hero.email || 'programandoconnahu@gmail.com'}`,
            jobTitle: 'Desarrollador Web, Diseñador Gráfico y Analista de Datos',
            description:
                'Desarrollo web y de aplicaciones, diseño gráfico, soluciones digitales, análisis de datos y proyectos independientes.',
            address: {
                '@type': 'PostalAddress',
                addressLocality: 'Córdoba',
                addressRegion: 'Córdoba',
                addressCountry: 'AR'
            },
            sameAs: sameAs.length > 0 ? sameAs : [
                'https://github.com/Nahuel-Maximiliano-Bustos',
                'https://www.linkedin.com/in/nahuel-maximiliano-bustos-b5b977288'
            ],
            knowsAbout: Array.from(new Set([
                'Desarrollo Web',
                'Desarrollo de Aplicaciones',
                'Diseño Gráfico',
                'Soluciones Digitales',
                'Análisis de Datos',
                ...skills
            ]))
        },
        {
            '@type': 'WebSite',
            '@id': `${SITE_URL}/#website`,
            url: `${SITE_URL}/`,
            name: 'Nahuel Maximiliano Bustos | Portfolio',
            inLanguage: 'es-AR',
            publisher: { '@id': `${SITE_URL}/#person` }
        },
        {
            '@type': 'ProfilePage',
            '@id': `${SITE_URL}/#profilepage`,
            url: `${SITE_URL}/`,
            name: 'Nahuel Maximiliano Bustos | Desarrollo Web, Diseño Gráfico y Análisis de Datos en Córdoba',
            isPartOf: { '@id': `${SITE_URL}/#website` },
            mainEntity: { '@id': `${SITE_URL}/#person` }
        }
    ];

    const projects = Array.isArray(snapshot?.projects) ? snapshot.projects : [];
    if (projects.length > 0) {
        graph.push({
            '@type': 'ItemList',
            '@id': `${SITE_URL}/#projects`,
            name: 'Proyectos de Nahuel Maximiliano Bustos',
            numberOfItems: projects.length,
            itemListElement: projects.map((project, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                item: {
                    '@type': 'CreativeWork',
                    name: project.title,
                    ...(project.description ? { description: project.description } : {}),
                    ...(project.live_url ? { url: project.live_url } : {}),
                    ...(project.image_url ? { image: project.image_url } : {}),
                    author: { '@id': `${SITE_URL}/#person` }
                }
            }))
        });
    }

    return { '@context': 'https://schema.org', '@graph': graph };
};

const buildNoscriptFallback = (snapshot) => {
    const hero = snapshot?.content?.hero?.data || {};
    const about = snapshot?.content?.about?.data || {};
    const contactInfo = snapshot?.content?.contact?.data?.contact_info || {};
    const projects = Array.isArray(snapshot?.projects) ? snapshot.projects : [];
    const paragraphs = Array.isArray(about.paragraphs) ? about.paragraphs : [];

    const projectsHtml = projects
        .map((p) => {
            const title = escapeHtml(p.title);
            const desc = p.description ? ` — ${escapeHtml(p.description)}` : '';
            const link = p.live_url
                ? ` (<a href="${escapeHtml(p.live_url)}" rel="noopener noreferrer">Ver proyecto</a>)`
                : '';
            return `<li><strong>${title}</strong>${desc}${link}</li>`;
        })
        .join('');

    return `<noscript><div style="max-width:900px;margin:2rem auto;padding:1.5rem;font-family:sans-serif;color:#f3f4f6;background:#0a0a0f"><h1>Nahuel Maximiliano Bustos</h1><p>${escapeHtml(hero.subtitle || 'Desarrollo web y de aplicaciones, diseño gráfico, soluciones digitales y análisis de datos desde Córdoba, Argentina.')}</p>${paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}${projectsHtml ? `<h2>Proyectos</h2><ul>${projectsHtml}</ul>` : ''}<h2>Contacto</h2><p>Ubicación: Córdoba, Argentina · Email: ${escapeHtml(contactInfo.email || 'programandoconnahu@gmail.com')}</p></div></noscript>`;
};

const applyPublicSeoHtml = (html, snapshot) => {
    let out = html;

    if (SITE_URL !== 'https://nahuel-m-bustos.onrender.com') {
        out = out.replaceAll('https://nahuel-m-bustos.onrender.com', SITE_URL);
    }

    if (process.env.GOOGLE_SITE_VERIFICATION) {
        out = out.replace(
            '</head>',
            `    <meta name="google-site-verification" content="${escapeHtml(process.env.GOOGLE_SITE_VERIFICATION)}" />\n  </head>`
        );
    }

    if (snapshot) {
        const dynamicJsonLd = safeJsonForScript(buildDynamicStructuredData(snapshot));
        out = out.replace(
            /<script id="structured-data-jsonld" type="application\/ld\+json">[\s\S]*?<\/script>/,
            `<script id="structured-data-jsonld" type="application/ld+json">${dynamicJsonLd}</script>`
        );

        const preloadScript = `<script>window.__INITIAL_PORTFOLIO__=${safeJsonForScript({
            content: snapshot.content,
            projects: snapshot.projects
        })};</script>`;
        out = out.replace('</head>', `    ${preloadScript}\n  </head>`);
        out = out.replace('<div id="root"></div>', `<div id="root"></div>\n    ${buildNoscriptFallback(snapshot)}`);
    }

    return out;
};

const applyAdminPwaHead = (html) =>
    html
        .replace(
            /<meta name="robots" content="[^"]*" \/>/,
            '<meta name="robots" content="noindex, nofollow" />'
        )
        .replace(/<link rel="canonical" href="[^"]*" \/>\r?\n?/, '')
        .replace(/<script id="structured-data-jsonld" type="application\/ld\+json">[\s\S]*?<\/script>\r?\n?/, '')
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
            /<title>[\s\S]*?<\/title>/,
            '<title>Panel de Administración | Nahuel M. Bustos</title>'
        );

const applyNotFoundHead = (html) =>
    html
        .replace(
            /<meta name="robots" content="[^"]*" \/>/,
            '<meta name="robots" content="noindex, nofollow" />'
        )
        .replace(/<link rel="canonical" href="[^"]*" \/>\r?\n?/, '')
        .replace(/<script id="structured-data-jsonld" type="application\/ld\+json">[\s\S]*?<\/script>\r?\n?/, '')
        .replace(
            /<title>[\s\S]*?<\/title>/,
            '<title>404 — Página no encontrada | Nahuel Maximiliano Bustos</title>'
        );

// Dynamic robots.txt & sitemap.xml
app.get('/robots.txt', (req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(
        [
            'User-agent: *',
            'Allow: /',
            'Disallow: /admin',
            'Disallow: /admin/',
            'Disallow: /login',
            'Disallow: /api/',
            '',
            `Sitemap: ${SITE_URL}/sitemap.xml`,
            ''
        ].join('\n')
    );
});

app.get('/sitemap.xml', async (req, res) => {
    let lastmod = new Date().toISOString().split('T')[0];
    try {
        const snapshot = await getPublicPortfolioSnapshot();
        if (snapshot?.lastModified) {
            const parsedDate = new Date(snapshot.lastModified);
            if (!Number.isNaN(parsedDate.getTime())) {
                lastmod = parsedDate.toISOString().split('T')[0];
            }
        }
    } catch (err) {
        console.error('Sitemap snapshot fallback:', err.message);
    }

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(
        `<?xml version="1.0" encoding="UTF-8"?>\n` +
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
        `  <url>\n` +
        `    <loc>${SITE_URL}/</loc>\n` +
        `    <lastmod>${lastmod}</lastmod>\n` +
        `    <changefreq>weekly</changefreq>\n` +
        `    <priority>1.0</priority>\n` +
        `  </url>\n` +
        `</urlset>\n`
    );
});

app.use(express.static(frontendPath, {
    index: false, // Let our route handler inject SEO / initial data / Admin PWA head cleanly
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('manifest.json') || filePath.endsWith('manifest-admin.json')) {
            res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-cache');
        } else if (filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-cache');
        } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        } else if (/\.(png|jpe?g|svg|webp|ico)$/i.test(filePath)) {
            res.setHeader('Cache-Control', 'public, max-age=604800');
        }
    }
}));

// SPA route handler: Public SEO + Preload for `/`, Admin PWA + noindex for `/admin*` & `/login`, real HTTP 404 for unknown routes
app.use(async (req, res) => {
    if (!fs.existsSync(frontendIndex)) {
        return res.status(404).json({ error: 'Frontend build not found' });
    }

    const html = fs.readFileSync(frontendIndex, 'utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.type('html');

    if (isAdminHtmlRoute(req.path)) {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
        return res.send(applyAdminPwaHead(html));
    }

    if (isPublicKnownRoute(req.path)) {
        let snapshot = null;
        try {
            snapshot = await getPublicPortfolioSnapshot();
        } catch (err) {
            console.error('Failed to preload public portfolio snapshot:', err.message);
        }
        return res.send(applyPublicSeoHtml(html, snapshot));
    }

    // Real HTTP 404 for unknown URLs (avoids Google Search Console Soft-404s)
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    return res.status(404).send(applyNotFoundHead(html));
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
