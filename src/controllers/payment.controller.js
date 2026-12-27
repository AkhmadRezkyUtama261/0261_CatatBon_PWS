const { Op } = require('sequelize');
const { sequelize, Payment, Debt, Contact } = require('../models');
const { AppError, sendSuccess, roundMoney } = require('../utils/response');
const { getTodayDateString, isValidDateString } = require('../utils/date');

const { parsePositiveId } = require('../utils/validators');

const formatPayment = (payment) => {
  const json = typeof payment.toJSON === 'function' ? payment.toJSON() : payment;
  return {
    ...json,
    amount_paid: Number(json.amount_paid),
  };
};

const recalculateDebtBalance = async (debt, transaction) => {
  const totalPaidRaw = await Payment.sum('amount_paid', {
    where: { debt_id: debt.id },
    transaction,
  });
  const totalPaid = roundMoney(totalPaidRaw || 0);
  const initialAmount = roundMoney(debt.initial_amount);
  const remainingAmount = roundMoney(initialAmount - totalPaid);

  if (remainingAmount < 0) {
    throw new AppError(
      400,
      'Total pembayaran cicilan tidak boleh melebihi nominal awal hutang.'
    );
  }

  const newStatus = remainingAmount === 0 ? 'LUNAS' : 'BELUM_LUNAS';

  await debt.update(
    {
      remaining_amount: remainingAmount,
      status: newStatus,
    },
    { transaction }
  );

  return {
    id: debt.id,
    initial_amount: initialAmount,
    total_paid: totalPaid,
    remaining_amount: remainingAmount,
    status: newStatus,
  };
};

const getPayments = async (req, res) => {
  const debtIdParam = req.query.debt_id;
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

  const where = {};
  if (debtIdParam !== undefined && debtIdParam !== '') {
    where.debt_id = parsePositiveId(debtIdParam, 'debt_id');
  }

  if (search) {
    const orConditions = [{ notes: { [Op.iLike]: `%${search}%` } }];
    if (isValidDateString(search)) {
      orConditions.push({ payment_date: search });
    }
    const numericSearch = Number(search);
    if (Number.isFinite(numericSearch) && numericSearch > 0) {
      orConditions.push({ amount_paid: numericSearch });
    }
    where[Op.or] = orConditions;
  }

  const payments = await Payment.findAll({
    where,
    include: [
      {
        model: Debt,
        as: 'debt',
        where: { user_id: req.user.id },
        attributes: ['id', 'contact_id', 'initial_amount', 'remaining_amount', 'due_date', 'status'],
        include: [
          {
            model: Contact,
            as: 'contact',
            attributes: ['id', 'name', 'phone_number'],
          },
        ],
      },
    ],
    order: [
      ['payment_date', 'DESC'],
      ['created_at', 'DESC'],
    ],
  });

  const data = payments.map((payment) => {
    const formatted = formatPayment(payment);
    if (formatted.debt) {
      formatted.debt = {
        ...formatted.debt,
        initial_amount: Number(formatted.debt.initial_amount),
        remaining_amount: Number(formatted.debt.remaining_amount),
      };
    }
    return formatted;
  });

  return sendSuccess(res, 200, 'Riwayat pembayaran cicilan berhasil diambil.', data);
};

const createPayment = async (req, res) => {
  const debtId = parsePositiveId(req.body.debt_id, 'debt_id');
  const amountPaid = roundMoney(req.body.amount_paid);
  const paymentDate =
    req.body.payment_date !== undefined && req.body.payment_date !== ''
      ? String(req.body.payment_date).trim()
      : getTodayDateString();
  const notes =
    typeof req.body.notes === 'string' && req.body.notes.trim() !== ''
      ? req.body.notes.trim()
      : null;

  if (!Number.isFinite(amountPaid) || amountPaid <= 0) {
    throw new AppError(400, 'Nominal pembayaran harus lebih dari 0.');
  }

  if (!isValidDateString(paymentDate)) {
    throw new AppError(400, 'Tanggal pembayaran (payment_date) harus berformat YYYY-MM-DD.');
  }

  if (notes && notes.length > 255) {
    throw new AppError(400, 'Catatan pembayaran maksimal 255 karakter.');
  }

  const result = await sequelize.transaction(async (t) => {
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

    const currentRemaining = roundMoney(debt.remaining_amount);
    if (debt.status === 'LUNAS' || currentRemaining <= 0) {
      throw new AppError(400, 'Hutang ini sudah lunas dan tidak dapat ditambahkan cicilan baru.');
    }

    if (amountPaid > currentRemaining) {
      throw new AppError(
        400,
        `Nominal pembayaran (${amountPaid}) melebihi sisa hutang saat ini (${currentRemaining}).`
      );
    }

    const payment = await Payment.create(
      {
        debt_id: debt.id,
        amount_paid: amountPaid,
        payment_date: paymentDate,
        notes,
      },
      { transaction: t }
    );

    const updatedDebt = await recalculateDebtBalance(debt, t);

    return {
      payment: formatPayment(payment),
      debt: updatedDebt,
    };
  });

  const message =
    result.debt.status === 'LUNAS'
      ? 'Pembayaran dicatat dan hutang telah LUNAS.'
      : 'Pembayaran cicilan berhasil dicatat.';

  return sendSuccess(res, 201, message, result);
};

const updatePayment = async (req, res) => {
  const paymentId = parsePositiveId(req.params.id, 'ID pembayaran');

  const result = await sequelize.transaction(async (t) => {
    const payment = await Payment.findByPk(paymentId, {
      include: [
        {
          model: Debt,
          as: 'debt',
          where: { user_id: req.user.id },
        },
      ],
      transaction: t,
    });

    if (!payment) {
      throw new AppError(404, 'Data pembayaran tidak ditemukan.');
    }

    const debt = await Debt.findOne({
      where: {
        id: payment.debt_id,
        user_id: req.user.id,
      },
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    const updates = {};

    if (req.body.amount_paid !== undefined) {
      const amountPaid = roundMoney(req.body.amount_paid);
      if (!Number.isFinite(amountPaid) || amountPaid <= 0) {
        throw new AppError(400, 'Nominal pembayaran harus lebih dari 0.');
      }
      updates.amount_paid = amountPaid;
    }

    if (req.body.payment_date !== undefined) {
      const paymentDate = String(req.body.payment_date).trim();
      if (!isValidDateString(paymentDate)) {
        throw new AppError(400, 'Tanggal pembayaran (payment_date) harus berformat YYYY-MM-DD.');
      }
      updates.payment_date = paymentDate;
    }

    if (req.body.notes !== undefined) {
      const notes =
        typeof req.body.notes === 'string' && req.body.notes.trim() !== ''
          ? req.body.notes.trim()
          : null;
      if (notes && notes.length > 255) {
        throw new AppError(400, 'Catatan pembayaran maksimal 255 karakter.');
      }
      updates.notes = notes;
    }

    if (Object.keys(updates).length === 0) {
      throw new AppError(400, 'Tidak ada data pembayaran yang diperbarui.');
    }

    await payment.update(updates, { transaction: t });
    const updatedDebt = await recalculateDebtBalance(debt, t);

    return {
      payment: formatPayment(payment),
      debt: updatedDebt,
    };
  });

  return sendSuccess(
    res,
    200,
    'Pembayaran berhasil diperbarui dan sisa hutang telah dihitung ulang.',
    result
  );
};

const deletePayment = async (req, res) => {
  const paymentId = parsePositiveId(req.params.id, 'ID pembayaran');

  const updatedDebt = await sequelize.transaction(async (t) => {
    const payment = await Payment.findByPk(paymentId, {
      include: [
        {
          model: Debt,
          as: 'debt',
          where: { user_id: req.user.id },
        },
      ],
      transaction: t,
    });

    if (!payment) {
      throw new AppError(404, 'Data pembayaran tidak ditemukan.');
    }

    const debt = await Debt.findOne({
      where: {
        id: payment.debt_id,
        user_id: req.user.id,
      },
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    await payment.destroy({ transaction: t });

    return recalculateDebtBalance(debt, t);
  });

  return sendSuccess(
    res,
    200,
    'Pembayaran berhasil dihapus dan sisa hutang telah dihitung ulang.',
    { debt: updatedDebt }
  );
};


const getPaymentById = async (req, res) => {
  const paymentId = parsePositiveId(req.params.id, 'ID pembayaran');

  const payment = await Payment.findByPk(paymentId, {
    include: [
      {
        model: Debt,
        as: 'debt',
        where: { user_id: req.user.id },
        attributes: ['id', 'contact_id', 'initial_amount', 'remaining_amount', 'due_date', 'status'],
        include: [
          {
            model: Contact,
            as: 'contact',
            attributes: ['id', 'name', 'phone_number'],
          },
        ],
      },
    ],
  });

  if (!payment) {
    throw new AppError(404, 'Data pembayaran tidak ditemukan.');
  }

  const formatted = formatPayment(payment);
  if (formatted.debt) {
    formatted.debt = {
      ...formatted.debt,
      initial_amount: Number(formatted.debt.initial_amount),
      remaining_amount: Number(formatted.debt.remaining_amount),
    };
  }

  return sendSuccess(res, 200, 'Detail pembayaran cicilan berhasil diambil.', formatted);
};

module.exports = {
  getPayments,
  getPaymentById,
  createPayment,
  updatePayment,
  deletePayment,
};
