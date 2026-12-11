# ==============================================================================
# STAGE 1: Build Frontend (React + Inertia + Vite + Tailwind)
# ==============================================================================
FROM node:22-slim AS frontend
WORKDIR /app

# Copy package files dulu agar Docker bisa cache layer npm install
COPY package.json package-lock.json ./
RUN npm ci

# Copy file sumber frontend lalu build ke public/build
COPY vite.config.ts tsconfig.json ./
COPY resources ./resources
COPY public ./public
RUN npm run build

# ==============================================================================
# STAGE 2: Build Backend (Rust Release Binary)
# ==============================================================================
FROM rust:latest AS backend
WORKDIR /app

COPY Cargo.toml Cargo.lock build.rs ./
COPY src ./src
COPY database ./database

RUN cargo build --release

# ==============================================================================
# STAGE 3: Runtime (Image final yang kecil & bersih)
# ==============================================================================
FROM debian:trixie-slim AS runtime
WORKDIR /app

# ca-certificates dibutuhkan agar aplikasi bisa melakukan request HTTPS jika perlu
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /app/storage/app

# Ambil HANYA hasil build dari Stage 1 dan Stage 2
COPY --from=backend /app/target/release/shortlink /app/shortlink
COPY --from=frontend /app/public /app/public
COPY resources/views ./resources/views
COPY database ./database

EXPOSE 8000

# Jalankan migrasi SQLite lalu nyalakan server web di 0.0.0.0:8000
CMD ["sh", "-c", "/app/shortlink migrate --force --no-interaction && /app/shortlink serve --host 0.0.0.0 --port 8000"]
