const { Op } = require('sequelize');
const { Contact, Debt } = require('../models');
const { AppError, sendSuccess } = require('../utils/response');

const parsePositiveId = (rawId, label = 'ID') => {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, `${label} harus berupa bilangan bulat positif.`);
  }
  return id;
};

const getContacts = async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

  const where = {
    user_id: req.user.id,
  };

  if (search) {
    where[Op.or] = [
      { name: { [Op.iLike]: `%${search}%` } },
      { phone_number: { [Op.iLike]: `%${search}%` } },
    ];
  }

  const contacts = await Contact.findAll({
    where,
    order: [['name', 'ASC'], ['created_at', 'DESC']],
  });

  return sendSuccess(res, 200, 'Daftar kontak berhasil diambil.', contacts);
};

const getContactById = async (req, res) => {
  const contactId = parsePositiveId(req.params.id, 'ID kontak');

  const contact = await Contact.findOne({
    where: {
      id: contactId,
      user_id: req.user.id,
    },
  });

  if (!contact) {
    throw new AppError(404, 'Kontak penghutang tidak ditemukan.');
  }

  return sendSuccess(res, 200, 'Detail kontak berhasil diambil.', contact);
};

const createContact = async (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const address = typeof req.body.address === 'string' ? req.body.address.trim() : '';
  const phoneNumber =
    typeof req.body.phone_number === 'string' ? req.body.phone_number.trim() : '';

  if (!name || !address || !phoneNumber) {
    throw new AppError(400, 'Nama, alamat, dan nomor telepon wajib diisi.');
  }

  if (name.length > 100) {
    throw new AppError(400, 'Nama kontak maksimal 100 karakter.');
  }

  if (address.length > 255) {
    throw new AppError(400, 'Alamat maksimal 255 karakter.');
  }

  if (phoneNumber.length > 20) {
    throw new AppError(400, 'Nomor telepon maksimal 20 karakter.');
  }

  const contact = await Contact.create({
    user_id: req.user.id,
    name,
    address,
    phone_number: phoneNumber,
  });

  return sendSuccess(res, 201, 'Kontak penghutang berhasil ditambahkan.', contact);
};

const updateContact = async (req, res) => {
  const contactId = parsePositiveId(req.params.id, 'ID kontak');

  const contact = await Contact.findOne({
    where: {
      id: contactId,
      user_id: req.user.id,
    },
  });

  if (!contact) {
    throw new AppError(404, 'Kontak penghutang tidak ditemukan.');
  }

  const updates = {};

  if (req.body.name !== undefined) {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (!name || name.length > 100) {
      throw new AppError(400, 'Nama kontak wajib diisi dan maksimal 100 karakter.');
    }
    updates.name = name;
  }

  if (req.body.address !== undefined) {
    const address = typeof req.body.address === 'string' ? req.body.address.trim() : '';
    if (!address || address.length > 255) {
      throw new AppError(400, 'Alamat wajib diisi dan maksimal 255 karakter.');
    }
    updates.address = address;
  }

  if (req.body.phone_number !== undefined) {
    const phoneNumber =
      typeof req.body.phone_number === 'string' ? req.body.phone_number.trim() : '';
    if (!phoneNumber || phoneNumber.length > 20) {
      throw new AppError(400, 'Nomor telepon wajib diisi dan maksimal 20 karakter.');
    }
    updates.phone_number = phoneNumber;
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError(400, 'Tidak ada data yang diperbarui.');
  }

  await contact.update(updates);

  return sendSuccess(res, 200, 'Kontak penghutang berhasil diperbarui.', contact);
};

const deleteContact = async (req, res) => {
  const contactId = parsePositiveId(req.params.id, 'ID kontak');

  const contact = await Contact.findOne({
    where: {
      id: contactId,
      user_id: req.user.id,
    },
  });

  if (!contact) {
    throw new AppError(404, 'Kontak penghutang tidak ditemukan.');
  }

  const relatedDebtCount = await Debt.count({
    where: {
      contact_id: contact.id,
      user_id: req.user.id,
    },
  });

  if (relatedDebtCount > 0) {
    throw new AppError(
      409,
      'Kontak tidak dapat dihapus karena masih memiliki catatan hutang terkait.'
    );
  }

  await contact.destroy();

  return sendSuccess(res, 200, 'Kontak penghutang berhasil dihapus.');
};

module.exports = {
  getContacts,
  getContactById,
  createContact,
  updateContact,
  deleteContact,
};
