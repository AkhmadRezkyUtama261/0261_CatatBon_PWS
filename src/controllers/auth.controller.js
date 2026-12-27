const bcrypt = require('bcryptjs');
const { User } = require('../models');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require('../utils/token');
const { AppError, sendSuccess } = require('../utils/response');
const { EMAIL_REGEX } = require('../utils/validators');

const formatUserPublic = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  status: user.status,
  created_at: user.created_at,
});

const register = async (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const confirmPassword =
    typeof req.body.confirm_password === 'string'
      ? req.body.confirm_password
      : typeof req.body.confirmPassword === 'string'
        ? req.body.confirmPassword
        : undefined;

  if (!name || !email || !password) {
    throw new AppError(400, 'Nama, email, dan password wajib diisi.');
  }

  if (name.length > 100) {
    throw new AppError(400, 'Nama maksimal 100 karakter.');
  }

  if (!EMAIL_REGEX.test(email) || email.length > 150) {
    throw new AppError(400, 'Format email tidak valid.');
  }

  if (password.length < 6) {
    throw new AppError(400, 'Password minimal terdiri dari 6 karakter.');
  }

  if (confirmPassword !== undefined && password !== confirmPassword) {
    throw new AppError(400, 'Konfirmasi password tidak cocok dengan password.');
  }

  const existingUser = await User.findOne({ where: { email } });
  if (existingUser) {
    throw new AppError(409, 'Email sudah terdaftar. Silakan gunakan email lain.');
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await User.create({
    name,
    email,
    password_hash: passwordHash,
    role: 'USER',
    status: 'PENDING',
  });

  return sendSuccess(
    res,
    201,
    'Registrasi berhasil. Akun Anda berstatus PENDING dan menunggu verifikasi Admin.',
    {
      user: formatUserPublic(user),
    }
  );
};

const login = async (req, res) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    throw new AppError(400, 'Email dan password wajib diisi.');
  }

  const user = await User.scope('withSecrets').findOne({ where: { email } });
  if (!user) {
    throw new AppError(401, 'Email atau password salah.');
  }

  const isPasswordValid = await bcrypt.compare(password, user.password_hash);
  if (!isPasswordValid) {
    throw new AppError(401, 'Email atau password salah.');
  }

  if (user.status === 'PENDING') {
    throw new AppError(403, 'Akun Anda belum diverifikasi oleh Admin.');
  }

  if (user.status === 'FROZEN') {
    throw new AppError(403, 'Akun Anda sedang dibekukan oleh Admin.');
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  user.refresh_token = refreshToken;
  await user.save();

  return sendSuccess(res, 200, 'Login berhasil.', {
    user: formatUserPublic(user),
    access_token: accessToken,
    refresh_token: refreshToken,
  });
};

const refresh = async (req, res) => {
  const refreshToken = req.body.refresh_token || req.body.refreshToken;
  if (!refreshToken || typeof refreshToken !== 'string') {
    throw new AppError(400, 'Refresh token wajib dikirim.');
  }

  const payload = verifyRefreshToken(refreshToken);
  if (payload.type !== 'refresh') {
    throw new AppError(401, 'Refresh token tidak valid.');
  }

  const user = await User.scope('withSecrets').findByPk(payload.sub);
  if (!user || !user.refresh_token || user.refresh_token !== refreshToken) {
    throw new AppError(401, 'Refresh token sudah tidak berlaku. Silakan login kembali.');
  }

  if (user.status === 'PENDING') {
    throw new AppError(403, 'Akun Anda belum diverifikasi oleh Admin.');
  }

  if (user.status === 'FROZEN') {
    throw new AppError(403, 'Akun Anda sedang dibekukan oleh Admin.');
  }

  const newAccessToken = generateAccessToken(user);
  const newRefreshToken = generateRefreshToken(user);

  user.refresh_token = newRefreshToken;
  await user.save();

  return sendSuccess(res, 200, 'Token berhasil diperbarui.', {
    access_token: newAccessToken,
    refresh_token: newRefreshToken,
  });
};

const logout = async (req, res) => {
  const user = await User.scope('withSecrets').findByPk(req.user.id);
  if (user) {
    user.refresh_token = null;
    await user.save();
  }

  return sendSuccess(res, 200, 'Logout berhasil.');
};

const me = async (req, res) => {
  return sendSuccess(res, 200, 'Profil pengguna berhasil diambil.', {
    user: formatUserPublic(req.user),
  });
};

module.exports = {
  register,
  login,
  refresh,
  logout,
  me,
};
