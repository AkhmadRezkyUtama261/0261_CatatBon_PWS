module.exports = {
  ApiError: {
    type: 'object',
    properties: {
      success: { type: 'boolean', example: false },
      message: { type: 'string', example: 'Data yang dikirim tidak valid.' },
      errors: {
        type: 'array',
        nullable: true,
        items: {
          type: 'object',
          properties: {
            field: { type: 'string' },
            message: { type: 'string' },
          },
        },
      },
    },
  },
  User: {
    type: 'object',
    properties: {
      id: { type: 'integer', example: 1 },
      name: { type: 'string', example: 'Budi Santoso' },
      email: { type: 'string', format: 'email', example: 'budi@example.com' },
      role: { type: 'string', enum: ['USER', 'ADMIN'], example: 'USER' },
      status: { type: 'string', enum: ['PENDING', 'ACTIVE', 'FROZEN'], example: 'ACTIVE' },
      created_at: { type: 'string', format: 'date-time' },
    },
  },
  Contact: {
    type: 'object',
    properties: {
      id: { type: 'integer', example: 1 },
      user_id: { type: 'integer', example: 2 },
      name: { type: 'string', example: 'Andi Wijaya' },
      address: { type: 'string', example: 'Jl. Kaliurang Km 5, Yogyakarta' },
      phone_number: { type: 'string', example: '081234567890' },
      created_at: { type: 'string', format: 'date-time' },
    },
  },
  Payment: {
    type: 'object',
    properties: {
      id: { type: 'integer', example: 1 },
      debt_id: { type: 'integer', example: 1 },
      amount_paid: { type: 'number', example: 100000 },
      payment_date: { type: 'string', format: 'date', example: '2026-12-27' },
      notes: { type: 'string', nullable: true, example: 'Cicilan pertama' },
      created_at: { type: 'string', format: 'date-time' },
    },
  },
  Debt: {
    type: 'object',
    properties: {
      id: { type: 'integer', example: 1 },
      user_id: { type: 'integer', example: 2 },
      contact_id: { type: 'integer', example: 1 },
      initial_amount: { type: 'number', example: 500000 },
      remaining_amount: { type: 'number', example: 400000 },
      due_date: { type: 'string', format: 'date', example: '2026-12-31' },
      status: { type: 'string', enum: ['BELUM_LUNAS', 'LUNAS'], example: 'BELUM_LUNAS' },
      is_overdue: { type: 'boolean', example: false },
      overdue_label: { type: 'string', nullable: true, example: null },
      created_at: { type: 'string', format: 'date-time' },
      contact: { $ref: '#/components/schemas/Contact' },
    },
  },
  DashboardSummary: {
    type: 'object',
    properties: {
      as_of_date: { type: 'string', format: 'date', example: '2026-12-27' },
      total_active_debtors: { type: 'integer', example: 3 },
      total_remaining_debt: { type: 'number', example: 1250000 },
      total_initial_debt: { type: 'number', example: 1750000 },
      total_collected: { type: 'number', example: 500000 },
      total_debts_count: { type: 'integer', example: 4 },
      breakdown: {
        type: 'object',
        properties: {
          belum_lunas: {
            type: 'object',
            properties: {
              count: { type: 'integer', example: 3 },
              amount: { type: 'number', example: 1250000 },
            },
          },
          lunas: {
            type: 'object',
            properties: {
              count: { type: 'integer', example: 1 },
              amount: { type: 'number', example: 500000 },
            },
          },
          overdue: {
            type: 'object',
            properties: {
              count: { type: 'integer', example: 1 },
              amount: { type: 'number', example: 300000 },
            },
          },
        },
      },
    },
  },
};