const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { User } = require('../models');
const { AppError, sendSuccess } = require('../utils/response');

const { EMAIL_REGEX, parsePositiveId } = require('../utils/validators');


const formatUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  status: user.status,
  created_at: user.created_at,
});

const getUsers = async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const status = typeof req.query.status === 'string' ? req.query.status.trim().toUpperCase() : '';
  const role = typeof req.query.role === 'string' ? req.query.role.trim().toUpperCase() : '';

  const where = {};

  if (status) {
    if (!['PENDING', 'ACTIVE', 'FROZEN'].includes(status)) {
      throw new AppError(400, 'Filter status harus bernilai PENDING, ACTIVE, atau FROZEN.');
    }
    where.status = status;
  }

  if (role) {
    if (!['USER', 'ADMIN'].includes(role)) {
      throw new AppError(400, 'Filter role harus bernilai USER atau ADMIN.');
    }
    where.role = role;
  }

  if (search) {
    where[Op.or] = [
      { name: { [Op.iLike]: `%${search}%` } },
      { email: { [Op.iLike]: `%${search}%` } },
    ];
  }

  const users = await User.findAll({
    where,
    order: [['created_at', 'DESC']],
  });

  return sendSuccess(res, 200, 'Daftar pengguna berhasil diambil.', users.map(formatUser));
};

const getUserById = async (req, res) => {
  const userId = parsePositiveId(req.params.id, 'ID pengguna');
  const user = await User.findByPk(userId);

  if (!user) {
    throw new AppError(404, 'Pengguna tidak ditemukan.');
  }

  return sendSuccess(res, 200, 'Detail pengguna berhasil diambil.', formatUser(user));
};

const createUser = async (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const role = typeof req.body.role === 'string' ? req.body.role.trim().toUpperCase() : 'USER';
  const status = typeof req.body.status === 'string' ? req.body.status.trim().toUpperCase() : 'ACTIVE';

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

  if (!['USER', 'ADMIN'].includes(role)) {
    throw new AppError(400, 'Role harus bernilai USER atau ADMIN.');
  }

  if (!['PENDING', 'ACTIVE', 'FROZEN'].includes(status)) {
    throw new AppError(400, 'Status harus bernilai PENDING, ACTIVE, atau FROZEN.');
  }

  const existing = await User.findOne({ where: { email } });
  if (existing) {
    throw new AppError(409, 'Email sudah terdaftar.');
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await User.create({
    name,
    email,
    password_hash: passwordHash,
    role,
    status,
  });

  return sendSuccess(res, 201, 'Akun pengguna berhasil dibuat oleh Admin.', formatUser(user));
};

const updateUser = async (req, res) => {
  const userId = parsePositiveId(req.params.id, 'ID pengguna');
  const user = await User.scope('withSecrets').findByPk(userId);

  if (!user) {
    throw new AppError(404, 'Pengguna tidak ditemukan.');
  }

  const updates = {};

  if (req.body.name !== undefined) {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (!name || name.length > 100) {
      throw new AppError(400, 'Nama wajib diisi dan maksimal 100 karakter.');
    }
    updates.name = name;
  }

  if (req.body.email !== undefined) {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!EMAIL_REGEX.test(email) || email.length > 150) {
      throw new AppError(400, 'Format email tidak valid.');
    }
    if (email !== user.email) {
      const existing = await User.findOne({ where: { email } });
      if (existing) {
        throw new AppError(409, 'Email sudah terdaftar.');
      }
    }
    updates.email = email;
  }

  if (req.body.role !== undefined) {
    const role = typeof req.body.role === 'string' ? req.body.role.trim().toUpperCase() : '';
    if (!['USER', 'ADMIN'].includes(role)) {
      throw new AppError(400, 'Role harus bernilai USER atau ADMIN.');
    }
    if (userId === req.user.id && role !== 'ADMIN') {
      throw new AppError(400, 'Admin tidak dapat menurunkan role akunnya sendiri.');
    }
    updates.role = role;
  }

  if (req.body.status !== undefined) {
    const status = typeof req.body.status === 'string' ? req.body.status.trim().toUpperCase() : '';
    if (!['PENDING', 'ACTIVE', 'FROZEN'].includes(status)) {
      throw new AppError(400, 'Status harus bernilai PENDING, ACTIVE, atau FROZEN.');
    }
    if (userId === req.user.id && status !== 'ACTIVE') {
      throw new AppError(400, 'Admin tidak dapat mengubah status akunnya sendiri menjadi non-aktif.');
    }
    updates.status = status;
    if (status === 'FROZEN') {
      updates.refresh_token = null;
    }
  }

  if (req.body.password !== undefined && req.body.password !== '') {
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (password.length < 6) {
      throw new AppError(400, 'Password minimal terdiri dari 6 karakter.');
    }
    updates.password_hash = await bcrypt.hash(password, 10);
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError(400, 'Tidak ada data pengguna yang diperbarui.');
  }

  await user.update(updates);

  return sendSuccess(res, 200, 'Akun pengguna berhasil diperbarui.', formatUser(user));
};

const verifyUser = async (req, res) => {
  const userId = parsePositiveId(req.params.id, 'ID pengguna');
  const user = await User.findByPk(userId);

  if (!user) {
    throw new AppError(404, 'Pengguna tidak ditemukan.');
  }

  if (user.status === 'ACTIVE') {
    return sendSuccess(res, 200, 'Akun pengguna sudah berstatus ACTIVE.', formatUser(user));
  }

  if (user.status === 'FROZEN') {
    throw new AppError(
      400,
      'Akun berstatus FROZEN. Gunakan endpoint activate untuk mengaktifkan kembali akun.'
    );
  }

  await user.update({ status: 'ACTIVE' });

  return sendSuccess(res, 200, 'Akun pengguna berhasil diverifikasi menjadi ACTIVE.', formatUser(user));
};

const freezeUser = async (req, res) => {
  const userId = parsePositiveId(req.params.id, 'ID pengguna');

  if (userId === req.user.id) {
    throw new AppError(400, 'Admin tidak dapat membekukan akunnya sendiri.');
  }

  const user = await User.scope('withSecrets').findByPk(userId);
  if (!user) {
    throw new AppError(404, 'Pengguna tidak ditemukan.');
  }

  if (user.status === 'FROZEN') {
    return sendSuccess(res, 200, 'Akun pengguna sudah berstatus FROZEN.', formatUser(user));
  }

  await user.update({
    status: 'FROZEN',
    refresh_token: null,
  });

  return sendSuccess(res, 200, 'Akun pengguna berhasil dibekukan.', formatUser(user));
};

const activateUser = async (req, res) => {
  const userId = parsePositiveId(req.params.id, 'ID pengguna');
  const user = await User.findByPk(userId);

  if (!user) {
    throw new AppError(404, 'Pengguna tidak ditemukan.');
  }

  if (user.status === 'ACTIVE') {
    return sendSuccess(res, 200, 'Akun pengguna sudah berstatus ACTIVE.', formatUser(user));
  }

  await user.update({ status: 'ACTIVE' });

  return sendSuccess(res, 200, 'Akun pengguna berhasil diaktifkan kembali.', formatUser(user));
};

const deleteUser = async (req, res) => {
  const userId = parsePositiveId(req.params.id, 'ID pengguna');

  if (userId === req.user.id) {
    throw new AppError(400, 'Admin tidak dapat menghapus akunnya sendiri.');
  }

  const user = await User.findByPk(userId);
  if (!user) {
    throw new AppError(404, 'Pengguna tidak ditemukan.');
  }

  await user.destroy();

  return sendSuccess(res, 200, 'Akun pengguna berhasil dihapus.');
};

module.exports = {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  verifyUser,
  freezeUser,
  activateUser,
  deleteUser,
};
