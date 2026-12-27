'use strict';

const bcrypt = require('bcryptjs');

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || 'admin@catatbon.com';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Admin123!';
const ADMIN_NAME = process.env.SEED_ADMIN_NAME || 'Administrator CatatBon';

module.exports = {
  async up(queryInterface) {
    const existing = await queryInterface.rawSelect(
      'users',
      { where: { email: ADMIN_EMAIL } },
      ['id']
    );

    if (!existing) {
      const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
      await queryInterface.bulkInsert('users', [
        {
          name: ADMIN_NAME,
          email: ADMIN_EMAIL,
          password_hash: passwordHash,
          role: 'ADMIN',
          status: 'ACTIVE',
          refresh_token: null,
          created_at: new Date(),
        },
      ]);
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('users', { email: ADMIN_EMAIL }, {});
  },
};