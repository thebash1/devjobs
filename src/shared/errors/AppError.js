/**
 * @fileoverview Clase estándar para errores operacionales de la aplicación.
 */

export class AppError extends Error {
  /**
   * @param {string} message - Mensaje descriptivo del error
   * @param {number} [statusCode=500] - Código de estado HTTP
   * @param {string} [code='INTERNAL_ERROR'] - Código interno de error
   * @param {object} [details=null] - Metadatos adicionales
   */
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}
