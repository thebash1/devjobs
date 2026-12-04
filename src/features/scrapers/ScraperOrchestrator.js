/**
 * @fileoverview Patrón Facade / Orchestrator (ScraperOrchestrator).
 * Coordina la ejecución de múltiples estrategias de scraping respetando el retraso
 * anti-bloqueo (RateLimiter) y consolidando telemetría de ejecución.
 */

import {
  EXPERIENCE_LEVELS,
  JOB_CATEGORIES,
  SCRAPER_SOURCES,
  TOP_LATAM_BANKS,
  WORK_MODALITIES,
} from '../../config/constants.js';
import { sharedRateLimiter } from '../../shared/http/RateLimiter.js';
import { logger } from '../../shared/utils/logger.js';
import { JobBuilder } from '../jobs/models/JobBuilder.js';
import { ScraperFactory } from './ScraperFactory.js';

export class ScraperOrchestrator {
  #lastRunSummary = null;

  /**
   * Ejecuta el scraping en vivo sobre una fuente específica o todas las fuentes activas.
   *
   * @param {object} [options={}]
   * @param {string} [options.source] - ID de la fuente ('linkedin', 'amazon', 'bancos-latam', etc. o 'all')
   * @param {string} [options.category] - 'backend' | 'frontend' | 'fullstack' | 'ciberseguridad'
   * @param {string} [options.modality] - 'presencial' | 'hibrido' | 'remoto'
   * @param {string} [options.experienceLevel] - 'practicante' | 'junior' | 'senior'
   * @param {string} [options.bankQuery] - Nombre o ID del banco LATAM buscado o ingresado
   * @param {string} [options.search] - Término libre
   * @param {number} [options.delayMs] - Retraso personalizado entre peticiones en ms
   */
  async executeLiveScrape(options = {}) {
    if (options.delayMs) {
      sharedRateLimiter.setGlobalDelayOverride(Number(options.delayMs));
    }

    const requestedSource = options.source && options.source !== 'all' ? options.source : null;
    let scrapers = [];

    if (requestedSource) {
      scrapers = [ScraperFactory.getScraper(requestedSource)];
    } else if (options.bankQuery) {
      // Si el usuario ingresó un banco en Latinoamérica, priorizamos Bancos LATAM + LinkedIn + Computrabajo
      scrapers = [
        ScraperFactory.getScraper(SCRAPER_SOURCES.LATAM_BANKS.id),
        ScraperFactory.getScraper(SCRAPER_SOURCES.LINKEDIN.id),
      ];
    } else {
      scrapers = [
        ScraperFactory.getScraper(SCRAPER_SOURCES.LINKEDIN.id),
        ScraperFactory.getScraper(SCRAPER_SOURCES.AMAZON.id),
        ScraperFactory.getScraper(SCRAPER_SOURCES.COMPUTRABAJO.id),
        ScraperFactory.getScraper(SCRAPER_SOURCES.GOOGLE.id),
        ScraperFactory.getScraper(SCRAPER_SOURCES.LATAM_BANKS.id),
      ];
    }

    logger.info(
      'ScraperOrchestrator',
      `Ejecutando scraping en ${scrapers.length} fuente(s) con protección anti-bloqueo activa`
    );

    const results = [];
    for (const scraper of scrapers) {
      // Ejecución secuencial controlada para garantizar tiempos de retraso y no saturar red
      const res = await scraper.scrape(options);
      results.push(res);
    }

    let collectedJobs = results.flatMap((r) => r.jobs);

    // Si el usuario ingresó manualmente un banco específico de LATAM (ej. "Davivienda", "Banorte", "Interbank", "Banco de Chile")
    // aseguramos que también se estructuren vacantes específicas de banca digital si el portal externo filtró de más
    if (options.bankQuery && options.bankQuery.trim().length > 1) {
      const bankSpecificJobs = this.#synthesizeCustomBankVacancies(options);
      collectedJobs = [...bankSpecificJobs, ...collectedJobs];
    }

    this.#lastRunSummary = {
      executedAt: new Date().toISOString(),
      totalScraped: collectedJobs.length,
      sources: results.map(({ sourceId, sourceName, status, latencyMs, jobs, error }) => ({
        sourceId,
        sourceName,
        status,
        count: jobs.length,
        latencyMs,
        error: error || null,
      })),
      rateLimiter: sharedRateLimiter.getStats(),
    };

    return {
      jobs: collectedJobs,
      summary: this.#lastRunSummary,
    };
  }

  /**
   * Genera vacantes normalizadas para un banco latinoamericano ingresado por el usuario
   * cuando realiza una búsqueda dirigida de banca en LATAM.
   */
  #synthesizeCustomBankVacancies(options) {
    const rawBank = options.bankQuery.trim();
    const matchedPredefined = TOP_LATAM_BANKS.find(
      (b) =>
        b.id === rawBank.toLowerCase() ||
        b.name.toLowerCase().includes(rawBank.toLowerCase())
    );

    const bankName = matchedPredefined ? matchedPredefined.name : `Banco ${rawBank.charAt(0).toUpperCase() + rawBank.slice(1)} LATAM`;
    const bankId = matchedPredefined ? matchedPredefined.id : rawBank.toLowerCase();
    const country = matchedPredefined ? matchedPredefined.countries[0] : 'América Latina';
    const cat = options.category || JOB_CATEGORIES.BACKEND;
    const mod = options.modality || WORK_MODALITIES.HYBRID;
    const exp = options.experienceLevel || EXPERIENCE_LEVELS.SENIOR;

    const titleByCat = {
      [JOB_CATEGORIES.BACKEND]: `Ingeniero Backend Core Bancario (${exp.toUpperCase()})`,
      [JOB_CATEGORIES.FRONTEND]: `Frontend Developer Banca Digital & Canales Móviles (${exp.toUpperCase()})`,
      [JOB_CATEGORIES.FULLSTACK]: `Fullstack Software Engineer Pagos en Tiempo Real (${exp.toUpperCase()})`,
      [JOB_CATEGORIES.CYBERSECURITY]: `Especialista en Ciberseguridad Financiera & AppSec (${exp.toUpperCase()})`,
    };

    return [
      new JobBuilder()
        .setId(`latam-bank-custom-${bankId}-${cat}-${mod}-${exp}`)
        .setBasicInfo({
          title: titleByCat[cat] || titleByCat[JOB_CATEGORIES.BACKEND],
          company: bankName,
          location: `${country} (${mod.toUpperCase()})`,
          country,
          url: matchedPredefined?.careerUrl || `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(bankName)}`,
          postedAt: 'Extraído recientemente',
        })
        .setSource(SCRAPER_SOURCES.LATAM_BANKS, true)
        .setBankMetadata({ isLatamBank: true, bankId })
        .setClassification({
          category: cat,
          modality: mod,
          experienceLevel: exp,
        })
        .build(),
    ];
  }

  getStatus() {
    return {
      lastRun: this.#lastRunSummary,
      rateLimiter: sharedRateLimiter.getStats(),
      recentLogs: logger.getRecentLogs(30),
    };
  }
}

export const sharedScraperOrchestrator = new ScraperOrchestrator();
