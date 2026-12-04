/**
 * @fileoverview Configuración principal de la aplicación Express.js.
 * Sirve los assets estáticos del frontend, las fuentes locales Geist Pixel,
 * y monta los routers modulares por feature (/api/jobs, /api/filters).
 */

import cors from 'cors';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import filterRoutes from './features/filters/filter.routes.js';
import jobRoutes from './features/jobs/job.routes.js';
import { logger } from './shared/utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Servir tipografía Geist Pixel directamente desde el paquete oficial instalado en node_modules
  const geistPixelFontsPath = path.resolve(
    __dirname,
    '../node_modules/geist/dist/fonts/geist-pixel'
  );
  app.use('/fonts/geist-pixel', express.static(geistPixelFontsPath));

  // Servir interfaz web minimalista en fondo negro
  const publicPath = path.resolve(__dirname, './public');
  app.use(express.static(publicPath));

  // Endpoints de API organizados por Feature
  app.use('/api/jobs', jobRoutes);
  app.use('/api/filters', filterRoutes);

  // Healthcheck de arquitectura
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'DEVJOBS // LATAM & GLOBAL SCRAPER ENGINE',
      architecture: 'Feature-Sliced + Strategy/Factory/Builder/Specification/RateLimiter',
      timestamp: new Date().toISOString(),
    });
  });

  // Fallback SPA hacia index.html
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api/')) {
      return next();
    }
    res.sendFile(path.join(publicPath, 'index.html'));
  });

  // Middleware global de manejo de errores
  app.use((err, _req, res, _next) => {
    const statusCode = err.statusCode || 500;
    logger.error('ExpressErrorHandler', err.message, { code: err.code, statusCode });
    res.status(statusCode).json({
      ok: false,
      error: {
        code: err.code || 'INTERNAL_SERVER_ERROR',
        message: err.message || 'Error interno en el servidor.',
      },
    });
  });

  return app;
}
