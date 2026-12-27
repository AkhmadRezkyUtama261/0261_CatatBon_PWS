# CatatBon Backend API (PWS 2026)

REST API Backend untuk aplikasi mobile Android **CatatBon** (pencatatan daftar penghutang dan cicilan pribadi).

## Teknologi
- **Runtime & Framework:** Node.js, Express.js 5
- **Database & ORM:** PostgreSQL (Supabase Cloud), Sequelize ORM (`pg`, `pg-hstore`)
- **Keamanan & Autentikasi:** JWT (Access Token & Refresh Token), `bcryptjs`, Role-Based Access Control (`USER`, `ADMIN`), Helmet, CORS
- **Konfigurasi:** `dotenv`

## Struktur Folder
```text
src/
├── config/       # Loader env, koneksi Sequelize, konfigurasi sequelize-cli
├── models/       # Model users, contacts, debts, payments & asosiasi relasi
├── migrations/   # Skrip migrasi tabel PostgreSQL Supabase
├── seeders/      # Seeder akun Admin awal
├── utils/        # Helper JWT, respons JSON standar, utilitas tanggal
├── middleware/   # Middleware autentikasi, otorisasi role, error handler
├── controllers/  # Logika bisnis setiap modul fitur
├── routes/       # Definisi endpoint Express
├── app.js        # Konfigurasi aplikasi Express
└── server.js     # Entrypoint server
```

## Entitas Database
1. `users` — akun pengguna (`role`: `USER`/`ADMIN`, `status`: `PENDING`/`ACTIVE`/`FROZEN`)
2. `contacts` — data diri kontak penghutang milik pengguna
3. `debts` — catatan nominal hutang, sisa hutang, jatuh tempo, dan status (`BELUM_LUNAS`/`LUNAS`)
4. `payments` — riwayat cicilan / pembayaran (`Hutang Dibayar`)

## Endpoint Utama (Tahap 1)
### Health Check
- `GET /` — Informasi dasar API
- `GET /health` — Status kesehatan server

### Autentikasi (`/api/auth`)
- `POST /api/auth/register` — Registrasi akun baru (`status: PENDING`)
- `POST /api/auth/login` — Login & penerbitan Access + Refresh Token
- `POST /api/auth/refresh` — Perbarui token akses dengan Refresh Token
- `POST /api/auth/logout` — Logout dan hapus Refresh Token (protected)
- `GET /api/auth/me` — Profil pengguna aktif (protected)

### Dashboard (`/api/dashboard`)
- `GET /api/dashboard/summary` — Jumlah penghutang aktif, total sisa hutang, dan breakdown grafik

### Kontak Penghutang (`/api/contacts`) — CRUDS
- `GET /api/contacts?search=`
- `GET /api/contacts/:id`
- `POST /api/contacts`
- `PUT /api/contacts/:id`
- `DELETE /api/contacts/:id` *(ditolak 409 jika masih memiliki hutang terkait)*

### Data Penghutang (`/api/debts`) — CRUDS
- `GET /api/debts?search=&status=&overdue=`
- `GET /api/debts/:id`
- `POST /api/debts`
- `PUT /api/debts/:id`
- `DELETE /api/debts/:id`

### Pembayaran Cicilan (`/api/payments`) — CRUDS
- `GET /api/payments?debt_id=&search=`
- `POST /api/payments` *(transaksi atomik, auto-update status `LUNAS`)*
- `PUT /api/payments/:id` *(hitung ulang sisa hutang dalam transaksi)*
- `DELETE /api/payments/:id` *(hitung ulang sisa hutang dalam transaksi)*

### Admin Manajemen Pengguna (`/api/admin/users`) — Khusus `ADMIN`
- `GET /api/admin/users?search=&status=&role=`
- `GET /api/admin/users/:id`
- `POST /api/admin/users`
- `PATCH /api/admin/users/:id/verify` (`PENDING` → `ACTIVE`)
- `PATCH /api/admin/users/:id/freeze` (`ACTIVE` → `FROZEN`)
- `PATCH /api/admin/users/:id/activate` (`FROZEN`/`PENDING` → `ACTIVE`)
- `DELETE /api/admin/users/:id`

## Cara Menjalankan & Setup Database
1. Salin `.env.example` menjadi `.env`, lalu isi `DATABASE_URL` (Session Pooler Supabase), `DB_SSL=true`, `JWT_ACCESS_SECRET`, dan `JWT_REFRESH_SECRET`.
2. Jalankan `npm install`.
3. Jalankan migrasi tabel ke Supabase:
   ```bash
   npm run db:migrate
   ```
4. Jalankan seeder akun Admin awal:
   ```bash
   npm run db:seed
   ```
   *(Default Admin: `admin@catatbon.com` / `Admin123!`, dapat diubah via `SEED_ADMIN_*` atau setelah login.)*
5. Jalankan `npm run dev` untuk mode development atau `npm start` untuk production.

## Progress Pengembangan (Bertahap)
- [x] Commit 1: Perbaiki `.gitignore`, hapus tracking `node_modules`, tambah `.env.example` dan `.sequelizerc`
- [x] Commit 2: Tambahkan dependensi Sequelize, PostgreSQL, JWT, bcrypt, helmet, cors, dan skrip npm
- [x] Commit 3: Konfigurasi koneksi Sequelize ke Cloud PostgreSQL Supabase
- [x] Commit 4: Model Sequelize dan relasi entitas `users`, `contacts`, `debts`, `payments`
- [x] Commit 5: Utilitas JWT, respons JSON, tanggal, middleware autentikasi/role, dan error handler
- [x] Commit 6: Fitur autentikasi (`register`, `login`, `refresh`, `logout`, `me`)
- [x] Commit 7: Endpoint CRUDS manajemen kontak penghutang
- [x] Commit 8: Endpoint CRUDS data penghutang beserta deteksi `"lewat dari batas"`
- [x] Commit 9: Endpoint CRUDS cicilan pembayaran dengan transaksi & ringkasan dashboard
- [x] Commit 10: Endpoint admin, konfigurasi Express app/server, dan README tahap awal
- [x] Commit 11: Bersihkan UTF-8 BOM pada seluruh file konfigurasi dan source code backend
- [x] Commit 12: Tambahkan migrasi Sequelize untuk tabel `users`, `contacts`, `debts`, dan `payments`
- [x] Commit 13: Tambahkan seeder akun Admin awal, eksekusi ke Supabase PostgreSQL, dan update README

### Rencana Tahap Selanjutnya (Backend Tahap 2)
- Dokumentasi interaktif Swagger / OpenAPI (`/api-docs`) dengan skema Bearer Auth
- Uji seluruh endpoint langsung dengan Postman terhadap database Supabase
- Konfigurasi deployment Vercel (`vercel.json`) & pengujian endpoint publik