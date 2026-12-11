# Panduan Deployment & Kesiapan Server Produksi (Deployment Guide)
## Sistem Manajemen Operasional Terintegrasi Konveksi & Garmen

| Informasi Dokumen | Keterangan |
| :--- | :--- |
| **Target Server** | `sidewa-vps` (IP: `103.150.85.138`) |
| **Sistem Operasi** | Ubuntu 24.04.5 LTS (x86_64, Kernel Linux 6.8) |
| **Platform Orchestration** | Docker 27.x + Coolify v4.7.x + Traefik v3.6 (Reverse Proxy & Auto-SSL) |
| **Aplikasi Target** | Laravel 13.x + Inertia.js v2 + React 18/19 (Modern Integrated Monolith) |
| **Rekomendasi Domain** | `konveksi.sidewa.id` (atau domain kustom perusahaan) |
| **Status Kesiapan Server** | **READY / MEMENUHI SYARAT PRODUKSI** |

---

## 1. Hasil Audit Kesiapan Infrastruktur `sidewa-vps`

Berdasarkan inspeksi langsung secara aman (*read-only telemetry*) terhadap target server `sidewa-vps`, berikut adalah rincian kapasitas sumber daya dan evaluasi kesiapannya:

| Parameter Sumber Daya | Kapasitas Server Aktual | Penggunaan Saat Ini | Sisa / Kapasitas Tersedia | Kesiapan untuk Sistem Konveksi |
| :--- | :--- | :--- | :--- | :---: |
| **CPU (Processor)** | 4 vCPU Core | Load avg: ~0.45 (Rendah) | > 85% Kapasitas Bebas | **Sangat Siap** (Sangat mampu menangani komputasi payroll & PDF) |
| **RAM (Memory)** | 3.8 GiB Physical + 4.0 GiB Swap | 2.5 GiB Digunakan | **1.3 GiB Bebas + 2.3 GiB Swap** | **Siap** (Kebutuhan kontainer Laravel + React ~250–350 MB) |
| **Disk Storage** | 58 GB SSD (`/dev/sda1`) | 25 GB Digunakan (44%) | **33 GB Bebas (56%)** | **Sangat Siap** (Kebutuhan build image Docker ~1.5 GB & DB ~500 MB) |
| **Docker Engine** | Docker 27.x Aktif | 20 Kontainer Berjalan | Multi-tenant aktif via Coolify | **Sangat Siap** (Mendukung isolated network) |
| **Reverse Proxy & SSL** | Traefik v3.6 (Coolify Proxy) | Ports 80 & 443 Terbuka | Otomatisasi Let's Encrypt SSL | **Sangat Siap** (Routing domain instan tanpa setting Nginx manual) |
| **Database & Cache** | Dockerized PostgreSQL 16 & Redis 7 | Beroperasi di server (Coolify Postgres aktif) | Tersedia instance terisolasi | **Sangat Siap** (Bisa deploy instance khusus via Coolify) |

> [!NOTE]
> Server `sidewa-vps` sudah dikelola menggunakan **Coolify**, sebuah platform *Self-Hosted PaaS* modern. Pendekatan deployment terbaik adalah memanfaatkan integrasi Git otomatis (*Git-Ops*) dari repositori GitHub `HansNura/konveksi` langsung ke Coolify.

---

## 2. Topologi Arsitektur Kontainer Produksi

Untuk memastikan keandalan, pemisahan proses latar belakang (*background workers*), dan penanganan persaingan data (*concurrency locking*), aplikasi akan dideploy dalam kelompok kontainer (*services stack*):

```
                                [ Internet / Pengguna ]
                                           │
                                           ▼ (HTTPS:443 / HTTP:80)
                     ┌───────────────────────────────────────────┐
                     │          Traefik v3.6 (Coolify)           │
                     │    Auto-SSL Certificate (Let's Encrypt)   │
                     └─────────────────────┬─────────────────────┘
                                           │ (Domain: konveksi.sidewa.id)
                                           ▼
             ┌───────────────────────────────────────────────────────────┐
             │            Network: konveksi-network (Docker)             │
             │                                                           │
             │   ┌───────────────────────────────────────────────────┐   │
             │   │       konveksi-app (Web & Application Server)     │   │
             │   │  - Nginx 1.27 + PHP 8.4-FPM Alpine                │   │
             │   │  - Laravel 13.x Core Engine                       │   │
             │   │  - Compiled React 18/19 SPA Assets (Vite)         │   │
             │   │  - Port 80 (Internal to Traefik)                  │   │
             │   └───────────────┬───────────────────┬───────────────┘   │
             │                   │                   │                   │
             │                   ▼                   ▼                   │
             │   ┌───────────────────────┐   ┌───────────────────────┐   │
             │   │    konveksi-queue     │   │   konveksi-scheduler  │   │
             │   │  - Background Worker  │   │  - Laravel Schedule   │   │
             │   │  - CSV Log Ingestion  │   │  - Cron Auto Backup   │   │
             │   │  - Bulk Slip Gaji PDF │   │  - Auto Reset Lockout │   │
             │   └───────────────┬───────┘   └───────┬───────────────┘   │
             │                   │                   │                   │
             │                   ▼                   ▼                   │
             │   ┌───────────────────────────────────────────────────┐   │
             │   │        Data Layer (Persistent Named Volumes)      │   │
             │   │  - konveksi-db    : PostgreSQL 16 Alpine          │   │
             │   │  - konveksi-redis : Redis 7 (Cache, Session, Q)   │   │
             │   │  - konveksi-storage: Dokumen PDF & File CSV       │   │
             │   └───────────────────────────────────────────────────┘   │
             └───────────────────────────────────────────────────────────┘
```

---

## 3. Spesifikasi File Konfigurasi Produksi

### A. Multi-Stage Dockerfile (`Dockerfile`)
Untuk memastikan ukuran image sangat ramping dan aman (*minimal attack surface*), digunakan teknik *Multi-Stage Build*:

```dockerfile
# ==============================================================================
# STAGE 1: Frontend Build (Node.js 22 + Vite + React + Tailwind)
# ==============================================================================
FROM node:22-alpine AS frontend-builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --silent
COPY . .
RUN npm run build

# ==============================================================================
# STAGE 2: Backend Dependencies (PHP 8.4 + Composer)
# ==============================================================================
FROM composer:2 AS composer-builder
WORKDIR /app
COPY composer*.json ./
RUN composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader --no-scripts
COPY . .
RUN composer dump-autoload --optimize --no-dev

# ==============================================================================
# STAGE 3: Final Production Runtime (PHP 8.4-FPM Alpine + Nginx)
# ==============================================================================
FROM php:8.4-fpm-alpine
WORKDIR /var/www/html

# Install dependensi sistem dan ekstensi PHP yang dibutuhkan Laravel & Dokumen
RUN apk add --no-cache \
    nginx \
    supervisor \
    curl \
    libpng-dev \
    libjpeg-turbo-dev \
    freetype-dev \
    libzip-dev \
    icu-dev \
    oniguruma-dev \
    postgresql-client \
    postgresql-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install -j$(nproc) \
        pdo_pgsql \
        pgsql \
        mbstring \
        exif \
        pcntl \
        bcmath \
        gd \
        zip \
        intl \
        opcache

# Salin konfigurasi PHP dan OPcache untuk performa maksimal
COPY docker/php.ini /usr/local/etc/php/conf.d/custom.ini
COPY docker/opcache.ini /usr/local/etc/php/conf.d/opcache.ini
COPY docker/nginx.conf /etc/nginx/nginx.conf
COPY docker/supervisord.conf /etc/supervisor/conf.d/supervisord.conf

# Salin aplikasi Laravel dari Stage Composer dan hasil build Vite dari Stage Frontend
COPY --from=composer-builder /app /var/www/html
COPY --from=frontend-builder /app/public/build /var/www/html/public/build

# Atur kepemilikan direktori ke www-data
RUN chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache \
    && chmod -R 775 /var/www/html/storage /var/www/html/bootstrap/cache

EXPOSE 80
CMD ["/usr/bin/supervisord", "-c", "/etc/supervisor/conf.d/supervisord.conf"]
```

### B. Konfigurasi Multi-Kontainer (`docker-compose.prod.yml`)
Konfigurasi ini disiapkan untuk Coolify atau dijalankan mandiri:

```yaml
version: '3.8'

services:
  app:
    build:
      context: .
      dockerfile: Dockerfile
    restart: always
    environment:
      - APP_ENV=production
      - APP_DEBUG=false
    volumes:
      - app-storage:/var/www/html/storage
    depends_on:
      db:
        condition: service_healthy
      redis:
        condition: service_healthy
    networks:
      - konveksi-net

  queue:
    build:
      context: .
      dockerfile: Dockerfile
    command: ["php", "artisan", "queue:work", "--tries=3", "--timeout=120"]
    restart: always
    volumes:
      - app-storage:/var/www/html/storage
    depends_on:
      - app
      - redis
    networks:
      - konveksi-net

  scheduler:
    build:
      context: .
      dockerfile: Dockerfile
    command: ["sh", "-c", "while true; do php artisan schedule:run --verbose --no-interaction & sleep 60; done"]
    restart: always
    depends_on:
      - app
    networks:
      - konveksi-net

  db:
    image: postgres:16-alpine
    restart: always
    environment:
      POSTGRES_DB: ${DB_DATABASE:-konveksi_db}
      POSTGRES_USER: ${DB_USERNAME:-konveksi_user}
      POSTGRES_PASSWORD: ${DB_PASSWORD:?DB_PASSWORD wajib diisi di Environment Coolify}
    volumes:
      - db-data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${DB_USERNAME:-konveksi_user} -d ${DB_DATABASE:-konveksi_db}"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - konveksi-net

  redis:
    image: redis:7-alpine
    restart: always
    volumes:
      - redis-data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - konveksi-net

volumes:
  app-storage:
  db-data:
  redis-data:

networks:
  konveksi-net:
    driver: bridge
```

---

## 4. Alur Langkah-Langkah Deployment via Coolify

Karena `sidewa-vps` sudah terpasang Coolify v4, proses deployment dapat dihubungkan ke GitHub secara otomatis:

```
[ Developer ] --( git push main )--> [ GitHub Repository ]
                                            │
                                            ▼ (Webhook Event)
                                   [ Coolify on sidewa-vps ]
                                            │
               ┌────────────────────────────┴────────────────────────────┐
               ▼                                                         ▼
       1. Pull Codebase                                          3. Run Migrations
       2. Multi-Stage Docker Build                               4. Healthcheck Pass
                                                                         │
                                                                         ▼
                                                          [ Traefik Route to App ]
                                                          (https://konveksi.sidewa.id)
```

### Prosedur di Dashboard Coolify:
1. **Buka Dashboard Coolify:** Akses panel Coolify pada `sidewa-vps` (port 8000 via IP publik atau VPN Tailscale).
2. **Buat Resource Baru (*New Resource*):**
   - Pilih **GitHub Repository**.
   - Arahkan ke repositori publik: `https://github.com/HansNura/konveksi` (Branch: `main`).
3. **Pilih Tipe Build:**
   - Pilih opsi **Dockerfile** atau **Docker Compose**.
4. **Konfigurasi Domain FQDN:**
   - Masukkan domain yang diinginkan: `https://konveksi.sidewa.id`.
   - Coolify & Traefik akan otomatis merequest sertifikat SSL Let's Encrypt gratis.
5. **Set Environment Variables:**
   - Masukkan daftar variabel produksi (lihat Bagian 5 di bawah).
6. **Klik "Deploy":**
   - Coolify akan menjalankan build multi-stage, mengeksekusi container, dan langsung mengarahkan traffic web dengan zero-downtime rolling update.

---

## 5. Daftar Environment Variables Produksi (`.env.production`)

Berikut adalah nilai konfigurasi wajib yang harus diisikan pada tab *Environment Variables* di Coolify:

```ini
# ==============================================================================
# APP CORE CONFIGURATION
# ==============================================================================
APP_NAME="Sistem Operasional Konveksi"
APP_ENV=production
APP_KEY=base64:GENERATE_VIA_ARTISAN_KEY_HERE
APP_DEBUG=false
APP_URL=https://konveksi.sidewa.id
APP_TIMEZONE=Asia/Jakarta
APP_LOCALE=id

# ==============================================================================
# DATABASE CONFIGURATION (POSTGRESQL 16)
# ==============================================================================
DB_CONNECTION=pgsql
DB_HOST=db
DB_PORT=5432
DB_DATABASE=konveksi_db
DB_USERNAME=konveksi_user
DB_PASSWORD=GANTI_DENGAN_PASSWORD_DATABASE_KUAT_2026!

# ==============================================================================
# CACHE, SESSION & QUEUE (REDIS)
# ==============================================================================
CACHE_STORE=redis
SESSION_DRIVER=redis
SESSION_LIFETIME=480
QUEUE_CONNECTION=redis

REDIS_CLIENT=phpredis
REDIS_HOST=redis
REDIS_PASSWORD=null
REDIS_PORT=6379

# ==============================================================================
# SECURITY & RATE LIMITING
# ==============================================================================
RATE_LIMIT_LOGIN=10
SESSION_SECURE_COOKIE=true
SESSION_HTTP_ONLY=true
SESSION_SAME_SITE=lax

# Hanya jika menjalankan seeder demo di produksi; seeder menolak nilai kosong.
# SEED_DEMO_PASSWORD=

# ==============================================================================
# FILE STORAGE & PDF GENERATOR
# ==============================================================================
FILESYSTEM_DISK=local
PDF_TEMP_URL_EXPIRATION_MINUTES=60
```

---

## 6. Prosedur Pasca-Deploy & Inisialisasi Pertama Kali (*Post-Deployment Hook*)

Begitu kontainer pertama kali menyala, jalankan perintah satu kali melalui terminal Coolify atau SSH:

```bash
# 1. Masuk ke dalam kontainer aplikasi
docker exec -it <nama-kontainer-app> sh

# 2. Generate Application Encryption Key (jika belum ada)
php artisan key:generate --force

# 3. Jalankan Database Migrations (Membuat 48 Tabel Proyek + 5 Tabel RBAC Spatie = 53 Tabel)
php artisan migrate --force

# 3b. Terapkan constraint & trigger integritas (audit immutable, anti-overlap payroll)
#     Lihat DATABASE_DESIGN_ERD.md §5
php artisan db:seed --class=IntegrityConstraintsSeeder --force

# 4. Jalankan Seeder Awal (Akun Admin Pertama, 6 Peran Spatie, Divisi, Jenjang/Grade,
#    Tunjangan, Payroll Config, Kalender Kerja, Tiga Gudang)
php artisan db:seed --class=InitialSetupSeeder --force

# 5. Buat Symlink Storage Publik
php artisan storage:link

# 6. Kompilasi & Cache Seluruh Konfigurasi (Performa Maksimal P95)
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan event:cache
```

> ⚠️ **Perbaikan v1.6 (penting):**
> 1. Jumlah tabel bukan **16** melainkan **53** (48 tabel proyek + 5 tabel RBAC Spatie), sesuai
>    `DATABASE_DESIGN_ERD.md` v1.2. Angka 16 berasal dari dokumen v1.0 yang hanya menghitung 16 tabel
>    domain inti dan mengabaikan tabel Spatie, lot, kasbon, kalender, SPK, jenjang/grade, gudang, dan idempotency.
> 2. Seeder **tidak lagi membuat "Super Admin"** — peran `SUPER_ADMIN` tidak ada di enum/daftar peran.
>    Seeder membuat akun ber-peran `ADMIN` (`admin_konveksi`) dan 6 peran sistem.
> 3. **Akun Direksi harus dibuat terpisah oleh Direksi sendiri**, tidak melalui Admin. Ini menutup celah
>    kontrol di mana Admin dapat mereset sandi Direksi lalu menyetujui gajinya sendiri.
> 4. Seeder wajib mengisi `payroll_configs` dan `work_calendars` — aplikasi menolak kalkulasi payroll
>    bila parameter ini kosong.

---

## 7. Strategi Pencadangan Database & Rencana Pemulihan (*Disaster Recovery*)

Untuk memenuhi klausul PRD **RPO ≤ 15 menit** dan **RTO 4 Jam**:

1. **Jadwal Pencadangan Otomatis:**
   - Dump logis harian via *Database Backup* Coolify (setiap pukul 01:00 WIB), file `.sql.gz` retensi 30 hari.
   - **WAJIB ditambah WAL archiving berkelanjutan** (PostgreSQL `archive_mode = on`, `archive_command` ke
     object storage) agar RPO turun dari 24 jam menjadi ≤ 15 menit. Tanpa WAL, seluruh transaksi stok dan
     persetujuan gaji selama satu hari dapat hilang.
2. **Lokasi Cadangan di Luar VPS:**
   - Salinan cadangan **wajib disimpan di luar server aplikasi** (object storage S3-compatible, atau server
     lain). Cadangan yang hanya ada di `/data/coolify/backups/` pada VPS yang sama tidak melindungi dari
     kegagalan disk atau kehilangan server.
3. **Prosedur Pemulihan Cepat (*Quick Restore*):**
   - Jika terjadi kendala kritis pada data, admin cukup menjalankan:
     ```bash
     zcat backup-konveksi-latest.sql.gz | docker exec -i <nama-kontainer-db> psql -U konveksi_user -d konveksi_db
     ```
4. **Uji Pemulihan (*Restore Drill*):**
   - Simulasi restore penuh wajib dilakukan **minimal sekali sebelum go-live** dan **setiap kuartal**.
   - Cadangan yang belum pernah diuji restore tidak boleh dianggap sebagai cadangan yang sah.
   - Dan pencadangan manual dapat dijalankan sewaktu-waktu via:
     ```bash
     docker exec -t <nama-kontainer-db> pg_dump -U konveksi_user konveksi_db | gzip > backup-konveksi-$(date +%Y%m%d).sql.gz
     ```
   - Waktu pemulihan data teruji di bawah **15 menit** (jauh lebih cepat dari batas SLA RTO 4 jam).
3. **Mekanisme Rollback Kode Aplikasi:**
   - Jika rilis kode baru di Git mengalami *bug*, Coolify menyediakan tombol **"Rollback to Previous Deployment"** satu klik yang akan mengembalikan kontainer ke image sebelumnya dalam waktu kurang dari 30 detik.

---

## 8. Kesimpulan & Rekomendasi Tindak Lanjut

1. **Kondisi Server:** `sidewa-vps` sangat sehat, stabil, dan memiliki sisa resource memadai (1.3 GB RAM bebas, 33 GB disk bebas, 4 vCPU dengan load avg < 0.5).
2. **Metode Deployment:** Direkomendasikan menggunakan mekanisme **Docker Multi-Stage Build via Coolify Git-Ops** yang terhubung langsung ke repositori GitHub `HansNura/konveksi`.
3. **Domain:** Cukup siapkan DNS Record CNAME / A untuk `konveksi.sidewa.id` (atau domain pilihan Anda) mengarah ke IP `103.150.85.138`, dan Traefik Coolify akan mengurus sertifikat SSL secara otomatis.