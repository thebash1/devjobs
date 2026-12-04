/**
 * @fileoverview Patrón Repository (JobRepository).
 * Abstrae el almacenamiento, deduplicación e indexación en memoria de las vacantes
 * (combinando las vacantes base verificadas con las extraídas en vivo por web-scraping).
 */

import { buildSeedJobs } from './data/seedJobs.js';

export class JobRepository {
  #jobsMap = new Map();

  constructor() {
    this.resetToSeed();
  }

  /**
   * Inicializa el repositorio con las vacantes semilla normalizadas.
   */
  resetToSeed() {
    this.#jobsMap.clear();
    const seeds = buildSeedJobs();
    for (const job of seeds) {
      this.#jobsMap.set(job.id, job);
    }
  }

  /**
   * Inserta o actualiza múltiples vacantes extraídas por web-scraping evitando duplicados.
   * Las vacantes recién extraídas se posicionan al inicio.
   * @param {Array<object>} scrapedJobs
   * @returns {number} Cantidad de vacantes nuevas o actualizadas
   */
  upsertMany(scrapedJobs = []) {
    if (!Array.isArray(scrapedJobs) || scrapedJobs.length === 0) return 0;

    const existingEntries = Array.from(this.#jobsMap.entries());
    const existingSignatures = new Set(
      existingEntries.map(([, j]) => `${j.title.toLowerCase()}::${j.company.toLowerCase()}`)
    );

    const newEntries = [];
    for (const job of scrapedJobs) {
      const signature = `${job.title.toLowerCase()}::${job.company.toLowerCase()}`;
      if (!existingSignatures.has(signature)) {
        existingSignatures.add(signature);
        newEntries.push([job.id, job]);
      }
    }

    if (newEntries.length > 0) {
      this.#jobsMap = new Map([...newEntries, ...existingEntries]);
    }

    return newEntries.length;
  }

  /**
   * Obtiene todas las vacantes almacenadas.
   */
  findAll() {
    return Array.from(this.#jobsMap.values());
  }

  /**
   * Busca una vacante por su ID.
   * @param {string} id
   */
  findById(id) {
    return this.#jobsMap.get(id) || null;
  }

  /**
   * Calcula métricas agregadas del inventario actual de vacantes.
   * @param {Array<object>} [subset]
   */
  getStats(subset = null) {
    const list = subset ?? this.findAll();
    const byCategory = { backend: 0, frontend: 0, fullstack: 0, ciberseguridad: 0 };
    const byModality = { presencial: 0, hibrido: 0, remoto: 0 };
    const byExperience = { practicante: 0, junior: 0, senior: 0 };
    let liveScrapedCount = 0;
    let latamBanksCount = 0;

    for (const job of list) {
      if (byCategory[job.category] !== undefined) byCategory[job.category] += 1;
      if (byModality[job.modality] !== undefined) byModality[job.modality] += 1;
      if (byExperience[job.experienceLevel] !== undefined) byExperience[job.experienceLevel] += 1;
      if (job.isLiveScraped) liveScrapedCount += 1;
      if (job.isLatamBank) latamBanksCount += 1;
    }

    return {
      total: list.length,
      totalInRepository: this.#jobsMap.size,
      liveScrapedCount,
      latamBanksCount,
      byCategory,
      byModality,
      byExperience,
    };
  }
}

export const sharedJobRepository = new JobRepository();
