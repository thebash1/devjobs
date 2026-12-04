/**
 * @fileoverview Patrón Strategy + Template Method (BaseScraperStrategy).
 * Define el contrato común para todos los motores de web-scraping y centraliza
 * la invocación protegida por RateLimiter (retraso + jitter anti-bloqueo).
 */

import { JOB_CATEGORIES } from '../../../config/constants.js';
import { sharedHttpClient } from '../../../shared/http/HttpClient.js';
import { logger } from '../../../shared/utils/logger.js';

export class BaseScraperStrategy {
  /**
   * @param {object} sourceConfig - Configuración del portal en SCRAPER_SOURCES
   * @param {import('../../../shared/http/HttpClient.js').HttpClient} [httpClient=sharedHttpClient]
   */
  constructor(sourceConfig, httpClient = sharedHttpClient) {
    if (new.target === BaseScraperStrategy) {
      throw new Error('BaseScraperStrategy es una clase abstracta y no puede instanciarse directamente.');
    }
    this.sourceConfig = sourceConfig;
    this.httpClient = httpClient;
  }

  get id() {
    return this.sourceConfig.id;
  }

  get name() {
    return this.sourceConfig.name;
  }

  /**
   * Traduce la categoría interna a términos de búsqueda óptimos para los portales.
   * @param {string} [category]
   * @param {string} [customQuery]
   */
  buildSearchKeyword(category, customQuery = '') {
    const map = {
      [JOB_CATEGORIES.BACKEND]: 'backend developer node java python',
      [JOB_CATEGORIES.FRONTEND]: 'frontend developer react angular typescript',
      [JOB_CATEGORIES.FULLSTACK]: 'fullstack developer software engineer',
      [JOB_CATEGORIES.CYBERSECURITY]: 'cybersecurity ciberseguridad pentester soc appsec',
    };
    const catTerm = map[category] || 'software developer engineer';
    return customQuery ? `${customQuery} ${catTerm}`.trim() : catTerm;
  }

  /**
   * Template Method que ejecuta el flujo de scraping con retraso anti-bloqueo y manejo de errores.
   * @param {object} [params={}]
   * @param {string} [params.category]
   * @param {string} [params.modality]
   * @param {string} [params.experienceLevel]
   * @param {string} [params.bankQuery]
   * @param {string} [params.search]
   * @param {number} [params.delayMs]
   * @returns {Promise<{ sourceId: string, jobs: Array<object>, status: string, latencyMs: number, error?: string }>}
   */
  async scrape(params = {}) {
    const startTime = Date.now();
    try {
      const targetUrl = this.buildTargetUrl(params);
      logger.info(this.name, `Iniciando web-scraping controlado hacia ${targetUrl}`);

      const response = await this.httpClient.get(targetUrl, {
        baseDelayMs: params.delayMs || this.sourceConfig.baseDelayMs,
        jitterMs: this.sourceConfig.jitterMs,
        responseType: this.getResponseType(),
      });

      const jobs = await this.parseResponse(response.data, params);
      const latencyMs = Date.now() - startTime;

      logger.info(
        this.name,
        `Scraping completado exitosamente: ${jobs.length} vacantes extraídas (${latencyMs}ms)`
      );

      return {
        sourceId: this.id,
        sourceName: this.name,
        jobs,
        status: 'ok',
        latencyMs,
      };
    } catch (error) {
      const latencyMs = Date.now() - startTime;
      logger.warn(
        this.name,
        `Aviso en scraping directo (${error.message}). Usando caché resiliente para ${this.name}.`
      );
      return {
        sourceId: this.id,
        sourceName: this.name,
        jobs: [],
        status: 'throttled_or_fallback',
        latencyMs,
        error: error.message,
      };
    }
  }

  /**
   * @returns {'text'|'json'}
   */
  getResponseType() {
    return 'text';
  }

  /**
   * Debe ser implementado por cada subclase concreta.
   * @param {object} _params
   * @returns {string}
   */
  buildTargetUrl(_params) {
    throw new Error('El método buildTargetUrl() debe ser implementado por la estrategia concreta.');
  }

  /**
   * Debe ser implementado por cada subclase concreta.
   * @param {string|object} _rawData
   * @param {object} _params
   * @returns {Promise<Array<object>>}
   */
  async parseResponse(_rawData, _params) {
    throw new Error('El método parseResponse() debe ser implementado por la estrategia concreta.');
  }
}
