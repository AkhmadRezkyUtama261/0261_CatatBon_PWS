# CatatBon Backend API (PWS 2026)

REST API Backend untuk aplikasi mobile Android **CatatBon** (pencatatan daftar penghutang dan cicilan pribadi), dibangun dengan **Node.js**, **Express.js 5**, **Sequelize ORM**, **PostgreSQL (Supabase Cloud)**, **JWT**, **Swagger/OpenAPI**, dan ter-deploy online di **Vercel**.

## Link Produksi
- **Base URL API:** https://0261-catat-bon-pws.vercel.app
- **Health Check:** https://0261-catat-bon-pws.vercel.app/health
- **Swagger UI Interaktif:** https://0261-catat-bon-pws.vercel.app/api-docs
- **Spesifikasi OpenAPI JSON:** https://0261-catat-bon-pws.vercel.app/api-docs.json

## Teknologi
- **Runtime & Framework:** Node.js, Express.js 5
- **Database & ORM:** PostgreSQL (Supabase Cloud), Sequelize ORM (`pg`, `pg-hstore`)
- **Keamanan & Autentikasi:** JWT (Access Token & Refresh Token), `bcryptjs`, Role-Based Access Control (`USER`, `ADMIN`), Helmet, CORS
- **Dokumentasi API:** Swagger UI / OpenAPI 3.0.3 (`/api-docs` & `/api-docs.json`)
- **Deployment:** Vercel Serverless (`vercel.json` + `api/index.js`)

## Struktur Folder
```text
api/
└── index.js      # Entrypoint serverless Vercel
scripts/
└── test-api.js   # Pengujian otomatis end-to-end REST API terhadap Supabase
src/
├── config/       # Loader env, koneksi Sequelize (+ dialectModule pg & keepAlive), konfigurasi sequelize-cli
├── docs/         # Spesifikasi OpenAPI 3.0.3 & skema Swagger per modul
├── models/       # Model users, contacts, debts, payments & asosiasi relasi
├── migrations/   # Skrip migrasi tabel PostgreSQL Supabase
├── seeders/      # Seeder akun Admin awal
├── utils/        # Helper JWT, respons JSON standar, utilitas tanggal, validator terpusat
├── middleware/   # Middleware autentikasi, otorisasi role, logger HTTP, error handler
├── controllers/  # Logika bisnis setiap modul fitur
├── routes/       # Definisi endpoint Express
├── app.js        # Konfigurasi aplikasi Express & Swagger UI
└── server.js     # Entrypoint server lokal
```

## Entitas Database (Supabase PostgreSQL)
1. `users` — akun pengguna (`role`: `USER`/`ADMIN`, `status`: `PENDING`/`ACTIVE`/`FROZEN`)
2. `contacts` — data diri kontak penghutang milik pengguna (`user_id` `ON DELETE CASCADE`)
3. `debts` — catatan nominal hutang, sisa hutang, jatuh tempo, dan status (`BELUM_LUNAS`/`LUNAS`) (`contact_id` `ON DELETE RESTRICT`)
4. `payments` — riwayat cicilan / pembayaran (`Hutang Dibayar`) (`debt_id` `ON DELETE CASCADE`)

## Dokumentasi Swagger UI
Setelah server berjalan (lokal maupun Vercel), buka:
- **Swagger UI Interaktif:** `/api-docs`
- **Spesifikasi JSON OpenAPI:** `/api-docs.json`

Untuk menguji endpoint terproteksi di Swagger UI:
1. Jalankan `POST /api/auth/login` untuk mendapatkan `access_token`.
2. Klik tombol **Authorize** di kanan atas Swagger UI, lalu tempel `access_token` (tanpa kata `Bearer`).

## Ringkasan Endpoint
- **System:** `GET /`, `GET /health`
- **Auth (`/api/auth`):** `POST /register`, `POST /login`, `POST /refresh`, `POST /logout`, `GET /me`
- **Dashboard (`/api/dashboard`):** `GET /summary`
- **Contacts (`/api/contacts` - CRUDS):** `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id`
- **Debts (`/api/debts` - CRUDS):** `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id`
- **Payments (`/api/payments` - CRUDS):** `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id`
- **Admin (`/api/admin/users` - CRUDS):** `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `PATCH /:id/verify`, `PATCH /:id/freeze`, `PATCH /:id/activate`, `DELETE /:id`

## Cara Menjalankan Lokal
1. Salin `.env.example` menjadi `.env`, lalu isi `DATABASE_URL` (Session Pooler Supabase), `DB_SSL=true`, `JWT_ACCESS_SECRET`, dan `JWT_REFRESH_SECRET`.
2. Install dependensi: `npm install`
3. Jalankan migrasi & seeder Admin ke Supabase:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```
   *(Default Admin: `admin@catatbon.com` / `Admin123!`)*
4. Jalankan server: `npm run dev` atau `npm start`
5. Jalankan pengujian end-to-end otomatis: `npm run test:e2e`

## Update Progress Mingguan (PWS 2026)

| Week | Update Progress |
| :--- | :--- |
| **Week 9–10** | Inisialisasi repository `0261_CatatBon_PWS`, perbaikan `.gitignore`, setup Express & dependensi dasar |
| **Week 11** | Konfigurasi koneksi Sequelize PostgreSQL Supabase, 4 model & relasi, utilitas JWT, dan middleware |
| **Week 12** | Implementasi endpoint Auth, Dashboard, Contacts CRUDS, Debts CRUDS, Payments CRUDS (transaksi), Admin, migrasi & seeder Supabase |
| **Week 13** | Refactor validator terpusat, logger HTTP, detail payment, dokumentasi penuh Swagger `/api-docs`, konfigurasi Vercel (`vercel.json` + `api/index.js`), dan uji end-to-end API lulus |
| **Week 14** | Deploy produksi live di Vercel (`https://0261-catat-bon-pws.vercel.app`) & verifikasi Swagger UI + koneksi database Supabase |
| **Week 15** | Audit keselarasan SRS: perbaikan scope model `User`, penambahan endpoint `PUT /api/admin/users/:id`, pencarian nominal pembayaran, perluasan uji e2e lengkap |
