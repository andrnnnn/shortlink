# Shortlink

Pemendek tautan dan analitik klik yang dibangun dengan Laravel for Rust, Inertia.js v3 (React, TypeScript, Tailwind CSS v4), dan SQLite.

## Fitur utama

- Tautan pendek dengan slug kustom atau kode acak 6 karakter otomatis, lengkap dengan validasi unik dan daftar slug terproteksi.
- Pencatatan klik asinkron lewat queued job `RecordLinkClick`. Redirect `GET /{slug}` langsung berjalan tanpa menunggu penulisan log, sementara parsing `User-Agent` dan penambahan `clicks_count` diproses di latar belakang.
- Halaman statistik berisi grafik klik harian, asal kunjungan (referrer), perangkat (`desktop`, `mobile`, `tablet`, `bot`), browser, sistem operasi, dan kode QR siap pindai.
- Pengaturan akses tautan berupa tanggal kedaluwarsa (`expires_at`), saklar aktif/nonaktif, dan proteksi kata sandi dengan verifikasi Bcrypt (`inertia::location` untuk redirect eksternal).
- Pembatasan percobaan (`Throttle`) pada login, redirect, dan buka kunci sandi, ditambah `LinkPolicy` agar setiap pengguna hanya bisa mengakses tautannya sendiri (akses lintas pengguna mengembalikan `404`).

## Stack teknologi

- Backend: Rust (`laravel-rust` 0.2), SQLx (SQLite dengan WAL mode), queued jobs, policies, rate limiting
- Frontend: Inertia.js v3, React 19, TypeScript, Tailwind CSS v4, Vite Plus

## Menjalankan secara lokal

1. Salin environment dan siapkan key aplikasi:
   ```sh
   cp .env.example .env
   laravel key:generate
   ```
2. Pastikan `.env` memakai SQLite:
   ```ini
   DB_CONNECTION=sqlite
   DATABASE_URL=sqlite://storage/app/database.sqlite?mode=rwc&journal_mode=wal&synchronous=normal
   ```
3. Jalankan migrasi dan install dependensi frontend:
   ```sh
   laravel migrate
   npm install
   ```
4. Jalankan mode development (server Rust, queue worker, dan Vite):
   ```sh
   laravel dev
   ```
   Buka `http://localhost:8000` di browser.

## Menjalankan pengujian

```sh
cargo test -j 1
```
