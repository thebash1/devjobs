/**
 * @fileoverview Punto de entrada del servidor HTTP en localhost.
 */

import { createApp } from './app.js';
import { SERVER_CONFIG } from './config/constants.js';
import { logger } from './shared/utils/logger.js';

const app = createApp();

app.listen(SERVER_CONFIG.PORT, SERVER_CONFIG.HOST, () => {
  logger.info(
    'Server',
    `Servidor Express ejecutándose en http://${SERVER_CONFIG.HOST}:${SERVER_CONFIG.PORT}`
  );
});
