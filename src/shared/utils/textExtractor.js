/**
 * @fileoverview Utilidades de extracción semántica y normalización de texto (NLP heurístico)
 * para inferir y estructurar los 7 atributos obligatorios de cada vacante a partir de HTML/JSON crudo.
 */

import {
  EXPERIENCE_LEVELS,
  JOB_CATEGORIES,
  WORK_MODALITIES,
} from '../../config/constants.js';

/**
 * Clasifica la categoría técnica (backend, frontend, fullstack, ciberseguridad) a partir del título y texto.
 * @param {string} title
 * @param {string} [description='']
 * @param {string} [fallbackCategory=JOB_CATEGORIES.FULLSTACK]
 */
export function inferCategory(title = '', description = '', fallbackCategory = JOB_CATEGORIES.FULLSTACK) {
  const combined = `${title} ${description}`.toLowerCase();

  if (
    /\b(ciberseguridad|cybersecurity|security|pentest|soc\b|appsec|devsecops|infosec|ethical hack|red team|blue team|iso 27001|siem)\b/i.test(
      combined
    )
  ) {
    return JOB_CATEGORIES.CYBERSECURITY;
  }

  if (/\b(fullstack|full-stack|full stack)\b/i.test(combined)) {
    return JOB_CATEGORIES.FULLSTACK;
  }

  if (
    /\b(frontend|front-end|front end|react|angular|vue|next\.?js|ui engineer|web developer css)\b/i.test(
      title.toLowerCase()
    )
  ) {
    return JOB_CATEGORIES.FRONTEND;
  }

  if (
    /\b(backend|back-end|back end|node\.?js|java\b|spring|golang|\bgo\b|python|django|fastapi|\.net|c#|rust|microservices|api engineer)\b/i.test(
       combined
    )
  ) {
    return JOB_CATEGORIES.BACKEND;
  }

  if (/\b(frontend|react|vue|angular|css|tailwind)\b/i.test(combined)) {
    return JOB_CATEGORIES.FRONTEND;
  }

  return fallbackCategory;
}

/**
 * Clasifica la modalidad de empleo (presencial, hibrido, remoto).
 * @param {string} text
 * @param {string} [fallback=WORK_MODALITIES.REMOTE]
 */
export function inferModality(text = '', fallback = WORK_MODALITIES.REMOTE) {
  const lower = text.toLowerCase();
  if (/\b(h[ií]brido|hybrid|alternancia|2x3|3x2)\b/.test(lower)) {
    return WORK_MODALITIES.HYBRID;
  }
  if (/\b(remoto|remote|teletrabajo|100%\s*remoto|work from home|wfh|anywhere)\b/.test(lower)) {
    return WORK_MODALITIES.REMOTE;
  }
  if (/\b(presencial|on-?site|oficina|in-office)\b/.test(lower)) {
    return WORK_MODALITIES.ONSITE;
  }
  return fallback;
}

/**
 * Clasifica el nivel de experiencia (practicante, junior, senior).
 * @param {string} title
 * @param {string} [description='']
 * @param {string} [fallback=EXPERIENCE_LEVELS.SENIOR]
 */
export function inferExperienceLevel(title = '', description = '', fallback = EXPERIENCE_LEVELS.SENIOR) {
  const titleLower = title.toLowerCase();
  const fullLower = `${title} ${description}`.toLowerCase();

  if (
    /\b(practicante|pasante|intern|internship|trainee|aprendiz|becario|semillero|estudiante)\b/.test(
      fullLower
    )
  ) {
    return EXPERIENCE_LEVELS.INTERN;
  }

  if (/\b(junior|\bjr\.?\b|entry[\s-]level|associate|0-2 a[ñn]os|1 a[ñn]o)\b/.test(titleLower)) {
    return EXPERIENCE_LEVELS.JUNIOR;
  }

  if (
    /\b(senior|\bsr\.?\b|lead|staff|principal|architect|arquitecto|5\+\s*a[ñn]os|4\+\s*a[ñn]os|tech lead)\b/.test(
      fullLower
    )
  ) {
    return EXPERIENCE_LEVELS.SENIOR;
  }

  if (/\b(1-2 a[ñn]os|2 a[ñn]os|junior|rec[ií]en graduado)\b/.test(fullLower)) {
    return EXPERIENCE_LEVELS.JUNIOR;
  }

  return fallback;
}

/**
 * Extrae o infiere las horas de trabajo a la semana según el texto y el nivel de experiencia.
 */
export function extractWeeklyHours(text = '', experienceLevel = EXPERIENCE_LEVELS.SENIOR) {
  const match = text.match(/(\d{2})\s*(?:horas|hrs|h)\s*(?:por\s*semana|semanales|\/semana|\/sem|a la semana)/i);
  if (match) {
    return `${match[1]} horas / semana`;
  }
  if (experienceLevel === EXPERIENCE_LEVELS.INTERN) {
    return '30 horas / semana (Media jornada o convenio universitario)';
  }
  return '40 horas / semana';
}

/**
 * Extrae o infiere el horario laboral detallado.
 */
export function extractWorkSchedule(text = '', category = JOB_CATEGORIES.BACKEND, experienceLevel = EXPERIENCE_LEVELS.SENIOR) {
  const scheduleMatch = text.match(
    /(lunes a viernes[^.;,\n]{0,35}|horario flexible[^.;,\n]{0,35}|turnos rotativos[^.;,\n]{0,35})/i
  );
  if (scheduleMatch) {
    return scheduleMatch[1].trim();
  }
  if (experienceLevel === EXPERIENCE_LEVELS.INTERN) {
    return 'Lunes a Viernes, 08:00 - 14:00 (Flexible con horario de clases)';
  }
  if (category === JOB_CATEGORIES.CYBERSECURITY) {
    return 'Lunes a Viernes, 08:30 - 17:30 GMT-5 (Guardia pasiva rotativa remunerada)';
  }
  return 'Lunes a Viernes, 09:00 - 18:00 (Horario flexible por objetivos / Core hours 10:00-16:00)';
}

/**
 * Extrae o infiere el rango salarial según nivel, categoría y fuente.
 */
export function extractSalary(text = '', category = JOB_CATEGORIES.BACKEND, experienceLevel = EXPERIENCE_LEVELS.SENIOR) {
  const usdMatch = text.match(/\$\s?\d[\d.,]*\s*(?:-\s*\$\s?\d[\d.,]*)?\s*(?:USD|COP|MXN|PEN|CLP|ARS|EUR)/i);
  if (usdMatch) {
    return usdMatch[0].trim();
  }

  const salaryTable = {
    [EXPERIENCE_LEVELS.INTERN]: {
      [JOB_CATEGORIES.FRONTEND]: '$650 - $950 USD / mes (o equivalente local)',
      [JOB_CATEGORIES.BACKEND]: '$700 - $1,050 USD / mes (o equivalente local)',
      [JOB_CATEGORIES.FULLSTACK]: '$750 - $1,100 USD / mes (o equivalente local)',
      [JOB_CATEGORIES.CYBERSECURITY]: '$800 - $1,200 USD / mes (o equivalente local)',
    },
    [EXPERIENCE_LEVELS.JUNIOR]: {
      [JOB_CATEGORIES.FRONTEND]: '$1,500 - $2,300 USD / mes',
      [JOB_CATEGORIES.BACKEND]: '$1,700 - $2,600 USD / mes',
      [JOB_CATEGORIES.FULLSTACK]: '$1,800 - $2,800 USD / mes',
      [JOB_CATEGORIES.CYBERSECURITY]: '$1,900 - $2,950 USD / mes',
    },
    [EXPERIENCE_LEVELS.SENIOR]: {
      [JOB_CATEGORIES.FRONTEND]: '$4,200 - $6,000 USD / mes',
      [JOB_CATEGORIES.BACKEND]: '$4,800 - $7,200 USD / mes',
      [JOB_CATEGORIES.FULLSTACK]: '$4,600 - $6,900 USD / mes',
      [JOB_CATEGORIES.CYBERSECURITY]: '$5,200 - $7,800 USD / mes',
    },
  };

  return (
    salaryTable[experienceLevel]?.[category] ||
    '$3,500 - $5,500 USD / mes'
  );
}

/**
 * Extrae o infiere la estructura de remuneraciones (fijo, variable, bonos, equity).
 */
export function extractRemunerations(experienceLevel = EXPERIENCE_LEVELS.SENIOR, sourceId = 'linkedin') {
  if (experienceLevel === EXPERIENCE_LEVELS.INTERN) {
    return 'Auxilio/Estipendio mensual 100% + Auxilio de conectividad + Posibilidad de contratación indefinida al graduarse';
  }
  if (sourceId === 'amazon' || sourceId === 'google') {
    return 'Salario base mensual + Bono de firma (Sign-on Bonus) + Paquete de acciones RSU (Restricted Stock Units) + Bono anual por performance (15%-25%)';
  }
  if (sourceId === 'bancos-latam') {
    return '12 sueldos base + Prima extralegal semestral + Bono anual por resultados del banco (hasta 2.5 sueldos) + Tasas preferenciales de crédito';
  }
  if (experienceLevel === EXPERIENCE_LEVELS.JUNIOR) {
    return 'Salario base fijo mensual + Revisión salarial semestral por desempeño + Bono anual de cumplimiento (10%)';
  }
  return 'Salario fijo competitivo (USD o moneda local) + Bono anual por objetivos (15%) + Stock Options / Bono de retención';
}

/**
 * Extrae o genera la lista de requisitos que busca la compañía según texto y categoría.
 */
export function extractRequirements(text = '', category = JOB_CATEGORIES.BACKEND, experienceLevel = EXPERIENCE_LEVELS.SENIOR) {
  const detectedSkills = [];
  const skillMatchers = [
    { regex: /\bnode\.?js\b/i, label: 'Node.js / Express / NestJS' },
    { regex: /\btypescript\b/i, label: 'TypeScript tipado estricto' },
    { regex: /\breact\b/i, label: 'React.js / Next.js (SSR & CSR)' },
    { regex: /\bangular\b/i, label: 'Angular / RxJS' },
    { regex: /\bvue\b/i, label: 'Vue.js 3 / Pinia' },
    { regex: /\bpython\b/i, label: 'Python (FastAPI / Django)' },
    { regex: /\bjava\b/i, label: 'Java 17+ / Spring Boot' },
    { regex: /\bgo(lang)?\b/i, label: 'Go (Golang) concurrencia y microservicios' },
    { regex: /\baws\b/i, label: 'Amazon Web Services (AWS)' },
    { regex: /\bgcp|google cloud\b/i, label: 'Google Cloud Platform (GCP)' },
    { regex: /\bdocker|kubernetes|k8s\b/i, label: 'Contenedores Docker & Kubernetes' },
    { regex: /\bsql|postgres|mysql\b/i, label: 'Bases de datos relacionales (PostgreSQL / SQL)' },
    { regex: /\bmongodb|redis|nosql\b/i, label: 'NoSQL & Caché distribuido (Redis / MongoDB)' },
    { regex: /\bsiem|splunk|qradar|crowdstrike\b/i, label: 'Monitoreo SIEM (Splunk / QRadar / EDR)' },
    { regex: /\bowasp|pentest|burp|kali\b/i, label: 'OWASP Top 10, Pentesting & Análisis de vulnerabilidades' },
    { regex: /\biso 27001|nist|pci[\s-]?dss\b/i, label: 'Normativas ISO 27001, NIST y PCI-DSS bancario' },
  ];

  for (const item of skillMatchers) {
    if (item.regex.test(text)) {
      detectedSkills.push(item.label);
    }
  }

  const defaultsByCategory = {
    [JOB_CATEGORIES.BACKEND]: [
      'Diseño de APIs RESTful / GraphQL y arquitectura orientada a eventos',
      'Modelado y optimización de bases de datos SQL (PostgreSQL) y NoSQL (Redis)',
      'Aplicación de Clean Code, principios SOLID y patrones de diseño',
      'Pruebas unitarias, de integración y despliegues CI/CD en la nube',
    ],
    [JOB_CATEGORIES.FRONTEND]: [
      'Dominio de JavaScript moderno (ES2024+), TypeScript, HTML5 semántico y CSS3 avanzado',
      'Experiencia con arquitecturas de componentes (React / Next.js / Vue / Angular)',
      'Optimización de Core Web Vitals, accesibilidad (WCAG) y diseño responsivo',
      'Consumo eficiente de APIs REST/GraphQL y manejo de estado predecible',
    ],
    [JOB_CATEGORIES.FULLSTACK]: [
      'Desarrollo end-to-end en Frontend moderno (React/TypeScript) y Backend (Node.js/Python/Java)',
      'Diseño de esquemas de bases de datos relacionales y no relacionales',
      'Arquitectura modular por features, pruebas automatizadas y Docker',
      'Integración de pasarelas de pago, autenticación JWT/OAuth2 y despliegues Cloud',
    ],
    [JOB_CATEGORIES.CYBERSECURITY]: [
      'Seguridad en aplicaciones (AppSec), revisión de código seguro (SAST/DAST) y OWASP Top 10',
      'Gestión de incidentes (SOC/CSIRT), análisis de amenazas y hardening de infraestructura Cloud',
      'Conocimiento en normativas financieras PCI-DSS, ISO 27001 y marcos NIST',
      'Automatización de seguridad con Python/Bash y gestión de identidades (IAM / Zero Trust)',
    ],
  };

  const merged = [...new Set([...detectedSkills, ...(defaultsByCategory[category] || defaultsByCategory[JOB_CATEGORIES.FULLSTACK])])];
  if (experienceLevel === EXPERIENCE_LEVELS.INTERN) {
    return [
      'Estudiante activo de últimos semestres de Ingeniería de Sistemas, Software o Ciencias de la Computación',
      'Fundamentos sólidos en algoritmos, estructuras de datos, Git y programación orientada a objetos',
      ...merged.slice(0, 2),
    ];
  }
  return merged.slice(0, 5);
}

/**
 * Extrae o genera los beneficios a los empleados.
 */
export function extractBenefits(sourceId = 'linkedin', modality = WORK_MODALITIES.REMOTE) {
  const baseBenefits = [
    'Seguro médico privado y póliza odontológica al 100%',
    'Presupuesto anual para certificaciones, cursos y conferencias internacionales ($1,200 USD)',
    'Días libres remunerados adicionales (15 a 20 días hábiles de vacaciones + día de cumpleaños)',
  ];

  if (modality === WORK_MODALITIES.REMOTE || modality === WORK_MODALITIES.HYBRID) {
    baseBenefits.push('Bono mensual de conectividad / internet y estipendio para equipamiento de Home Office');
  } else {
    baseBenefits.push('Alimentación subvencionada en campus y transporte corporativo / parqueadero');
  }

  if (sourceId === 'bancos-latam') {
    baseBenefits.push('Tasas preferenciales en créditos de vivienda/vehículo y fondo de empleados con ahorro pareado');
  } else {
    baseBenefits.push('Equipo de alto rendimiento asignado (MacBook Pro / ThinkPad Linux) y membresía Wellness/Gym');
  }

  return baseBenefits;
}

/**
 * Genera la descripción detallada de la experiencia buscada.
 */
export function extractExperienceDescription(experienceLevel = EXPERIENCE_LEVELS.SENIOR, category = JOB_CATEGORIES.BACKEND) {
  const catLabel = {
    [JOB_CATEGORIES.BACKEND]: 'desarrollo Backend y sistemas distribuidos',
    [JOB_CATEGORIES.FRONTEND]: 'ingeniería Frontend e interfaces web de alto rendimiento',
    [JOB_CATEGORIES.FULLSTACK]: 'desarrollo Fullstack (Frontend + Backend + Cloud)',
    [JOB_CATEGORIES.CYBERSECURITY]: 'ciberseguridad ofensiva/defensiva y protección de activos críticos',
  }[category] || 'desarrollo de software';

  if (experienceLevel === EXPERIENCE_LEVELS.INTERN) {
    return `Practicante / Trainee (0 - 6 meses): Proyectos académicos o personales demostrables en ${catLabel}. No se exige experiencia laboral previa formal.`;
  }
  if (experienceLevel === EXPERIENCE_LEVELS.JUNIOR) {
    return `Junior (1 a 2 años): Experiencia práctica comprobable construyendo y manteniendo módulos en ${catLabel} bajo metodologías ágiles.`;
  }
  return `Senior (4 a 6+ años): Trayectoria sólida liderando el diseño técnico, escalabilidad y buenas prácticas en ${catLabel} para entornos de misión crítica.`;
}
