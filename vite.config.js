import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import dotenv from 'dotenv';
import validateSecretHandler from './api/validate-secret.js';
import requestOtpHandler from './api/request-otp.js';
import verifyOtpHandler from './api/verify-otp.js';
import studyMaterialHandler from './api/study-material.js';
import aiAssistantHandler from './api/ai-assistant.js';
import careerHandler from './api/career.js';
import eventsHandler from './api/events.js';

dotenv.config();

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function attachApiMiddleware(middlewares) {
  middlewares.use(async (req, res, next) => {
    const pathname = (req.url || '').split('?')[0];
    if (!pathname.startsWith('/api/')) return next();

    const wrappedRes = {
      status(code) {
        res.statusCode = code;
        return this;
      },
      json(payload) {
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(payload));
        return this;
      },
    };

    try {
      if (pathname === '/api/health' && req.method === 'GET') {
        return wrappedRes.status(200).json({ status: 'ok' });
      }

      if (req.method === 'POST') {
        req.body = await readJsonBody(req);
      }

      if (pathname === '/api/validate-secret') {
        return await validateSecretHandler(req, wrappedRes);
      }
      if (pathname === '/api/request-otp') {
        return await requestOtpHandler(req, wrappedRes);
      }
      if (pathname === '/api/verify-otp') {
        return await verifyOtpHandler(req, wrappedRes);
      }
      if (pathname === '/api/study-material') {
        return await studyMaterialHandler(req, wrappedRes);
      }
      if (pathname === '/api/ai-assistant') {
        return await aiAssistantHandler(req, wrappedRes);
      }
      if (pathname === '/api/career') {
        return await careerHandler(req, wrappedRes);
      }
      if (pathname === '/api/events') {
        return await eventsHandler(req, wrappedRes);
      }

      return next();
    } catch (err) {
      console.error('[Vite API Middleware] Error:', err);
      return wrappedRes.status(500).json({ error: 'Internal server error.' });
    }
  });
}

function apiServerPlugin() {
  return {
    name: 'gitamw-api-middleware',
    configureServer(server) {
      attachApiMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachApiMiddleware(server.middlewares);
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), apiServerPlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/@firebase/auth') || id.includes('node_modules/firebase/auth')) return 'firebase-auth';
          if (id.includes('node_modules/@firebase/firestore') || id.includes('node_modules/firebase/firestore')) return 'firebase-firestore';
          if (id.includes('node_modules/@firebase/analytics') || id.includes('node_modules/firebase/analytics')) return 'firebase-analytics';
          if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) return 'firebase-core';
          if (id.includes('node_modules/recharts')) return 'charts';
          if (id.includes('node_modules/xlsx')) return 'spreadsheet';
          if (id.includes('node_modules/pdfjs-dist')) return 'pdf';
          if (id.includes('node_modules/tesseract.js')) return 'ocr';
          if (id.includes('node_modules/react-markdown')) return 'markdown';
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom') || id.includes('node_modules/react-router')) return 'react-vendor';
        },
      },
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5000,
    strictPort: true,
    proxy: {
      '/api': 'http://localhost:5001',
    },
  },
});
