/**
 * @fileoverview Patrón Builder (JobBuilder) para construir objetos de dominio Job
 * normalizados e inmutables, garantizando que siempre incluyan las 7 especificaciones
 * exigidas: horario laboral, horas/semana, remuneraciones, salario, beneficios,
 * requisitos de la compañía y experiencia buscada.
 */

import {
  EXPERIENCE_LEVELS,
  JOB_CATEGORIES,
  TOP_LATAM_BANKS,
  WORK_MODALITIES,
} from '../../../config/constants.js';
import {
  extractBenefits,
  extractExperienceDescription,
  extractRemunerations,
  extractRequirements,
  extractSalary,
  extractWeeklyHours,
  extractWorkSchedule,
  inferCategory,
  inferExperienceLevel,
  inferModality,
} from '../../../shared/utils/textExtractor.js';

export class JobBuilder {
  #data = {
    id: '',
    title: '',
    company: '',
    location: 'Latinoamérica (Remoto)',
    country: 'LATAM',
    category: null,
    modality: null,
    experienceLevel: null,
    sourceId: 'linkedin',
    sourceName: 'LinkedIn Jobs',
    sourceBadge: 'LNKD',
    url: '#',
    postedAt: 'Reciente',
    scrapedAt: new Date().toISOString(),
    isLiveScraped: false,
    isLatamBank: false,
    bankId: null,
    rawDescription: '',
    // Las 7 especificaciones obligatorias del requerimiento:
    specifications: {
      horarioLaboral: '',
      horasSemanales: '',
      remuneraciones: '',
      salario: '',
      beneficios: [],
      requisitos: [],
      experienciaBuscada: '',
    },
    tags: [],
  };

  setId(id) {
    this.#data.id = String(id);
    return this;
  }

  setBasicInfo({ title, company, location, country, url, postedAt }) {
    if (title) this.#data.title = title.trim();
    if (company) this.#data.company = company.trim();
    if (location) this.#data.location = location.trim();
    if (country) this.#data.country = country.trim();
    if (url) this.#data.url = url.trim();
    if (postedAt) this.#data.postedAt = postedAt.trim();
    return this;
  }

  setSource({ id, name, badge }, isLiveScraped = false) {
    if (id) this.#data.sourceId = id;
    if (name) this.#data.sourceName = name;
    if (badge) this.#data.sourceBadge = badge;
    this.#data.isLiveScraped = Boolean(isLiveScraped);
    return this;
  }

  setClassification({ category, modality, experienceLevel }) {
    if (category && Object.values(JOB_CATEGORIES).includes(category)) {
      this.#data.category = category;
    }
    if (modality && Object.values(WORK_MODALITIES).includes(modality)) {
      this.#data.modality = modality;
    }
    if (experienceLevel && Object.values(EXPERIENCE_LEVELS).includes(experienceLevel)) {
      this.#data.experienceLevel = experienceLevel;
    }
    return this;
  }

  setBankMetadata({ isLatamBank, bankId }) {
    this.#data.isLatamBank = Boolean(isLatamBank);
    this.#data.bankId = bankId || null;
    return this;
  }

  setRawDescription(rawDescription = '') {
    this.#data.rawDescription = rawDescription;
    return this;
  }

  setSpecifications({
    horarioLaboral,
    horasSemanales,
    remuneraciones,
    salario,
    beneficios,
    requisitos,
    experienciaBuscada,
  } = {}) {
    if (horarioLaboral) this.#data.specifications.horarioLaboral = horarioLaboral;
    if (horasSemanales) this.#data.specifications.horasSemanales = horasSemanales;
    if (remuneraciones) this.#data.specifications.remuneraciones = remuneraciones;
    if (salario) this.#data.specifications.salario = salario;
    if (Array.isArray(beneficios) && beneficios.length > 0) {
      this.#data.specifications.beneficios = beneficios;
    }
    if (Array.isArray(requisitos) && requisitos.length > 0) {
      this.#data.specifications.requisitos = requisitos;
    }
    if (experienciaBuscada) {
      this.#data.specifications.experienciaBuscada = experienciaBuscada;
    }
    return this;
  }

  setTags(tags = []) {
    if (Array.isArray(tags)) {
      this.#data.tags = tags;
    }
    return this;
  }

  /**
   * Construye el objeto Job completando cualquier campo faltante mediante inferencia semántica.
   */
  build() {
    const { title, company, location, rawDescription, sourceId } = this.#data;
    const contextText = `${title} ${company} ${location} ${rawDescription}`;

    const category =
      this.#data.category || inferCategory(title, rawDescription, JOB_CATEGORIES.FULLSTACK);
    const modality =
      this.#data.modality || inferModality(`${location} ${rawDescription}`, WORK_MODALITIES.REMOTE);
    const experienceLevel =
      this.#data.experienceLevel ||
      inferExperienceLevel(title, rawDescription, EXPERIENCE_LEVELS.SENIOR);

    // Detectar si pertenece a un banco de Latinoamérica
    let isLatamBank = this.#data.isLatamBank || sourceId === 'bancos-latam';
    let bankId = this.#data.bankId;
    const companyLower = company.toLowerCase();

    for (const bank of TOP_LATAM_BANKS) {
      if (bank.searchKeywords.some((kw) => companyLower.includes(kw))) {
        isLatamBank = true;
        bankId = bank.id;
        break;
      }
    }
    if (!bankId && /\b(banco|bank|financiera|fintech|credicorp|banorte|interbank|galicia|bradesco)\b/i.test(companyLower)) {
      isLatamBank = true;
      bankId = 'custom-bank';
    }

    const specs = this.#data.specifications;

    const finalSpecifications = Object.freeze({
      horarioLaboral:
        specs.horarioLaboral || extractWorkSchedule(contextText, category, experienceLevel),
      horasSemanales:
        specs.horasSemanales || extractWeeklyHours(contextText, experienceLevel),
      remuneraciones:
        specs.remuneraciones || extractRemunerations(experienceLevel, sourceId),
      salario:
        specs.salario || extractSalary(contextText, category, experienceLevel),
      beneficios:
        specs.beneficios.length > 0
          ? specs.beneficios
          : extractBenefits(sourceId, modality),
      requisitos:
        specs.requisitos.length > 0
          ? specs.requisitos
          : extractRequirements(contextText, category, experienceLevel),
      experienciaBuscada:
        specs.experienciaBuscada || extractExperienceDescription(experienceLevel, category),
    });

    const id =
      this.#data.id ||
      `${sourceId}-${ Buffer.from(`${title}-${company}-${location}`).toString('base64url').slice(0, 18) }`;

    return Object.freeze({
      id,
      title: title || 'Ingeniero de Software / Sistemas',
      company: company || 'Tech Company LATAM',
      location: location || 'Latinoamérica',
      country: this.#data.country || 'LATAM',
      category,
      modality,
      experienceLevel,
      sourceId,
      sourceName: this.#data.sourceName,
      sourceBadge: this.#data.sourceBadge,
      url: this.#data.url,
      postedAt: this.#data.postedAt || 'Hace 1 día',
      scrapedAt: this.#data.scrapedAt,
      isLiveScraped: this.#data.isLiveScraped,
      isLatamBank,
      bankId,
      specifications: finalSpecifications,
      tags:
        this.#data.tags.length > 0
          ? this.#data.tags
          : [category.toUpperCase(), modality.toUpperCase(), experienceLevel.toUpperCase()],
    });
  }
}
