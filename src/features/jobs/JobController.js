/**
 * @fileoverview Controlador HTTP para el feature de empleos (JobController).
 */

import { sharedJobService } from './JobService.js';

export class JobController {
  static listJobs(req, res, next) {
    try {
      const result = sharedJobService.listJobs(req.query);
      res.json({
        ok: true,
        ...result,
      });
    } catch (error) {
      next(error);
    }
  }

  static getJobById(req, res, next) {
    try {
      const job = sharedJobService.getJobById(req.params.id);
      res.json({
        ok: true,
        data: job,
      });
    } catch (error) {
      next(error);
    }
  }

  static async triggerLiveScrape(req, res, next) {
    try {
      const params = {
        ...req.query,
        ...req.body,
      };
      const result = await sharedJobService.scrapeAndFilter(params);
      res.json({
        ok: true,
        message: `Web-scraping finalizado con retraso anti-bloqueo activo. ${result.insertedCount} nuevas vacantes agregadas.`,
        ...result,
      });
    } catch (error) {
      next(error);
    }
  }

  static getTelemetry(_req, res, next) {
    try {
      const telemetry = sharedJobService.getScraperTelemetry();
      res.json({
        ok: true,
        data: telemetry,
      });
    } catch (error) {
      next(error);
    }
  }
}
