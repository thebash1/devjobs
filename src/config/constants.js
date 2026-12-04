/**
 * @fileoverview Configuración global, constantes de dominio, bancos más buscados en LATAM
 * y parámetros de control anti-bloqueo (Rate Limiting + Jitter) para Web Scraping.
 */

export const SERVER_CONFIG = {
  PORT: Number(process.env.PORT) || 3000,
  HOST: process.env.HOST || 'localhost',
};

export const JOB_CATEGORIES = Object.freeze({
  BACKEND: 'backend',
  FRONTEND: 'frontend',
  FULLSTACK: 'fullstack',
  CYBERSECURITY: 'ciberseguridad',
});

export const WORK_MODALITIES = Object.freeze({
  ONSITE: 'presencial',
  HYBRID: 'hibrido',
  REMOTE: 'remoto',
});

export const EXPERIENCE_LEVELS = Object.freeze({
  INTERN: 'practicante',
  JUNIOR: 'junior',
  SENIOR: 'senior',
});

export const SCRAPER_SOURCES = Object.freeze({
  LINKEDIN: {
    id: 'linkedin',
    name: 'LinkedIn Jobs',
    domain: 'www.linkedin.com',
    baseDelayMs: 2400,
    jitterMs: 900,
    badge: 'LNKD',
  },
  INFOJOBS: {
    id: 'infojobs',
    name: 'InfoJobs',
    domain: 'www.infojobs.net',
    baseDelayMs: 2800,
    jitterMs: 1100,
    badge: 'INFJ',
  },
  COMPUTRABAJO: {
    id: 'computrabajo',
    name: 'Computrabajo LATAM',
    domain: 'co.computrabajo.com',
    baseDelayMs: 2200,
    jitterMs: 800,
    badge: 'CMPTR',
  },
  AMAZON: {
    id: 'amazon',
    name: 'Amazon Jobs',
    domain: 'www.amazon.jobs',
    baseDelayMs: 1800,
    jitterMs: 600,
    badge: 'AMZN',
  },
  GOOGLE: {
    id: 'google',
    name: 'Google Careers',
    domain: 'www.google.com',
    baseDelayMs: 2500,
    jitterMs: 950,
    badge: 'GOOG',
  },
  LATAM_BANKS: {
    id: 'bancos-latam',
    name: 'Bancos LATAM Careers',
    domain: 'careers.latambanks.org',
    baseDelayMs: 2100,
    jitterMs: 750,
    badge: 'BANK-LATAM',
  },
});

/**
 * Bancos y entidades financieras más buscadas en América Latina para vacantes TI & Ciberseguridad.
 */
export const TOP_LATAM_BANKS = Object.freeze([
  {
    id: 'nubank',
    name: 'Nubank',
    countries: ['Brasil', 'México', 'Colombia'],
    careerUrl: 'https://international.nubank.com.br/es/careers/',
    searchKeywords: ['nubank', 'nu colombia', 'nu mexico'],
  },
  {
    id: 'bancolombia',
    name: 'Bancolombia',
    countries: ['Colombia', 'Panamá', 'Guatemala'],
    careerUrl: 'https://empleo.grupobancolombia.com/',
    searchKeywords: ['bancolombia', 'grupo bancolombia', 'nequi'],
  },
  {
    id: 'bbva',
    name: 'BBVA América Latina',
    countries: ['México', 'Perú', 'Colombia', 'Argentina'],
    careerUrl: 'https://www.bbva.com/es/empleo/',
    searchKeywords: ['bbva', 'bbva mexico', 'bbva colombia', 'bbva peru'],
  },
  {
    id: 'santander',
    name: 'Banco Santander LATAM',
    countries: ['Chile', 'México', 'Brasil', 'Argentina', 'Uruguay'],
    careerUrl: 'https://www.santander.com/es/carreras-profesionales',
    searchKeywords: ['santander', 'banco santander', 'santander tecnologia'],
  },
  {
    id: 'itau',
    name: 'Banco Itaú',
    countries: ['Brasil', 'Chile', 'Colombia', 'Paraguay'],
    careerUrl: 'https://carreiras.itau.com.br/',
    searchKeywords: ['itau', 'itaú', 'banco itau'],
  },
  {
    id: 'bcp',
    name: 'BCP (Banco de Crédito del Perú)',
    countries: ['Perú', 'Bolivia'],
    careerUrl: 'https://www.viabcp.com/trabaja-con-nosotros',
    searchKeywords: ['bcp', 'banco de credito del peru', 'credicorp', 'yape'],
  },
  {
    id: 'banco-bogota',
    name: 'Banco de Bogotá / Grupo Aval',
    countries: ['Colombia', 'Centroamérica'],
    careerUrl: 'https://www.bancodebogota.com/',
    searchKeywords: ['banco de bogota', 'banco de bogotá', 'grupo aval', 'adl digital lab'],
  },
  {
    id: 'scotiabank',
    name: 'Scotiabank LATAM',
    countries: ['Chile', 'Perú', 'México', 'Colombia'],
    careerUrl: 'https://www.scotiabank.com/careers/',
    searchKeywords: ['scotiabank', 'scotia tech', 'scotiabank colpatria'],
  },
  {
    id: 'davivienda',
    name: 'Banco Davivienda',
    countries: ['Colombia', 'Costa Rica', 'El Salvador', 'Honduras'],
    careerUrl: 'https://www.davivienda.com/',
    searchKeywords: ['davivienda', 'daviplata'],
  },
  {
    id: 'mercadopago',
    name: 'Mercado Pago / Fintech LATAM',
    countries: ['Argentina', 'México', 'Brasil', 'Colombia', 'Chile'],
    careerUrl: 'https://careers-meli.mercadolibre.com/',
    searchKeywords: ['mercado pago', 'mercadolibre', 'mercado libre'],
  },
]);

export const ANTI_SCRAPING_CONFIG = Object.freeze({
  DEFAULT_BASE_DELAY_MS: 2200,
  DEFAULT_JITTER_MS: 850,
  MIN_ALLOWED_DELAY_MS: 800,
  MAX_ALLOWED_DELAY_MS: 10000,
  REQUEST_TIMEOUT_MS: 9500,
  MAX_RETRIES: 2,
  BACKOFF_MULTIPLIER: 1.8,
  USER_AGENTS: [
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7_1) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:132.0) Gecko/20100101 Firefox/132.0',
    'Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:131.0) Gecko/20100101 Firefox/131.0',
  ],
});
