const errorResponse = {
  description: 'Terjadi kesalahan',
  content: {
    'application/json': {
      schema: { $ref: '#/components/schemas/ApiError' },
    },
  },
};

module.exports = {
  '/': {
    get: {
      tags: ['System'],
      summary: 'Informasi dasar CatatBon API',
      responses: { 200: { description: 'API berjalan normal' } },
    },
  },
  '/health': {
    get: {
      tags: ['System'],
      summary: 'Cek kesehatan server',
      responses: { 200: { description: 'Server sehat' } },
    },
  },
  '/api/auth/register': {
    post: {
      tags: ['Auth'],
      summary: 'Registrasi akun baru (status default PENDING)',
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['name', 'email', 'password'],
              properties: {
                name: { type: 'string', example: 'Budi Santoso' },
                email: { type: 'string', format: 'email', example: 'budi@example.com' },
                password: { type: 'string', minLength: 6, example: 'rahasia123' },
                confirm_password: { type: 'string', example: 'rahasia123' },
              },
            },
          },
        },
      },
      responses: {
        201: { description: 'Registrasi berhasil, menunggu verifikasi Admin' },
        400: errorResponse,
        409: errorResponse,
      },
    },
  },
  '/api/auth/login': {
    post: {
      tags: ['Auth'],
      summary: 'Login pengguna atau Admin dan terbitkan JWT Access + Refresh Token',
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['email', 'password'],
              properties: {
                email: { type: 'string', format: 'email', example: 'admin@catatbon.com' },
                password: { type: 'string', example: 'Admin123!' },
              },
            },
          },
        },
      },
      responses: {
        200: { description: 'Login berhasil' },
        401: errorResponse,
        403: errorResponse,
      },
    },
  },
  '/api/auth/refresh': {
    post: {
      tags: ['Auth'],
      summary: 'Perbarui Access Token & Refresh Token menggunakan Refresh Token',
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['refresh_token'],
              properties: {
                refresh_token: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIs...' },
              },
            },
          },
        },
      },
      responses: {
        200: { description: 'Token berhasil diperbarui' },
        401: errorResponse,
        403: errorResponse,
      },
    },
  },
  '/api/auth/logout': {
    post: {
      tags: ['Auth'],
      summary: 'Logout pengguna dan hapus Refresh Token aktif',
      security: [{ bearerAuth: [] }],
      responses: { 200: { description: 'Logout berhasil' }, 401: errorResponse },
    },
  },
  '/api/auth/me': {
    get: {
      tags: ['Auth'],
      summary: 'Ambil profil pengguna yang sedang login',
      security: [{ bearerAuth: [] }],
      responses: { 200: { description: 'Profil pengguna berhasil diambil' }, 401: errorResponse },
    },
  },
  '/api/dashboard/summary': {
    get: {
      tags: ['Dashboard'],
      summary: 'Ambil ringkasan penghutang aktif, total sisa hutang, dan data grafik',
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'Ringkasan dashboard',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string' },
                  data: { $ref: '#/components/schemas/DashboardSummary' },
                },
              },
            },
          },
        },
        401: errorResponse,
      },
    },
  },
};