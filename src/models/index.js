const { Sequelize } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./user.model');
const Contact = require('./contact.model');
const Debt = require('./debt.model');
const Payment = require('./payment.model');

// Relasi: users (1) -- (0..N) contacts
User.hasMany(Contact, {
  foreignKey: 'user_id',
  as: 'contacts',
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});
Contact.belongsTo(User, {
  foreignKey: 'user_id',
  as: 'user',
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});

// Relasi: users (1) -- (0..N) debts
User.hasMany(Debt, {
  foreignKey: 'user_id',
  as: 'debts',
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});
Debt.belongsTo(User, {
  foreignKey: 'user_id',
  as: 'user',
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});

// Relasi: contacts (1) -- (0..N) debts
Contact.hasMany(Debt, {
  foreignKey: 'contact_id',
  as: 'debts',
  onDelete: 'RESTRICT',
  onUpdate: 'CASCADE',
});
Debt.belongsTo(Contact, {
  foreignKey: 'contact_id',
  as: 'contact',
  onDelete: 'RESTRICT',
  onUpdate: 'CASCADE',
});

// Relasi: debts (1) -- (0..N) payments
Debt.hasMany(Payment, {
  foreignKey: 'debt_id',
  as: 'payments',
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});
Payment.belongsTo(Debt, {
  foreignKey: 'debt_id',
  as: 'debt',
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});

module.exports = {
  sequelize,
  Sequelize,
  User,
  Contact,
  Debt,
  Payment,
};
