const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { AppError } = require('./response');

const ensureSecret = (secret, label) => {
  if (!secret) {
    throw new AppError(
      500,
      `Konfigurasi server belum lengkap: ${label} belum diatur di environment variable.`
    );
  }
  return secret;
};

const generateAccessToken = (user) => {
  const secret = ensureSecret(env.jwtAccessSecret, 'JWT_ACCESS_SECRET');
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      type: 'access',
    },
    secret,
    {
      algorithm: 'HS256',
      expiresIn: env.jwtAccessExpiresIn,
    }
  );
};

const generateRefreshToken = (user) => {
  const secret = ensureSecret(env.jwtRefreshSecret, 'JWT_REFRESH_SECRET');
  return jwt.sign(
    {
      sub: user.id,
      type: 'refresh',
    },
    secret,
    {
      algorithm: 'HS256',
      expiresIn: env.jwtRefreshExpiresIn,
    }
  );
};

const verifyAccessToken = (token) => {
  const secret = ensureSecret(env.jwtAccessSecret, 'JWT_ACCESS_SECRET');
  return jwt.verify(token, secret, { algorithms: ['HS256'] });
};

const verifyRefreshToken = (token) => {
  const secret = ensureSecret(env.jwtRefreshSecret, 'JWT_REFRESH_SECRET');
  return jwt.verify(token, secret, { algorithms: ['HS256'] });
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
};
