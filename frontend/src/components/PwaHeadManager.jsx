import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const ADMIN_PWA_META = {
  manifest: '/manifest-admin.json',
  appleIcon: '/admin-apple-touch-icon.png',
  icon192: '/admin-icon-192.png',
  icon512: '/admin-icon-512.png',
  appleTitle: 'Admin',
  docTitle: 'Panel de Administración | Nahuel M. Bustos',
  robots: 'noindex, nofollow',
};

const PUBLIC_PWA_META = {
  manifest: '/manifest.json',
  appleIcon: '/apple-touch-icon.png',
  icon192: '/icon-192.png',
  icon512: '/icon-512.png',
  appleTitle: 'Nahuel Bustos',
  docTitle: 'Nahuel Maximiliano Bustos | Desarrollo Web, Diseño Gráfico y Análisis de Datos en Córdoba',
  robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
};

const NOT_FOUND_META = {
  ...PUBLIC_PWA_META,
  docTitle: '404 — Página no encontrada | Nahuel Maximiliano Bustos',
  robots: 'noindex, nofollow',
};

export default function PwaHeadManager() {
  const { pathname } = useLocation();

  useEffect(() => {
    const isAdminRoute =
      pathname === '/admin' ||
      pathname.startsWith('/admin/') ||
      pathname === '/login';
    const isPublicHome = pathname === '/' || pathname === '/index.html';

    const meta = isAdminRoute
      ? ADMIN_PWA_META
      : isPublicHome
        ? PUBLIC_PWA_META
        : NOT_FOUND_META;

    const manifestLink = document.querySelector('link[rel="manifest"]');
    if (manifestLink && manifestLink.getAttribute('href') !== meta.manifest) {
      manifestLink.setAttribute('href', meta.manifest);
    }

    const appleIconLink = document.querySelector('link[rel="apple-touch-icon"]');
    if (appleIconLink && appleIconLink.getAttribute('href') !== meta.appleIcon) {
      appleIconLink.setAttribute('href', meta.appleIcon);
    }

    const icon192Link = document.querySelector('link[rel="icon"][sizes="192x192"]');
    if (icon192Link && icon192Link.getAttribute('href') !== meta.icon192) {
      icon192Link.setAttribute('href', meta.icon192);
    }

    const icon512Link = document.querySelector('link[rel="icon"][sizes="512x512"]');
    if (icon512Link && icon512Link.getAttribute('href') !== meta.icon512) {
      icon512Link.setAttribute('href', meta.icon512);
    }

    const appleTitleMeta = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (appleTitleMeta && appleTitleMeta.getAttribute('content') !== meta.appleTitle) {
      appleTitleMeta.setAttribute('content', meta.appleTitle);
    }

    const robotsMeta = document.querySelector('meta[name="robots"]');
    if (robotsMeta && robotsMeta.getAttribute('content') !== meta.robots) {
      robotsMeta.setAttribute('content', meta.robots);
    }

    if (document.title !== meta.docTitle) {
      document.title = meta.docTitle;
    }
  }, [pathname]);

  return null;
}
