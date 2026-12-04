/**
 * @fileoverview Patrón Proxy/Queue para control de tasa de peticiones (Rate Limiting + Jitter)
 * con el objetivo de evadir sistemas de detección anti-scraping (WAF, Cloudflare, Rate Limiters).
 */

import { ANTI_SCRAPING_CONFIG } from '../../config/constants.js';
import { logger } from '../utils/logger.js';

export class RateLimiter {
  #domainChains = new Map();
  #lastRequestAt = new Map();
  #globalDelayOverrideMs = null;
  #stats = {
    totalRequests: 0,
    totalThrottledEvents: 0,
    totalWaitTimeMs: 0,
    blockedDetections: 0,
  };

  /**
   * Permite ajustar dinámicamente el tiempo base de retraso entre peticiones.
   * @param {number|null} delayMs
   */
  setGlobalDelayOverride(delayMs) {
    if (delayMs === null || delayMs === undefined || Number.isNaN(Number(delayMs))) {
      this.#globalDelayOverrideMs = null;
      return;
    }
    const clamped = Math.max(
      ANTI_SCRAPING_CONFIG.MIN_ALLOWED_DELAY_MS,
      Math.min(ANTI_SCRAPING_CONFIG.MAX_ALLOWED_DELAY_MS, Number(delayMs))
    );
    this.#globalDelayOverrideMs = clamped;
    logger.info('RateLimiter', `Retraso base global actualizado a ${clamped}ms`);
  }

  getGlobalDelayOverride() {
    return this.#globalDelayOverrideMs;
  }

  /**
   * Calcula el retraso efectivo sumando el baseDelay + un Jitter pseudoaleatorio humano.
   * @param {number} baseDelayMs
   * @param {number} jitterMs
   */
  calculateHumanDelay(
    baseDelayMs = ANTI_SCRAPING_CONFIG.DEFAULT_BASE_DELAY_MS,
    jitterMs = ANTI_SCRAPING_CONFIG.DEFAULT_JITTER_MS
  ) {
    const effectiveBase = this.#globalDelayOverrideMs ?? baseDelayMs;
    const randomJitter = Math.floor(Math.random() * jitterMs);
    return {
      baseDelayMs: effectiveBase,
      jitterMs: randomJitter,
      totalDelayMs: effectiveBase + randomJitter,
    };
  }

  /**
   * Encola la ejecución de una tarea HTTP garantizando que se respete el tiempo de enfriamiento
   * por dominio antes de enviar la siguiente petición.
   *
   * @template T
   * @param {string} domain - Dominio destino (ej. www.linkedin.com)
   * @param {() => Promise<T>} taskFn - Función asíncrona que realiza la petición
   * @param {object} [options]
   * @param {number} [options.baseDelayMs]
   * @param {number} [options.jitterMs]
   * @returns {Promise<T>}
   */
  async schedule(domain, taskFn, options = {}) {
    const previousChain = this.#domainChains.get(domain) || Promise.resolve();

    const nextChain = previousChain.then(async () => {
      const now = Date.now();
      const lastTime = this.#lastRequestAt.get(domain) || 0;
      const { baseDelayMs, jitterMs, totalDelayMs } = this.calculateHumanDelay(
        options.baseDelayMs,
        options.jitterMs
      );

      const elapsed = now - lastTime;
      // Si es la primera petición o ya pasó menos tiempo que el delay configurado, aplicamos espera anti-bloqueo
      const waitMs = lastTime === 0 ? Math.min(totalDelayMs, 650 + jitterMs) : Math.max(250, totalDelayMs - elapsed);

      if (waitMs > 0) {
        this.#stats.totalThrottledEvents += 1;
        this.#stats.totalWaitTimeMs += waitMs;
        logger.throttle(
          'RateLimiter',
          `Aplicando retraso anti-scraping de ${waitMs}ms antes de consultar ${domain}`,
          { domain, baseDelayMs, jitterMs, waitMs }
        );
        await RateLimiter.sleep(waitMs);
      }

      this.#lastRequestAt.set(domain, Date.now());
      this.#stats.totalRequests += 1;
      return taskFn();
    });

    // Evitar que un fallo rompa la cola futura del dominio
    this.#domainChains.set(
      domain,
      nextChain.catch(() => {})
    );

    return nextChain;
  }

  recordBlockedDetection(domain, statusCode) {
    this.#stats.blockedDetections += 1;
    logger.warn('RateLimiter', `Posible detección anti-bot en ${domain} (HTTP ${statusCode}). Incrementando enfriamiento.`, {
      domain,
      statusCode,
    });
  }

  getStats() {
    return {
      ...this.#stats,
      configuredBaseDelayMs:
        this.#globalDelayOverrideMs ?? ANTI_SCRAPING_CONFIG.DEFAULT_BASE_DELAY_MS,
      defaultJitterMs: ANTI_SCRAPING_CONFIG.DEFAULT_JITTER_MS,
    };
  }

  static sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export const sharedRateLimiter = new RateLimiter();
