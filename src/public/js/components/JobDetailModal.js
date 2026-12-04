/**
 * @fileoverview Modal de ficha técnica completa para inspeccionar todos los detalles
 * de la vacante y sus 7 especificaciones obligatorias.
 */

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderJobDetailModal(job) {
  const specs = job.specifications || {};

  return `
    <div class="modal-card__header">
      <div>
        <div class="job-card__badges" style="margin-bottom: 10px;">
          <span class="badge badge--source">${escapeHtml(job.sourceName)}</span>
          <span class="badge badge--category-${escapeHtml(job.category)}">${escapeHtml(job.category)}</span>
          <span class="badge">${escapeHtml(job.modality)}</span>
          <span class="badge">${escapeHtml(job.experienceLevel)}</span>
          ${job.isLatamBank ? '<span class="badge badge--bank">BANCA LATAM</span>' : ''}
        </div>
        <h2 class="job-card__title">${escapeHtml(job.title)}</h2>
        <p class="job-card__company-row">
          <strong class="job-card__company">${escapeHtml(job.company)}</strong>
          <span>·</span>
          <span>📍 ${escapeHtml(job.location)}</span>
          <span>·</span>
          <span class="mono-muted">ID: ${escapeHtml(job.id)}</span>
        </p>
      </div>
      <button type="button" class="btn-card" id="closeModalBtn">[ CERRAR X ]</button>
    </div>

    <div class="specs-matrix" style="border: none; padding: 0;">
      <div class="spec-cell">
        <span class="spec-cell__label">01 // SALARIO OFRECIDO</span>
        <span class="spec-cell__value spec-cell__value--salary">${escapeHtml(specs.salario)}</span>
      </div>
      <div class="spec-cell">
        <span class="spec-cell__label">02 // HORAS DE TRABAJO A LA SEMANA</span>
        <span class="spec-cell__value">${escapeHtml(specs.horasSemanales)}</span>
      </div>
      <div class="spec-cell spec-cell--full">
        <span class="spec-cell__label">03 // HORARIO LABORAL ESPECÍFICO</span>
        <span class="spec-cell__value">${escapeHtml(specs.horarioLaboral)}</span>
      </div>
      <div class="spec-cell spec-cell--full">
        <span class="spec-cell__label">04 // ESTRUCTURA DE REMUNERACIONES</span>
        <span class="spec-cell__value">${escapeHtml(specs.remuneraciones)}</span>
      </div>
      <div class="spec-cell spec-cell--full">
        <span class="spec-cell__label">05 // EXPERIENCIA BUSCADA POR LA COMPAÑÍA</span>
        <span class="spec-cell__value">${escapeHtml(specs.experienciaBuscada)}</span>
      </div>
      <div class="spec-cell spec-cell--full">
        <span class="spec-cell__label">06 // REQUISITOS TÉCNICOS Y PERFIL QUE BUSCA LA COMPAÑÍA</span>
        <ul class="spec-list">
          ${(specs.requisitos || []).map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
        </ul>
      </div>
      <div class="spec-cell spec-cell--full">
        <span class="spec-cell__label">07 // BENEFICIOS A LOS EMPLEADOS</span>
        <ul class="spec-list">
          ${(specs.beneficios || []).map((b) => `<li>${escapeHtml(b)}</li>`).join('')}
        </ul>
      </div>
    </div>

    <div class="job-card__footer" style="border-top: 1px solid var(--border-subtle); padding-top: 14px;">
      <span class="mono-muted">Fuente verificada: ${escapeHtml(job.sourceName)} (${escapeHtml(job.postedAt)})</span>
      <a
        href="${escapeHtml(job.url)}"
        target="_blank"
        rel="noopener noreferrer"
        class="btn-card btn-card--primary"
      >
        IR A LA VACANTE ORIGINAL EN ${escapeHtml(job.sourceName.toUpperCase())} ↗
      </a>
    </div>
  `;
}
