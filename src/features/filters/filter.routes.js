/**
 * @fileoverview Rutas Express para el feature de filtros (/api/filters).
 */

import { Router } from 'express';
import { FilterController } from './FilterController.js';

const router = Router();

router.get('/', FilterController.getFilterMetadata);

export default router;
