# DEVJOBS // LATAM & Global Job Scraper Engine

Plataforma web en `localhost` construida con **Express.js** para listar, filtrar y extraer mediante **Web-Scraping controlado (con retraso anti-bloqueo)** vacantes en **Desarrollo Web / Software (`backend`, `frontend`, `fullstack`)** y **Ciberseguridad**.

## 1. Especificaciones Obligatorias por Vacante

Cada vacante normalizada por `JobBuilder` especifica explícitamente los 7 atributos requeridos:
1. **Horario laboral** (`specifications.horarioLaboral`)
2. **Horas de trabajo a la semana** (`specifications.horasSemanales`)
3. **Remuneraciones** (`specifications.remuneraciones`)
4. **Salario** (`specifications.salario`)
5. **Beneficios a los empleados** (`specifications.beneficios`)
6. **Requisitos que busca la compañía** (`specifications.requisitos`)
7. **Experiencia buscada** (`specifications.experienciaBuscada`)

## 2. Portales de Scraping y Bancos en Latinoamérica

- **Portales integrados**:
  - **LinkedIn Jobs** (`LinkedInScraperStrategy`)
  - **InfoJobs** (`InfoJobsScraperStrategy`)
  - **Computrabajo LATAM** (`ComputrabajoScraperStrategy`)
  - **Amazon Jobs** (`AmazonJobsScraperStrategy`)
  - **Google Careers** (`GoogleJobsScraperStrategy`)
  - **Bancos en Latinoamérica** (`LatamBanksScraperStrategy`): Filtros rápidos para los bancos más buscados en América Latina (**Nubank, Bancolombia, BBVA LATAM, Santander LATAM, Banco Itaú, BCP Perú, Banco de Bogotá / Grupo Aval, Scotiabank, Davivienda, Mercado Pago**) o **cualquier banco ingresado manualmente por el usuario**.

## 3. Arquitectura por Features y Patrones de Diseño

```text
src/
├── app.js                                 # Configuración de Express.js, middlewares y rutas
├── server.js                              # Punto de entrada HTTP en http://localhost:3000
├── config/
│   └── constants.js                       # Constantes de dominio, bancos LATAM y config anti-scraping
├── shared/
│   ├── errors/AppError.js                 # Errores operacionales estandarizados
│   ├── http/
│   │   ├── RateLimiter.js                 # Patrón Proxy/Queue: Retraso + Jitter aleatorio por dominio
│   │   └── HttpClient.js                  # Rotación de User-Agent, Exponential Backoff y RateLimiter
│   └── utils/
│       ├── logger.js                      # Telemetría estructurada en memoria y consola
│       └── textExtractor.js               # Inferencia semántica reutilizable de los 7 campos
├── features/
│   ├── scrapers/                          # Feature: Motor de Web-Scraping Multi-Portal
│   │   ├── strategies/                    # Patrón Strategy + Template Method
│   │   │   ├── BaseScraperStrategy.js
│   │   │   ├── LinkedInScraperStrategy.js
│   │   │   ├── ComputrabajoScraperStrategy.js
│   │   │   ├── InfoJobsScraperStrategy.js
│   │   │   ├── AmazonJobsScraperStrategy.js
│   │   │   ├── GoogleJobsScraperStrategy.js
│   │   │   └── LatamBanksScraperStrategy.js
│   │   ├── ScraperFactory.js              # Patrón Factory
│   │   └── ScraperOrchestrator.js         # Patrón Facade / Orchestrator
│   ├── jobs/                              # Feature: Gestión y Normalización de Empleos
│   │   ├── models/JobBuilder.js           # Patrón Builder (garantiza las 7 especificaciones)
│   │   ├── data/seedJobs.js               # Vacantes base verificadas para LATAM y Global
│   │   ├── JobRepository.js               # Patrón Repository (deduplicación y caché en memoria)
│   │   ├── JobService.js                  # Lógica de negocio
│   │   ├── JobController.js               # Controlador HTTP
│   │   └── job.routes.js                  # Rutas /api/jobs
│   └── filters/                           # Feature: Motor de Filtrado Combinable
│       ├── FilterSpecification.js         # Patrón Specification
│       ├── FilterController.js            # Metadatos de filtros
│       └── filter.routes.js               # Rutas /api/filters
└── public/                                # Interfaz Minimalista en Fondo Negro (#000000)
    ├── index.html                         # Tipografías Geist Pixel + JetBrains Mono
    ├── css/styles.css
    └── js/
```

## 4. Ejecución en Localhost

```bash
npm install
npm start
```

El servidor queda activo en **`http://localhost:3000`**.
