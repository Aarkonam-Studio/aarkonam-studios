import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Hardened Security Headers Generator
function getSecurityHeaders(isDev) {
  return {
    'Content-Security-Policy': [
      "default-src 'self'",
      // Vite dev server requires 'unsafe-inline' for HMR client preamble
      isDev
        ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
        : "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: https: blob:",
      "connect-src 'self' https://api.emailjs.com https://*.firebaseio.com https://*.googleapis.com ws: wss:",
      "object-src 'none'",
      "base-uri 'self'",
      "frame-ancestors 'none'"
    ].join('; '),
    'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'X-XSS-Protection': '1; mode=block'
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const isDev = mode === 'development';
  const headers = getSecurityHeaders(isDev);

  return {
    plugins: [react()],

    server: {
      host: true, // Listen on all local addresses so the user can easily reach it
      port: 5173,
      cors: {
        origin: [
          /^http:\/\/localhost:\d+$/,
          /^http:\/\/127\.0\.0\.1:\d+$/,
          'https://aarkonamstudios.com',
          'https://www.aarkonamstudios.com'
        ],
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
      },
      headers
    },

    preview: {
      host: true,
      port: 5173,
      cors: {
        origin: [
          'https://aarkonamstudios.com',
          'https://www.aarkonamstudios.com',
          /^http:\/\/localhost:\d+$/
        ],
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
      },
      headers: getSecurityHeaders(false)
    },

    build: {
      // Turn off debug source maps in production
      sourcemap: false,
      minify: true,
      chunkSizeWarningLimit: 600,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
              return 'vendor-react';
            }
            if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) {
              return 'vendor-firebase';
            }
          }
        }
      }
    }
  };
});
