/**
 * @fileoverview Patrón Factory (ScraperFactory) para instanciar y gestionar
 * las estrategias de web-scraping según el portal solicitado.
 */

import { SCRAPER_SOURCES } from '../../config/constants.js';
import { AppError } from '../../shared/errors/AppError.js';
import { AmazonJobsScraperStrategy } from './strategies/AmazonJobsScraperStrategy.js';
import { ComputrabajoScraperStrategy } from './strategies/ComputrabajoScraperStrategy.js';
import { GoogleJobsScraperStrategy } from './strategies/GoogleJobsScraperStrategy.js';
import { InfoJobsScraperStrategy } from './strategies/InfoJobsScraperStrategy.js';
import { LatamBanksScraperStrategy } from './strategies/LatamBanksScraperStrategy.js';
import { LinkedInScraperStrategy } from './strategies/LinkedInScraperStrategy.js';

export class ScraperFactory {
  static #instances = new Map();

  static #registry = new Map([
    [SCRAPER_SOURCES.LINKEDIN.id, LinkedInScraperStrategy],
    [SCRAPER_SOURCES.INFOJOBS.id, InfoJobsScraperStrategy],
    [SCRAPER_SOURCES.COMPUTRABAJO.id, ComputrabajoScraperStrategy],
    [SCRAPER_SOURCES.AMAZON.id, AmazonJobsScraperStrategy],
    [SCRAPER_SOURCES.GOOGLE.id, GoogleJobsScraperStrategy],
    [SCRAPER_SOURCES.LATAM_BANKS.id, LatamBanksScraperStrategy],
  ]);

  /**
   * Obtiene la instancia singleton de una estrategia de scraping por su ID.
   * @param {string} sourceId
   * @returns {import('./strategies/BaseScraperStrategy.js').BaseScraperStrategy}
   */
  static getScraper(sourceId) {
    const normalizedId = String(sourceId || '').toLowerCase();
    if (!this.#registry.has(normalizedId)) {
      throw new AppError(
        `Fuente de scraping no soportada: "${sourceId}".`,
        400,
        'INVALID_SCRAPER_SOURCE'
      );
    }

    if (!this.#instances.has(normalizedId)) {
      const StrategyClass = this.#registry.get(normalizedId);
      this.#instances.set(normalizedId, new StrategyClass());
    }

    return this.#instances.get(normalizedId);
  }

  /**
   * Devuelve todas las estrategias registradas.
   */
  static getAllScrapers() {
    return Array.from(this.#registry.keys()).map((id) => this.getScraper(id));
  }

  /**
   * Lista los IDs de fuentes disponibles.
   */
  static getSupportedSourceIds() {
    return Array.from(this.#registry.keys());
  }
}
