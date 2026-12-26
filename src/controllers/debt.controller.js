const { Op } = require('sequelize');
const { sequelize, Debt, Contact, Payment } = require('../models');
const { AppError, sendSuccess, roundMoney } = require('../utils/response');
const { getTodayDateString, isValidDateString, isDebtOverdue } = require('../utils/date');

const parsePositiveId = (rawId, label = 'ID') => {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, `${label} harus berupa bilangan bulat positif.`);
  }
  return id;
};

const formatDebt = (debt, today = getTodayDateString()) => {
  const json = typeof debt.toJSON === 'function' ? debt.toJSON() : debt;
  const overdue = isDebtOverdue(json.due_date, json.status, today);

  const formatted = {
    ...json,
    initial_amount: Number(json.initial_amount),
    remaining_amount: Number(json.remaining_amount),
    is_overdue: overdue,
    overdue_label:
      overdue && json.contact && json.contact.name
        ? `${json.contact.name} lewat dari batas`
        : overdue
          ? 'Lewat dari batas'
          : null,
  };

  if (Array.isArray(formatted.payments)) {
    formatted.payments = formatted.payments.map((payment) => ({
      ...payment,
      amount_paid: Number(payment.amount_paid),
    }));
  }

  return formatted;
};

const getDebts = async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const status = typeof req.query.status === 'string' ? req.query.status.trim().toUpperCase() : '';
  const overdueParam = typeof req.query.overdue === 'string' ? req.query.overdue.trim().toLowerCase() : '';

  const where = {
    user_id: req.user.id,
  };

  if (status) {
    if (!['BELUM_LUNAS', 'LUNAS'].includes(status)) {
      throw new AppError(400, 'Filter status harus bernilai BELUM_LUNAS atau LUNAS.');
    }
    where.status = status;
  }

  const today = getTodayDateString();
  if (overdueParam === 'true') {
    where.status = 'BELUM_LUNAS';
    where.due_date = { [Op.lt]: today };
  }

  const contactInclude = {
    model: Contact,
    as: 'contact',
    attributes: ['id', 'name', 'address', 'phone_number'],
  };

  if (search) {
    contactInclude.where = {
      [Op.or]: [
        { name: { [Op.iLike]: `%${search}%` } },
        { phone_number: { [Op.iLike]: `%${search}%` } },
      ],
    };
    contactInclude.required = true;
  }

  const debts = await Debt.findAll({
    where,
    include: [contactInclude],
    order: [
      ['status', 'ASC'],
      ['due_date', 'ASC'],
      ['created_at', 'DESC'],
    ],
  });

  const data = debts.map((debt) => formatDebt(debt, today));
  return sendSuccess(res, 200, 'Daftar penghutang berhasil diambil.', data);
};

const getDebtById = async (req, res) => {
  const debtId = parsePositiveId(req.params.id, 'ID hutang');

  const debt = await Debt.findOne({
    where: {
      id: debtId,
      user_id: req.user.id,
    },
    include: [
      {
        model: Contact,
        as: 'contact',
        attributes: ['id', 'name', 'address', 'phone_number'],
      },
      {
        model: Payment,
        as: 'payments',
        order: [
          ['payment_date', 'DESC'],
          ['created_at', 'DESC'],
        ],
      },
    ],
    order: [
      [{ model: Payment, as: 'payments' }, 'payment_date', 'DESC'],
      [{ model: Payment, as: 'payments' }, 'created_at', 'DESC'],
    ],
  });

  if (!debt) {
    throw new AppError(404, 'Data hutang tidak ditemukan.');
  }

  return sendSuccess(res, 200, 'Detail penghutang berhasil diambil.', formatDebt(debt));
};

const createDebt = async (req, res) => {
  const contactId = parsePositiveId(req.body.contact_id, 'contact_id');
  const initialAmount = roundMoney(req.body.initial_amount);
  const dueDate = typeof req.body.due_date === 'string' ? req.body.due_date.trim() : '';

  if (!Number.isFinite(initialAmount) || initialAmount <= 0) {
    throw new AppError(400, 'Nominal hutang awal harus berupa angka lebih dari 0.');
  }

  if (!isValidDateString(dueDate)) {
    throw new AppError(400, 'Tanggal pelunasan (due_date) wajib menggunakan format YYYY-MM-DD.');
  }

  const contact = await Contact.findOne({
    where: {
      id: contactId,
      user_id: req.user.id,
    },
  });

  if (!contact) {
    throw new AppError(404, 'Kontak penghutang tidak ditemukan pada akun Anda.');
  }

  const debt = await Debt.create({
    user_id: req.user.id,
    contact_id: contact.id,
    initial_amount: initialAmount,
    remaining_amount: initialAmount,
    due_date: dueDate,
    status: 'BELUM_LUNAS',
  });

  const created = await Debt.findByPk(debt.id, {
    include: [
      {
        model: Contact,
        as: 'contact',
        attributes: ['id', 'name', 'address', 'phone_number'],
      },
    ],
  });

  return sendSuccess(res, 201, 'Data penghutang berhasil ditambahkan.', formatDebt(created));
};

const updateDebt = async (req, res) => {
  const debtId = parsePositiveId(req.params.id, 'ID hutang');

  const updatedDebt = await sequelize.transaction(async (t) => {
    const debt = await Debt.findOne({
      where: {
        id: debtId,
        user_id: req.user.id,
      },
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    if (!debt) {
      throw new AppError(404, 'Data hutang tidak ditemukan.');
    }

    const updates = {};

    if (req.body.due_date !== undefined) {
      const dueDate = typeof req.body.due_date === 'string' ? req.body.due_date.trim() : '';
      if (!isValidDateString(dueDate)) {
        throw new AppError(400, 'Tanggal pelunasan (due_date) wajib menggunakan format YYYY-MM-DD.');
      }
      updates.due_date = dueDate;
    }

    if (req.body.initial_amount !== undefined) {
      const newInitialAmount = roundMoney(req.body.initial_amount);
      if (!Number.isFinite(newInitialAmount) || newInitialAmount <= 0) {
        throw new AppError(400, 'Nominal hutang awal harus berupa angka lebih dari 0.');
      }

      const totalPaidRaw = await Payment.sum('amount_paid', {
        where: { debt_id: debt.id },
        transaction: t,
      });
      const totalPaid = roundMoney(totalPaidRaw || 0);

      if (newInitialAmount < totalPaid) {
        throw new AppError(
          400,
          `Nominal hutang awal tidak boleh lebih kecil dari total pembayaran yang sudah masuk (${totalPaid}).`
        );
      }

      const remainingAmount = roundMoney(newInitialAmount - totalPaid);
      updates.initial_amount = newInitialAmount;
      updates.remaining_amount = remainingAmount;
      updates.status = remainingAmount === 0 ? 'LUNAS' : 'BELUM_LUNAS';
    }

    if (Object.keys(updates).length === 0) {
      throw new AppError(400, 'Tidak ada data yang diperbarui.');
    }

    await debt.update(updates, { transaction: t });

    return Debt.findByPk(debt.id, {
      include: [
        {
          model: Contact,
          as: 'contact',
          attributes: ['id', 'name', 'address', 'phone_number'],
        },
      ],
      transaction: t,
    });
  });

  return sendSuccess(res, 200, 'Data hutang berhasil diperbarui.', formatDebt(updatedDebt));
};

const deleteDebt = async (req, res) => {
  const debtId = parsePositiveId(req.params.id, 'ID hutang');

  const debt = await Debt.findOne({
    where: {
      id: debtId,
      user_id: req.user.id,
    },
  });

  if (!debt) {
    throw new AppError(404, 'Data hutang tidak ditemukan.');
  }

  await debt.destroy();

  return sendSuccess(res, 200, 'Data hutang beserta riwayat cicilannya berhasil dihapus.');
};

module.exports = {
  getDebts,
  getDebtById,
  createDebt,
  updateDebt,
  deleteDebt,
};
