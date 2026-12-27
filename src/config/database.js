const { Sequelize } = require('sequelize');
const pg = require('pg');
const env = require('./env');

const buildDialectOptions = () => {
  const shouldUseSsl =
    env.dbSsl ||
    env.isProduction ||
    (env.databaseUrl && env.databaseUrl.includes('supabase'));

  const options = {
    keepAlive: true,
    statement_timeout: 30000,
    query_timeout: 30000,
    connectionTimeoutMillis: 15000,
  };

  if (shouldUseSsl) {
    options.ssl = {
      require: true,
      rejectUnauthorized: false,
    };
  }

  return options;
};

const connectionUri =
  env.databaseUrl || 'postgresql://postgres:postgres@127.0.0.1:5432/catatbon';

const sequelize = new Sequelize(connectionUri, {
  dialect: 'postgres',
  dialectModule: pg,
  logging: env.isProduction ? false : console.log,
  dialectOptions: buildDialectOptions(),
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 5000,
    evict: 1000,
  },
  define: {
    underscored: true,
  },
});

module.exports = sequelize;