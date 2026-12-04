/**
 * @fileoverview Renderizador de la consola de telemetría anti-scraping (RateLimiter + Logs).
 */

export function updateScraperConsole(scraperStatus) {
  if (!scraperStatus) return;

  const rateLimiter = scraperStatus.rateLimiter || {};
  const logs = scraperStatus.recentLogs || [];

  const badgeEl = document.getElementById('rateLimiterBadge');
  if (badgeEl && rateLimiter.configuredBaseDelayMs) {
    badgeEl.innerHTML = `ANTI-BLOCK DELAY: <strong>${rateLimiter.configuredBaseDelayMs}ms + JITTER (~${rateLimiter.defaultJitterMs || 850}ms)</strong> | PETICIONES: <strong>${rateLimiter.totalRequests || 0}</strong>`;
  }

  const summaryEl = document.getElementById('telemetrySummaryText');
  if (summaryEl) {
    const totalWaitSec = ((rateLimiter.totalWaitTimeMs || 0) / 1000).toFixed(1);
    summaryEl.textContent = `Eventos Throttling: ${rateLimiter.totalThrottledEvents || 0} | Tiempo total de espera anti-bloqueo: ${totalWaitSec}s`;
  }

  const logsContainer = document.getElementById('telemetryLogsList');
  if (!logsContainer) return;

  if (logs.length === 0) {
    logsContainer.innerHTML = `<div class="mono-muted">Sin eventos de red aún. Pulsa "EJECUTAR WEB-SCRAPING EN VIVO" para iniciar.</div>`;
    return;
  }

  logsContainer.innerHTML = logs
    .map((entry) => {
      const time = (entry.timestamp || '').split('T')[1]?.replace('Z', '') || '';
      return `
        <div class="log-line log-line--${entry.level}">
          <span class="mono-muted">[${time}]</span>
          <strong>[${entry.level}]</strong>
          <span>[${entry.scope}]</span>
          <span>${entry.message}</span>
        </div>
      `;
    })
    .join('');
}
