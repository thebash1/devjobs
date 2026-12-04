/**
 * @fileoverview Logger estructurado para trazabilidad de scraping y peticiones HTTP.
 */

class Logger {
  #history = [];
  #maxHistory = 120;

  #record(level, scope, message, meta = {}) {
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      level,
      scope,
      message,
      meta,
    };

    this.#history.unshift(entry);
    if (this.#history.length > this.#maxHistory) {
      this.#history.pop();
    }

    const timeShort = entry.timestamp.split('T')[1].replace('Z', '');
    const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    console.log(`[${timeShort}] [${level}] [${scope}] ${message}${metaStr}`);
    return entry;
  }

  info(scope, message, meta = {}) {
    return this.#record('INFO', scope, message, meta);
  }

  warn(scope, message, meta = {}) {
    return this.#record('WARN', scope, message, meta);
  }

  error(scope, message, meta = {}) {
    return this.#record('ERROR', scope, message, meta);
  }

  throttle(scope, message, meta = {}) {
    return this.#record('THROTTLE', scope, message, meta);
  }

  getRecentLogs(limit = 40) {
    return this.#history.slice(0, limit);
  }
}

export const logger = new Logger();
