const { AppError } = require('./response');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const parsePositiveId = (rawId, label = 'ID') => {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, `${label} harus berupa bilangan bulat positif.`);
  }
  return id;
};

const isValidEmail = (email) =>
  typeof email === 'string' && EMAIL_REGEX.test(email) && email.length <= 150;

const parseTrimmedString = (value) =>
  typeof value === 'string' ? value.trim() : '';

module.exports = {
  EMAIL_REGEX,
  parsePositiveId,
  isValidEmail,
  parseTrimmedString,
};