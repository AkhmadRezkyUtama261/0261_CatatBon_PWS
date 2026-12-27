const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const getTodayDateString = () => {
  const now = new Date();
  const offsetMs = 7 * 60 * 60 * 1000; // WIB (UTC+7)
  const wibDate = new Date(now.getTime() + offsetMs);
  return wibDate.toISOString().slice(0, 10);
};

const isValidDateString = (value) => {
  if (typeof value !== 'string' || !DATE_REGEX.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

const isDebtOverdue = (dueDate, status, today = getTodayDateString()) => {
  if (status === 'LUNAS') {
    return false;
  }
  return Boolean(dueDate && dueDate < today);
};

module.exports = {
  getTodayDateString,
  isValidDateString,
  isDebtOverdue,
};
