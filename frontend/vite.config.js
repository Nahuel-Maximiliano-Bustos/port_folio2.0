import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const adminPwaHtmlPlugin = () => ({
  name: 'admin-pwa-html-head',
  transformIndexHtml: {
    order: 'post',
    handler(html, ctx) {
      const reqUrl = ctx?.originalUrl || ctx?.path || ''
      const pathname = reqUrl.split('?')[0]
      const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/') || pathname === '/login'
      if (!isAdminRoute) return html

      return html
        .replace(
          /<meta name="robots" content="[^"]*" \/>/,
          '<meta name="robots" content="noindex, nofollow" />'
        )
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
        )
    }
  }
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), adminPwaHtmlPlugin()],
  server: {
    proxy: {
      '/api': 'http://localhost:3001',
      '/socket.io': {
        target: 'http://localhost:3001',
        ws: true
      }
    }
  }
})
