const authSecurity = [{ bearerAuth: [] }];
const idParam = {
  name: 'id',
  in: 'path',
  required: true,
  schema: { type: 'integer', example: 2 },
};

module.exports = {
  '/api/admin/users': {
    get: {
      tags: ['Admin'],
      summary: 'Ambil daftar seluruh pengguna (Khusus ADMIN)',
      security: authSecurity,
      parameters: [
        { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Cari nama atau email' },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['PENDING', 'ACTIVE', 'FROZEN'] } },
        { name: 'role', in: 'query', schema: { type: 'string', enum: ['USER', 'ADMIN'] } },
      ],
      responses: { 200: { description: 'Daftar pengguna' }, 403: { description: 'Khusus Admin' } },
    },
    post: {
      tags: ['Admin'],
      summary: 'Buat akun pengguna atau Admin baru (Khusus ADMIN)',
      security: authSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['name', 'email', 'password'],
              properties: {
                name: { type: 'string', example: 'Pengguna Baru' },
                email: { type: 'string', format: 'email', example: 'user@catatbon.com' },
                password: { type: 'string', example: 'password123' },
                role: { type: 'string', enum: ['USER', 'ADMIN'], default: 'USER' },
                status: { type: 'string', enum: ['PENDING', 'ACTIVE', 'FROZEN'], default: 'ACTIVE' },
              },
            },
          },
        },
      },
      responses: { 201: { description: 'Akun berhasil dibuat' }, 409: { description: 'Email sudah terdaftar' } },
    },
  },
  '/api/admin/users/{id}': {
    get: {
      tags: ['Admin'],
      summary: 'Ambil detail pengguna berdasarkan ID',
      security: authSecurity,
      parameters: [idParam],
      responses: { 200: { description: 'Detail pengguna' }, 404: { description: 'Tidak ditemukan' } },
    },
    put: {
      tags: ['Admin'],
      summary: 'Perbarui data akun pengguna (nama, email, role, status, atau password opsional)',
      security: authSecurity,
      parameters: [idParam],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                name: { type: 'string', example: 'Pengguna Diperbarui' },
                email: { type: 'string', format: 'email', example: 'user.baru@catatbon.com' },
                password: { type: 'string', minLength: 6, example: 'passwordbaru123' },
                role: { type: 'string', enum: ['USER', 'ADMIN'] },
                status: { type: 'string', enum: ['PENDING', 'ACTIVE', 'FROZEN'] },
              },
            },
          },
        },
      },
      responses: {
        200: { description: 'Akun pengguna berhasil diperbarui' },
        400: { description: 'Validasi gagal atau mencoba menonaktifkan akun sendiri' },
        404: { description: 'Pengguna tidak ditemukan' },
        409: { description: 'Email sudah digunakan' },
      },
    },
    delete: {
      tags: ['Admin'],
      summary: 'Hapus akun pengguna (Admin tidak bisa menghapus akun sendiri)',
      security: authSecurity,
      parameters: [idParam],
      responses: { 200: { description: 'Akun dihapus' }, 400: { description: 'Tidak bisa hapus diri sendiri' } },
    },
  },
  '/api/admin/users/{id}/verify': {
    patch: {
      tags: ['Admin'],
      summary: 'Verifikasi akun pengguna dari PENDING menjadi ACTIVE',
      security: authSecurity,
      parameters: [idParam],
      responses: { 200: { description: 'Akun diverifikasi menjadi ACTIVE' } },
    },
  },
  '/api/admin/users/{id}/freeze': {
    patch: {
      tags: ['Admin'],
      summary: 'Bekukan akun pengguna menjadi FROZEN dan hapus refresh token',
      security: authSecurity,
      parameters: [idParam],
      responses: { 200: { description: 'Akun dibekukan' } },
    },
  },
  '/api/admin/users/{id}/activate': {
    patch: {
      tags: ['Admin'],
      summary: 'Aktifkan kembali akun pengguna menjadi ACTIVE',
      security: authSecurity,
      parameters: [idParam],
      responses: { 200: { description: 'Akun diaktifkan kembali' } },
    },
  },
};