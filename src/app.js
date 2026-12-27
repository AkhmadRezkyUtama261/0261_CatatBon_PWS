const express = require('express');
const swaggerUi = require('swagger-ui-express');
const openApiSpec = require('./docs/openapi');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const { sequelize } = require('./models');
const apiRoutes = require('./routes');
const { sendSuccess } = require('./utils/response');
const requestLogger = require('./middleware/logger.middleware');
const { notFoundHandler, errorHandler } = require('./middleware/error.middleware');

const app = express();

app.set('trust proxy', 1);
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);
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

app.get('/health', async (req, res) => {
  let dbStatus = 'disconnected';
  if (env.databaseUrl) {
    try {
      await sequelize.authenticate();
      dbStatus = 'connected';
    } catch (_error) {
      dbStatus = 'error';
    }
  }
  return sendSuccess(res, 200, 'Server sehat.', {
    status: 'OK',
    database: dbStatus,
    docs: '/api-docs',
    timestamp: new Date().toISOString(),
  });
});


const swaggerUiOptions = {
  customSiteTitle: 'CatatBon API Docs',
  customCssUrl: 'https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.18.2/swagger-ui.min.css',
  customJs: [
    'https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.18.2/swagger-ui-bundle.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.18.2/swagger-ui-standalone-preset.min.js',
  ],
};

app.get('/api-docs.json', (req, res) => {
  res.json(openApiSpec);
});
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec, swaggerUiOptions));

app.use('/api', apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
