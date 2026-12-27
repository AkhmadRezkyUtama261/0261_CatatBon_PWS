const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const apiRoutes = require('./routes');
const { sendSuccess } = require('./utils/response');
const requestLogger = require('./middleware/logger.middleware');
const { notFoundHandler, errorHandler } = require('./middleware/error.middleware');

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.corsOrigin,
    credentials: env.corsOrigin !== '*',
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

app.get('/', (req, res) => {
  return sendSuccess(res, 200, 'CatatBon REST API berjalan.', {
    name: 'CatatBon Backend API',
    version: '1.0.0',
    environment: env.nodeEnv,
  });
});

app.get('/health', (req, res) => {
  return sendSuccess(res, 200, 'Server sehat.', {
    status: 'OK',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
