# Shortlink

Pemendek tautan dan analitik klik berbasis **Laravel for Rust**, **Inertia.js v3 (React + TypeScript + Tailwind CSS v4)**, dan **SQLite**.

## Fitur Utama

- **Tautan Pendek & Custom Slug** — buat slug kustom atau kode acak 6 karakter otomatis dengan validasi unik dan daftar slug terproteksi.
- **Analitik Klik via Queued Job** — redirect `GET /{slug}` langsung berjalan tanpa menunggu penulisan log; pencatatan klik, parsing `User-Agent`, dan increment `clicks_count` dijalankan secara asinkron oleh `RecordLinkClick`.
- **Statistik & Kode QR** — grafik klik harian, rincian asal kunjungan (referrer), perangkat (`desktop`, `mobile`, `tablet`, `bot`), browser, sistem operasi, serta Kode QR siap pindai.
- **Kontrol Akses Tautan** — dukungan tanggal kedaluwarsa (`expires_at`), saklar aktif/nonaktif, serta proteksi kata sandi dengan verifikasi Bcrypt (`inertia::location` untuk redirect eksternal).
- **Rate Limiting & Isolasi User** — pembatasan percobaan (`Throttle`) pada login, redirect, dan buka kunci sandi, serta `LinkPolicy` yang memastikan tiap pengguna hanya bisa mengakses tautannya sendiri (`404` untuk akses lintas pengguna).

## Stack Teknologi

- **Backend:** Rust (`laravel-rust` 0.2), SQLx (SQLite + WAL mode), Queued Jobs, Policies, Rate Limiting
- **Frontend:** Inertia.js v3, React 19, TypeScript, Tailwind CSS v4, Vite Plus

## Menjalankan Secara Lokal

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
4. Jalankan mode development (server Rust + queue worker + Vite):
   ```sh
   laravel dev
   ```
   Buka `http://localhost:8000` di browser.

## Menjalankan Pengujian

```sh
cargo test -j 1
```
