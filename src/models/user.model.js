const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const User = sequelize.define(
  'User',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING(150),
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true,
      },
    },
    password_hash: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    role: {
      type: DataTypes.STRING(10),
      allowNull: false,
      defaultValue: 'USER',
      validate: {
        isIn: [['USER', 'ADMIN']],
      },
    },
    status: {
      type: DataTypes.STRING(10),
      allowNull: false,
      defaultValue: 'PENDING',
      validate: {
        isIn: [['PENDING', 'ACTIVE', 'FROZEN']],
      },
    },
    refresh_token: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: 'users',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    underscored: true,
    defaultScope: {
      attributes: { exclude: ['password_hash', 'refresh_token'] },
    },
    scopes: {
      withSecrets: {
        attributes: { include: ['password_hash', 'refresh_token'] },
      },
    },
  }
);

module.exports = User;
