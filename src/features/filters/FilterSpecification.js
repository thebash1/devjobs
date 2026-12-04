/**
 * @fileoverview Patrón Specification (FilterSpecification) para componer reglas de filtrado
 * desacopladas, reutilizables y declarativas sobre la colección de empleos.
 */

import { TOP_LATAM_BANKS } from '../../config/constants.js';

export class FilterSpecification {
  /**
   * @param {object} criteria
   * @param {string} [criteria.category] - 'backend' | 'frontend' | 'fullstack' | 'ciberseguridad'
   * @param {string} [criteria.modality] - 'presencial' | 'hibrido' | 'remoto'
   * @param {string} [criteria.experienceLevel] - 'practicante' | 'junior' | 'senior'
   * @param {string} [criteria.source] - 'linkedin' | 'infojobs' | 'computrabajo' | 'amazon' | 'google' | 'bancos-latam'
   * @param {string} [criteria.bankQuery] - ID del banco LATAM o nombre ingresado por el usuario
   * @param {string} [criteria.search] - Texto libre (tecnología, cargo, ciudad, beneficio)
   */
  constructor(criteria = {}) {
    this.criteria = {
      category: this.#normalize(criteria.category),
      modality: this.#normalize(criteria.modality),
      experienceLevel: this.#normalize(criteria.experienceLevel),
      source: this.#normalize(criteria.source),
      bankQuery: this.#normalize(criteria.bankQuery),
      search: this.#normalize(criteria.search),
    };
  }

  #normalize(val) {
    if (!val || val === 'all' || val === 'todos') return '';
    return String(val).trim().toLowerCase();
  }

  /**
   * Evalúa si una vacante cumple simultáneamente con todas las especificaciones activas.
   * @param {object} job
   * @returns {boolean}
   */
  isSatisfiedBy(job) {
    const { category, modality, experienceLevel, source, bankQuery, search } = this.criteria;

    if (category && job.category.toLowerCase() !== category) {
      return false;
    }

    if (modality && job.modality.toLowerCase() !== modality) {
      return false;
    }

    if (experienceLevel && job.experienceLevel.toLowerCase() !== experienceLevel) {
      return false;
    }

    if (source) {
      if (source === 'bancos-latam') {
        if (!job.isLatamBank && job.sourceId !== 'bancos-latam') return false;
      } else if (job.sourceId.toLowerCase() !== source) {
        return false;
      }
    }

    if (bankQuery) {
      const bankDefinition = TOP_LATAM_BANKS.find(
        (b) => b.id === bankQuery || b.name.toLowerCase().includes(bankQuery)
      );
      const targetTerms = bankDefinition
        ? [bankDefinition.id, bankDefinition.name.toLowerCase(), ...bankDefinition.searchKeywords]
        : [bankQuery];

      const hayStack = `${job.company} ${job.bankId || ''} ${job.title} ${job.location}`.toLowerCase();
      const matchesBank = targetTerms.some((term) => hayStack.includes(term));
      if (!matchesBank) return false;
    }

    if (search) {
      const searchableContent = [
        job.title,
        job.company,
        job.location,
        job.country,
        job.category,
        job.modality,
        job.experienceLevel,
        job.specifications?.salario,
        job.specifications?.horarioLaboral,
        ...(job.specifications?.requisitos || []),
        ...(job.specifications?.beneficios || []),
        ...(job.tags || []),
      ]
        .join(' ')
        .toLowerCase();

      const tokens = search.split(/\s+/).filter(Boolean);
      const matchesAllTokens = tokens.every((token) => searchableContent.includes(token));
      if (!matchesAllTokens) return false;
    }

    return true;
  }

  /**
   * Filtra una lista de empleos aplicando esta especificación.
   * @param {Array<object>} jobs
   */
  apply(jobs = []) {
    return jobs.filter((job) => this.isSatisfiedBy(job));
  }
}
