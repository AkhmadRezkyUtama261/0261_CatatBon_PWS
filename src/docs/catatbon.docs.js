const authSecurity = [{ bearerAuth: [] }];
const idParam = {
  name: 'id',
  in: 'path',
  required: true,
  schema: { type: 'integer', example: 1 },
};

module.exports = {
  '/api/contacts': {
    get: {
      tags: ['Contacts'],
      summary: 'Ambil daftar kontak penghutang milik pengguna',
      security: authSecurity,
      parameters: [
        { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Cari nama atau nomor telepon' },
      ],
      responses: { 200: { description: 'Daftar kontak berhasil diambil' } },
    },
    post: {
      tags: ['Contacts'],
      summary: 'Tambah kontak penghutang baru',
      security: authSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['name', 'address', 'phone_number'],
              properties: {
                name: { type: 'string', example: 'Andi Wijaya' },
                address: { type: 'string', example: 'Jl. Kaliurang Km 5, Yogyakarta' },
                phone_number: { type: 'string', example: '081234567890' },
              },
            },
          },
        },
      },
      responses: { 201: { description: 'Kontak berhasil ditambahkan' }, 400: { description: 'Validasi gagal' } },
    },
  },
  '/api/contacts/{id}': {
    get: {
      tags: ['Contacts'],
      summary: 'Ambil detail kontak berdasarkan ID',
      security: authSecurity,
      parameters: [idParam],
      responses: { 200: { description: 'Detail kontak' }, 404: { description: 'Kontak tidak ditemukan' } },
    },
    put: {
      tags: ['Contacts'],
      summary: 'Perbarui data kontak penghutang',
      security: authSecurity,
      parameters: [idParam],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                name: { type: 'string', example: 'Andi Wijaya Update' },
                address: { type: 'string', example: 'Jl. Sudirman No. 12' },
                phone_number: { type: 'string', example: '081299998888' },
              },
            },
          },
        },
      },
      responses: { 200: { description: 'Kontak berhasil diperbarui' }, 404: { description: 'Kontak tidak ditemukan' } },
    },
    delete: {
      tags: ['Contacts'],
      summary: 'Hapus kontak penghutang (ditolak 409 jika masih punya hutang)',
      security: authSecurity,
      parameters: [idParam],
      responses: { 200: { description: 'Kontak dihapus' }, 409: { description: 'Kontak masih memiliki hutang terkait' } },
    },
  },
  '/api/debts': {
    get: {
      tags: ['Debts'],
      summary: 'Ambil daftar penghutang beserta deteksi lewat dari batas',
      security: authSecurity,
      parameters: [
        { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Cari nama/nomor kontak' },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['BELUM_LUNAS', 'LUNAS'] } },
        { name: 'overdue', in: 'query', schema: { type: 'boolean' }, description: 'Filter hutang lewat jatuh tempo' },
      ],
      responses: { 200: { description: 'Daftar penghutang berhasil diambil' } },
    },
    post: {
      tags: ['Debts'],
      summary: 'Tambah catatan penghutang baru',
      security: authSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['contact_id', 'initial_amount', 'due_date'],
              properties: {
                contact_id: { type: 'integer', example: 1 },
                initial_amount: { type: 'number', example: 500000 },
                due_date: { type: 'string', format: 'date', example: '2026-12-31' },
              },
            },
          },
        },
      },
      responses: { 201: { description: 'Data penghutang ditambahkan' }, 400: { description: 'Validasi gagal' } },
    },
  },
  '/api/debts/{id}': {
    get: {
      tags: ['Debts'],
      summary: 'Ambil detail penghutang beserta kontak & riwayat cicilan',
      security: authSecurity,
      parameters: [idParam],
      responses: { 200: { description: 'Detail penghutang' }, 404: { description: 'Data hutang tidak ditemukan' } },
    },
    put: {
      tags: ['Debts'],
      summary: 'Perbarui nominal awal atau tanggal jatuh tempo hutang',
      security: authSecurity,
      parameters: [idParam],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                initial_amount: { type: 'number', example: 600000 },
                due_date: { type: 'string', format: 'date', example: '2027-01-15' },
              },
            },
          },
        },
      },
      responses: { 200: { description: 'Data hutang diperbarui' }, 400: { description: 'Validasi gagal' } },
    },
    delete: {
      tags: ['Debts'],
      summary: 'Hapus data hutang beserta riwayat cicilannya',
      security: authSecurity,
      parameters: [idParam],
      responses: { 200: { description: 'Data hutang dihapus' } },
    },
  },
  '/api/payments': {
    get: {
      tags: ['Payments'],
      summary: 'Ambil riwayat pembayaran cicilan',
      security: authSecurity,
      parameters: [
        { name: 'debt_id', in: 'query', schema: { type: 'integer' } },
        { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Cari catatan atau tanggal YYYY-MM-DD' },
      ],
      responses: { 200: { description: 'Riwayat cicilan diambil' } },
    },
    post: {
      tags: ['Payments'],
      summary: 'Catat pembayaran cicilan (Hutang Dibayar) secara atomik',
      security: authSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['debt_id', 'amount_paid'],
              properties: {
                debt_id: { type: 'integer', example: 1 },
                amount_paid: { type: 'number', example: 100000 },
                payment_date: { type: 'string', format: 'date', example: '2026-12-27' },
                notes: { type: 'string', example: 'Transfer BCA' },
              },
            },
          },
        },
      },
      responses: { 201: { description: 'Pembayaran dicatat, sisa hutang berkurang / LUNAS' }, 400: { description: 'Nominal tidak valid / melebihi sisa' } },
    },
  },
  '/api/payments/{id}': {
    get: {
      tags: ['Payments'],
      summary: 'Ambil detail cicilan pembayaran berdasarkan ID',
      security: authSecurity,
      parameters: [idParam],
      responses: { 200: { description: 'Detail pembayaran' }, 404: { description: 'Tidak ditemukan' } },
    },
    put: {
      tags: ['Payments'],
      summary: 'Perbarui pembayaran cicilan & hitung ulang sisa hutang',
      security: authSecurity,
      parameters: [idParam],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                amount_paid: { type: 'number', example: 150000 },
                payment_date: { type: 'string', format: 'date', example: '2026-12-27' },
                notes: { type: 'string', example: 'Revisi nominal transfer' },
              },
            },
          },
        },
      },
      responses: { 200: { description: 'Pembayaran diperbarui' }, 400: { description: 'Melebihi nominal hutang awal' } },
    },
    delete: {
      tags: ['Payments'],
      summary: 'Hapus cicilan pembayaran & hitung ulang sisa hutang',
      security: authSecurity,
      parameters: [idParam],
      responses: { 200: { description: 'Pembayaran dihapus' } },
    },
  },
};