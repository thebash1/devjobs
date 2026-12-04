/**
 * @fileoverview Cliente HTTP resiliente con rotación de User-Agent, cabeceras de navegador real,
 * reintentos con Exponential Backoff y protección anti-bloqueo mediante RateLimiter.
 */

import { ANTI_SCRAPING_CONFIG } from '../../config/constants.js';
import { logger } from '../utils/logger.js';
import { RateLimiter, sharedRateLimiter } from './RateLimiter.js';

export class HttpClient {
  #rateLimiter;
  #uaIndex = 0;

  /**
   * @param {RateLimiter} [rateLimiter=sharedRateLimiter]
   */
  constructor(rateLimiter = sharedRateLimiter) {
    this.#rateLimiter = rateLimiter;
  }

  /**
   * Rota el User-Agent en cada petición para reducir huella de scraping.
   */
  #getNextUserAgent() {
    const agents = ANTI_SCRAPING_CONFIG.USER_AGENTS;
    const ua = agents[this.#uaIndex % agents.length];
    this.#uaIndex += 1;
    return ua;
  }

  /**
   * Construye cabeceras realistas de navegador moderno.
   */
  #buildBrowserHeaders(customHeaders = {}) {
    return {
      'User-Agent': this.#getNextUserAgent(),
      Accept:
        'text/html,application/xhtml+xml,application/xml;q=0.9,application/json;q=0.8,*/*;q=0.7',
      'Accept-Language': 'es-419,es;q=0.9,en-US;q=0.8,en;q=0.7',
      'Cache-Control': 'no-cache',
      Pragma: 'no-cache',
      'Sec-Fetch-Dest': 'document',
      'Sec-Fetch-Mode': 'navigate',
      'Sec-Fetch-Site': 'none',
      'Upgrade-Insecure-Requests': '1',
      ...customHeaders,
    };
  }

  /**
   * Realiza una petición GET protegida por el RateLimiter con backoff exponencial ante bloqueos 429/503.
   *
   * @param {string} urlStr
   * @param {object} [options]
   * @param {number} [options.baseDelayMs]
   * @param {number} [options.jitterMs]
   * @param {object} [options.headers]
   * @param {'text'|'json'} [options.responseType='text']
   */
  async get(urlStr, options = {}) {
    const parsedUrl = new URL(urlStr);
    const domain = parsedUrl.hostname;
    const maxRetries = options.maxRetries ?? ANTI_SCRAPING_CONFIG.MAX_RETRIES;
    const responseType = options.responseType ?? 'text';

    let attempt = 0;

    while (attempt <= maxRetries) {
      try {
        const result = await this.#rateLimiter.schedule(
          domain,
          async () => {
            const controller = new AbortController();
            const timeoutId = setTimeout(
              () => controller.abort(),
              options.timeoutMs ?? ANTI_SCRAPING_CONFIG.REQUEST_TIMEOUT_MS
            );

            try {
              const response = await fetch(urlStr, {
                method: 'GET',
                headers: this.#buildBrowserHeaders(options.headers),
                signal: controller.signal,
              });

              if (response.status === 429 || response.status === 403 || response.status === 503) {
                this.#rateLimiter.recordBlockedDetection(domain, response.status);
                const err = new Error(`Anti-bot/RateLimit HTTP ${response.status} en ${domain}`);
                err.status = response.status;
                throw err;
              }

              if (!response.ok) {
                const err = new Error(`HTTP ${response.status} al consultar ${urlStr}`);
                err.status = response.status;
                throw err;
              }

              const data =
                responseType === 'json' ? await response.json() : await response.text();

              return {
                ok: true,
                status: response.status,
                data,
                domain,
              };
            } finally {
              clearTimeout(timeoutId);
            }
          },
          {
            baseDelayMs: options.baseDelayMs,
            jitterMs: options.jitterMs,
          }
        );

        return result;
      } catch (error) {
        attempt += 1;
        if (attempt > maxRetries) {
          logger.warn(
            'HttpClient',
            `Agotados reintentos (${maxRetries}) para ${domain}: ${error.message}`
          );
          throw error;
        }

        const backoffMs = Math.round(
          (options.baseDelayMs || ANTI_SCRAPING_CONFIG.DEFAULT_BASE_DELAY_MS) *
            Math.pow(ANTI_SCRAPING_CONFIG.BACKOFF_MULTIPLIER, attempt)
        );
        logger.throttle(
          'HttpClient',
          `Reintento #${attempt} para ${domain} tras enfriamiento exponencial de ${backoffMs}ms`,
          { domain, attempt, backoffMs }
        );
        await RateLimiter.sleep(backoffMs);
      }
    }
  }
}

export const sharedHttpClient = new HttpClient();
