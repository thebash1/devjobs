/**
 * @fileoverview Rutas Express para el feature de empleos (/api/jobs).
 */

import { Router } from 'express';
import { JobController } from './JobController.js';

const router = Router();

router.get('/', JobController.listJobs);
router.get('/telemetry', JobController.getTelemetry);
router.post('/scrape', JobController.triggerLiveScrape);
router.get('/:id', JobController.getJobById);

export default router;
