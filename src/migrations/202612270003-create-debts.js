'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('debts', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      contact_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'contacts',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      initial_amount: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
      },
      remaining_amount: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
      },
      due_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      status: {
        type: Sequelize.STRING(15),
        allowNull: false,
        defaultValue: 'BELUM_LUNAS',
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('debts', ['user_id'], {
      name: 'idx_debts_user_id',
    });
    await queryInterface.addIndex('debts', ['contact_id'], {
      name: 'idx_debts_contact_id',
    });
    await queryInterface.addIndex('debts', ['status'], {
      name: 'idx_debts_status',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('debts');
  },
};