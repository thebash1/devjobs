/**
 * @fileoverview Controlador para exponer los catálogos de filtros disponibles,
 * fuentes de scraping, bancos más buscados en Latinoamérica y configuración anti-bloqueo.
 */

import {
  ANTI_SCRAPING_CONFIG,
  EXPERIENCE_LEVELS,
  JOB_CATEGORIES,
  SCRAPER_SOURCES,
  TOP_LATAM_BANKS,
  WORK_MODALITIES,
} from '../../config/constants.js';
import { sharedRateLimiter } from '../../shared/http/RateLimiter.js';

export class FilterController {
  static getFilterMetadata(_req, res) {
    res.json({
      ok: true,
      data: {
        categories: [
          { id: JOB_CATEGORIES.BACKEND, label: 'Backend Development' },
          { id: JOB_CATEGORIES.FRONTEND, label: 'Frontend Development' },
          { id: JOB_CATEGORIES.FULLSTACK, label: 'Fullstack Development' },
          { id: JOB_CATEGORIES.CYBERSECURITY, label: 'Ciberseguridad / SecOps' },
        ],
        modalities: [
          { id: WORK_MODALITIES.ONSITE, label: 'Presencial' },
          { id: WORK_MODALITIES.HYBRID, label: 'Híbrido' },
          { id: WORK_MODALITIES.REMOTE, label: 'Remoto' },
        ],
        experienceLevels: [
          { id: EXPERIENCE_LEVELS.INTERN, label: 'Practicante / Trainee' },
          { id: EXPERIENCE_LEVELS.JUNIOR, label: 'Junior (1-2 años)' },
          { id: EXPERIENCE_LEVELS.SENIOR, label: 'Senior (4+ años)' },
        ],
        sources: Object.values(SCRAPER_SOURCES),
        topLatamBanks: TOP_LATAM_BANKS,
        antiScraping: {
          defaultBaseDelayMs: ANTI_SCRAPING_CONFIG.DEFAULT_BASE_DELAY_MS,
          defaultJitterMs: ANTI_SCRAPING_CONFIG.DEFAULT_JITTER_MS,
          minAllowedDelayMs: ANTI_SCRAPING_CONFIG.MIN_ALLOWED_DELAY_MS,
          maxAllowedDelayMs: ANTI_SCRAPING_CONFIG.MAX_ALLOWED_DELAY_MS,
          currentStats: sharedRateLimiter.getStats(),
        },
      },
    });
  }
}
