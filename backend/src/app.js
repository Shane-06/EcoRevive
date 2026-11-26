const express = require('express');
const cors = require('cors');
const config = require('./config');
const apiRoutes = require('./routes');
const notFoundHandler = require('./middleware/notFound.middleware');
const errorHandler = require('./middleware/error.middleware');
const { sendSuccess } = require('./utils/apiResponse');
const { NotFoundError } = require('./utils/errors');
const storageService = require('./services/storage.service');

const app = express();

// Configure trusted reverse proxy if explicitly enabled (never blindly trusts arbitrary headers)
if (config.trustProxy !== false) {
  app.set('trust proxy', config.trustProxy);
}

// Standard middleware
app.use(cors(config.cors));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve local evidence through the same short-lived URL contract as cloud storage.
app.get('/uploads/:filename', (req, res, next) => {
  const { filename } = req.params;
  if (!storageService.canReadLocalPhoto(filename, req.query.token)) {
    return next(new NotFoundError('Photo not found', 'PHOTO_NOT_FOUND'));
  }
  return res.sendFile(filename, {
    root: storageService.uploadDir,
    cacheControl: false,
    headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
  }, (err) => {
    if (err) next(err.status === 404 ? new NotFoundError('Photo not found', 'PHOTO_NOT_FOUND') : err);
  });
});

// Root welcome & discovery endpoint
app.get('/', (req, res) => {
  return sendSuccess(res, {
    service: 'EcoRevive REST API',
    version: '1.0.0',
    status: 'operational',
    documentation: '/docs',
    endpoints: {
      health: '/api/health',
      v1: '/api/v1',
    },
    timestamp: new Date().toISOString(),
  });
});

// Mount API router
app.use('/api', apiRoutes);

// Unhandled route 404 handler
app.use(notFoundHandler);

// Centralized error handler
app.use(errorHandler);

module.exports = app;
