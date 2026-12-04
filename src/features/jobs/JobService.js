/**
 * @fileoverview Capa de Servicio de Empleos (JobService).
 * Coordina la aplicación de especificaciones de filtrado (FilterSpecification),
 * la ejecución de scraping bajo demanda (ScraperOrchestrator) y la consulta al repositorio.
 */

import { AppError } from '../../shared/errors/AppError.js';
import { FilterSpecification } from '../filters/FilterSpecification.js';
import { sharedScraperOrchestrator } from '../scrapers/ScraperOrchestrator.js';
import { sharedJobRepository } from './JobRepository.js';

export class JobService {
  #repository;
  #orchestrator;

  constructor(repository = sharedJobRepository, orchestrator = sharedScraperOrchestrator) {
    this.#repository = repository;
    this.#orchestrator = orchestrator;
  }

  /**
   * Lista y filtra vacantes según criterios enviados por el usuario.
   * @param {object} query
   */
  listJobs(query = {}) {
    const allJobs = this.#repository.findAll();
    const spec = new FilterSpecification(query);
    const filteredJobs = spec.apply(allJobs);

    return {
      jobs: filteredJobs,
      stats: this.#repository.getStats(filteredJobs),
      appliedFilters: spec.criteria,
      scraperStatus: this.#orchestrator.getStatus(),
    };
  }

  /**
   * Obtiene el detalle completo de una vacante por ID.
   * @param {string} jobId
   */
  getJobById(jobId) {
    const job = this.#repository.findById(jobId);
    if (!job) {
      throw new AppError(`No se encontró la vacante con ID "${jobId}".`, 404, 'JOB_NOT_FOUND');
    }
    return job;
  }

  /**
   * Dispara el motor de web-scraping en tiempo real con retraso anti-bloqueo (RateLimiter),
   * almacena las nuevas vacantes y devuelve los resultados filtrados.
   * @param {object} scrapeParams
   */
  async scrapeAndFilter(scrapeParams = {}) {
    const { jobs: scrapedJobs, summary } = await this.#orchestrator.executeLiveScrape(scrapeParams);
    const insertedCount = this.#repository.upsertMany(scrapedJobs);

    const allJobs = this.#repository.findAll();
    const spec = new FilterSpecification(scrapeParams);
    const filteredJobs = spec.apply(allJobs);

    return {
      insertedCount,
      scrapeSummary: summary,
      jobs: filteredJobs,
      stats: this.#repository.getStats(filteredJobs),
      scraperStatus: this.#orchestrator.getStatus(),
    };
  }

  getScraperTelemetry() {
    return this.#orchestrator.getStatus();
  }
}

export const sharedJobService = new JobService();
