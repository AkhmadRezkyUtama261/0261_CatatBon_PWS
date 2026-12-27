const { AppError, sendError } = require('../utils/response');
const env = require('../config/env');

const notFoundHandler = (req, res) => {
  return sendError(res, 404, `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`);
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (err instanceof AppError) {
    return sendError(res, err.statusCode, err.message, err.errors);
  }

  if (err.name === 'SequelizeValidationError') {
    const details = err.errors.map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return sendError(res, 400, 'Data yang dikirim tidak valid.', details);
  }

  if (err.name === 'SequelizeUniqueConstraintError') {
    const details = err.errors.map((e) => ({
      field: e.path,
      message: `${e.path} sudah digunakan.`,
    }));
    return sendError(res, 409, 'Data sudah terdaftar di sistem.', details);
  }

  if (err.name === 'SequelizeForeignKeyConstraintError') {
    return sendError(
      res,
      409,
      'Operasi gagal karena data masih terhubung dengan entitas lain.'
    );
  }

  if (
    err.name &&
    (err.name.startsWith('SequelizeConnection') ||
      err.name === 'SequelizeAcquireTimeoutError' ||
      (err.name === 'SequelizeDatabaseError' &&
        typeof err.message === 'string' &&
        err.message.toLowerCase().includes('connection error')))
  ) {
    return sendError(
      res,
      503,
      'Koneksi ke database sedang terputus atau sibuk. Silakan coba beberapa saat lagi.'
    );
  }

  if (err.name === 'SequelizeDatabaseError') {
    return sendError(res, 400, 'Format data tidak sesuai dengan struktur database.');
  }

  if (err.name === 'JsonWebTokenError') {
    return sendError(res, 401, 'Token autentikasi tidak valid.');
  }

  if (err.name === 'TokenExpiredError') {
    return sendError(res, 401, 'Token autentikasi sudah kedaluwarsa. Silakan perbarui token atau login kembali.');
  }

  if (err.type === 'entity.parse.failed') {
    return sendError(res, 400, 'Format JSON pada request body tidak valid.');
  }

  console.error('[ERROR]', err);
  const message = env.isProduction
    ? 'Terjadi kesalahan internal pada server.'
    : err.message || 'Terjadi kesalahan internal pada server.';

  return sendError(res, 500, message);
};

module.exports = {
  notFoundHandler,
  errorHandler,
};
