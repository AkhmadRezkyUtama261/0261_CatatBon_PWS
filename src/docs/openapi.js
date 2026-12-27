const schemas = require('./schemas');
const authDocs = require('./auth.docs');
const catatbonDocs = require('./catatbon.docs');
const adminDocs = require('./admin.docs');

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'CatatBon REST API Documentation',
    version: '1.0.0',
    description:
      'Dokumentasi resmi REST API CatatBon (Manajemen Daftar Penghutang & Cicilan Pribadi) menggunakan Express.js, Sequelize ORM, PostgreSQL Supabase, dan autentikasi JWT Bearer Token.',
  },
  servers: [
    {
      url: '/',
      description: 'Server Aktif (Lokal / Vercel Deployment)',
    },
  ],
  tags: [
    { name: 'System', description: 'Status kesehatan API' },
    { name: 'Auth', description: 'Registrasi, login, refresh token, dan profil pengguna' },
    { name: 'Dashboard', description: 'Ringkasan metrik dan grafik penghutang' },
    { name: 'Contacts', description: 'CRUDS kontak penghutang' },
    { name: 'Debts', description: 'CRUDS data penghutang dan deteksi jatuh tempo' },
    { name: 'Payments', description: 'CRUDS cicilan pembayaran (Hutang Dibayar)' },
    { name: 'Admin', description: 'Manajemen verifikasi, pembekuan, dan akun pengguna (Khusus ADMIN)' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Masukkan JWT Access Token yang diperoleh dari endpoint POST /api/auth/login',
      },
    },
    schemas,
  },
  paths: {
    ...authDocs,
    ...catatbonDocs,
    ...adminDocs,
  },
};