/**
 * @fileoverview Componente reutilizable para renderizar una tarjeta de vacante (JobCard)
 * mostrando explícitamente las 7 especificaciones obligatorias del sistema.
 */

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderJobCard(job) {
  const specs = job.specifications || {};
  const requisitosList = (specs.requisitos || [])
    .slice(0, 3)
    .map((req) => `<li>${escapeHtml(req)}</li>`)
    .join('');

  const beneficiosList = (specs.beneficios || [])
    .slice(0, 3)
    .map((ben) => `<li>${escapeHtml(ben)}</li>`)
    .join('');

  const bankBadge = job.isLatamBank
    ? `<span class="badge badge--bank">BANCA LATAM</span>`
    : '';

  const liveBadge = job.isLiveScraped
    ? `<span class="badge badge--live">LIVE SCRAPED</span>`
    : '';

  return `
    <article class="job-card" data-job-id="${escapeHtml(job.id)}">
      <div class="job-card__top">
        <div class="job-card__badges">
          <span class="badge badge--source">${escapeHtml(job.sourceName)}</span>
          <span class="badge badge--category-${escapeHtml(job.category)}">${escapeHtml(job.category)}</span>
          <span class="badge">${escapeHtml(job.modality)}</span>
          <span class="badge">${escapeHtml(job.experienceLevel)}</span>
          ${bankBadge}
          ${liveBadge}
        </div>
        <span class="mono-muted">${escapeHtml(job.postedAt)}</span>
      </div>

      <div>
        <h2 class="job-card__title">${escapeHtml(job.title)}</h2>
        <div class="job-card__company-row">
          <span class="job-card__company">${escapeHtml(job.company)}</span>
          <span>//</span>
          <span>📍 ${escapeHtml(job.location)}</span>
        </div>
      </div>

      <!-- Matriz de 7 Especificaciones Obligatorias -->
      <div class="specs-matrix">
        <div class="spec-cell">
          <span class="spec-cell__label">01 // SALARIO ESTIMADO</span>
          <span class="spec-cell__value spec-cell__value--salary">${escapeHtml(specs.salario)}</span>
        </div>

        <div class="spec-cell">
          <span class="spec-cell__label">02 // HORAS A LA SEMANA</span>
          <span class="spec-cell__value">${escapeHtml(specs.horasSemanales)}</span>
        </div>

        <div class="spec-cell spec-cell--full">
          <span class="spec-cell__label">03 // HORARIO LABORAL</span>
          <span class="spec-cell__value">${escapeHtml(specs.horarioLaboral)}</span>
        </div>

        <div class="spec-cell spec-cell--full">
          <span class="spec-cell__label">04 // REMUNERACIONES &amp; COMPENSACIÓN</span>
          <span class="spec-cell__value">${escapeHtml(specs.remuneraciones)}</span>
        </div>

        <div class="spec-cell spec-cell--full">
          <span class="spec-cell__label">05 // EXPERIENCIA BUSCADA</span>
          <span class="spec-cell__value">${escapeHtml(specs.experienciaBuscada)}</span>
        </div>

        <div class="spec-cell">
          <span class="spec-cell__label">06 // REQUISITOS QUE BUSCA LA COMPAÑÍA</span>
          <ul class="spec-list">${requisitosList}</ul>
        </div>

        <div class="spec-cell">
          <span class="spec-cell__label">07 // BENEFICIOS A LOS EMPLEADOS</span>
          <ul class="spec-list">${beneficiosList}</ul>
        </div>
      </div>

      <div class="job-card__footer">
        <div class="job-card__badges">
          ${(job.tags || [])
            .slice(0, 4)
            .map((t) => `<span class="mono-muted">#${escapeHtml(t)}</span>`)
            .join(' ')}
        </div>
        <div class="job-card__actions">
          <button
            type="button"
            class="btn-card js-open-modal"
            data-job-id="${escapeHtml(job.id)}"
          >
            [ FICHA COMPLETA ]
          </button>
          <a
            href="${escapeHtml(job.url)}"
            target="_blank"
            rel="noopener noreferrer"
            class="btn-card btn-card--primary"
          >
            POSTULAR ↗
          </a>
        </div>
      </div>
    </article>
  `;
}
