const { Debt } = require('../models');
const { sendSuccess, roundMoney } = require('../utils/response');
const { getTodayDateString, isDebtOverdue } = require('../utils/date');

const getDashboardSummary = async (req, res) => {
  const today = getTodayDateString();

  const debts = await Debt.findAll({
    where: { user_id: req.user.id },
    attributes: ['contact_id', 'initial_amount', 'remaining_amount', 'due_date', 'status'],
  });

  const activeDebtorIds = new Set();
  let totalRemainingDebt = 0;
  let totalInitialDebt = 0;
  let totalPaidDebt = 0;

  let belumLunasCount = 0;
  let belumLunasAmount = 0;
  let lunasCount = 0;
  let lunasAmount = 0;
  let overdueCount = 0;
  let overdueAmount = 0;

  for (const debt of debts) {
    const initialAmount = Number(debt.initial_amount);
    const remainingAmount = Number(debt.remaining_amount);
    const paidAmount = roundMoney(initialAmount - remainingAmount);

    totalInitialDebt = roundMoney(totalInitialDebt + initialAmount);
    totalPaidDebt = roundMoney(totalPaidDebt + paidAmount);

    if (debt.status === 'LUNAS') {
      lunasCount += 1;
      lunasAmount = roundMoney(lunasAmount + initialAmount);
    } else {
      activeDebtorIds.add(debt.contact_id);
      totalRemainingDebt = roundMoney(totalRemainingDebt + remainingAmount);
      belumLunasCount += 1;
      belumLunasAmount = roundMoney(belumLunasAmount + remainingAmount);

      if (isDebtOverdue(debt.due_date, debt.status, today)) {
        overdueCount += 1;
        overdueAmount = roundMoney(overdueAmount + remainingAmount);
      }
    }
  }

  return sendSuccess(res, 200, 'Ringkasan dashboard berhasil diambil.', {
    as_of_date: today,
    total_active_debtors: activeDebtorIds.size,
    total_remaining_debt: totalRemainingDebt,
    total_initial_debt: totalInitialDebt,
    total_collected: totalPaidDebt,
    total_debts_count: debts.length,
    breakdown: {
      belum_lunas: {
        count: belumLunasCount,
        amount: belumLunasAmount,
      },
      lunas: {
        count: lunasCount,
        amount: lunasAmount,
      },
      overdue: {
        count: overdueCount,
        amount: overdueAmount,
      },
    },
  });
};

module.exports = {
  getDashboardSummary,
};
