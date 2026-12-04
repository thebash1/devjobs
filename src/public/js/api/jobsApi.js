/**
 * @fileoverview Cliente API desacoplado para comunicación con el backend Express.js.
 */

export class JobsApi {
  /**
   * Consulta vacantes aplicando filtros activos.
   * @param {object} filters
   */
  static async fetchJobs(filters = {}) {
    const params = new URLSearchParams();
    for (const [key, val] of Object.entries(filters)) {
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        params.set(key, String(val).trim());
      }
    }
    const response = await fetch(`/api/jobs?${params.toString()}`);
    if (!response.ok) {
      throw new Error(`Error HTTP ${response.status} al cargar vacantes`);
    }
    return response.json();
  }

  /**
   * Ejecuta web-scraping en tiempo real con retraso anti-bloqueo (delayMs).
   * @param {object} payload
   */
  static async triggerLiveScrape(payload = {}) {
    const response = await fetch('/api/jobs/scrape', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      throw new Error(`Error HTTP ${response.status} durante web-scraping`);
    }
    return response.json();
  }

  /**
   * Obtiene el detalle de una vacante por su ID.
   * @param {string} jobId
   */
  static async fetchJobById(jobId) {
    const response = await fetch(`/api/jobs/${encodeURIComponent(jobId)}`);
    if (!response.ok) {
      throw new Error(`No se encontró la vacante ${jobId}`);
    }
    return response.json();
  }
}
