const app = require('./app');
const env = require('./config/env');
const { sequelize } = require('./models');

const startServer = async () => {
  if (env.databaseUrl) {
    try {
      await sequelize.authenticate();
      console.log('[DB] Koneksi ke PostgreSQL berhasil.');
    } catch (error) {
      console.error('[DB] Gagal terhubung ke PostgreSQL:', error.message);
      process.exit(1);
    }
  } else {
    console.warn(
      '[DB] DATABASE_URL belum diatur di file .env. Server dijalankan tanpa koneksi database aktif.'
    );
  }

  app.listen(env.port, () => {
    console.log(`[SERVER] CatatBon API berjalan di http://localhost:${env.port}`);
  });
};

startServer();
