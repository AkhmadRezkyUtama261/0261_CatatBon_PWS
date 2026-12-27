const { User } = require('../models');
const { verifyAccessToken } = require('../utils/token');
const { AppError } = require('../utils/response');

const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError(401, 'Akses ditolak. Token autentikasi tidak ditemukan.');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError(401, 'Akses ditolak. Format Bearer token tidak valid.');
  }

  const payload = verifyAccessToken(token);
  if (payload.type !== 'access') {
    throw new AppError(401, 'Token tidak valid untuk akses endpoint ini.');
  }

  const user = await User.findByPk(payload.sub);
  if (!user) {
    throw new AppError(401, 'Pengguna tidak ditemukan atau akun telah dihapus.');
  }

  if (user.status === 'PENDING') {
    throw new AppError(403, 'Akun Anda belum diverifikasi oleh Admin.');
  }

  if (user.status === 'FROZEN') {
    throw new AppError(403, 'Akun Anda sedang dibekukan oleh Admin.');
  }

  req.user = user;
  next();
};

const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'ADMIN') {
    throw new AppError(403, 'Akses ditolak. Endpoint ini khusus untuk Admin.');
  }
  next();
};

module.exports = {
  authenticate,
  requireAdmin,
};
